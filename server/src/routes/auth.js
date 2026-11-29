import { Router } from 'express';
import { db } from '../db.js';
import { signToken, requireAuth } from '../auth.js';
import crypto from 'node:crypto';

export const authRouter = Router();

/** In-memory brute-force rate limiter for auth endpoints (per IP) */
const authRateLimiter = new Map();
const AUTH_MAX_ATTEMPTS = 10;
const AUTH_WINDOW_MS = 15 * 60_000; // 15 minutes

function checkAuthRateLimit(ip) {
  const now = Date.now();
  const entry = authRateLimiter.get(ip);
  if (!entry || now - entry.windowStart > AUTH_WINDOW_MS) {
    authRateLimiter.set(ip, { count: 1, windowStart: now });
    return true;
  }
  entry.count++;
  return entry.count <= AUTH_MAX_ATTEMPTS;
}

/** Hash password using Node-native scrypt + 16-byte random salt */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derivedKey}`;
}

/** Verify password against stored scrypt hash in constant time */
function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.startsWith('scrypt:')) {
    // Perform dummy scrypt to keep timing consistent
    crypto.scryptSync(String(password), 'dummy_salt_value_16b', 64);
    return false;
  }
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, keyHex] = parts;
  const derivedBuf = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

/** Validate email format server-side */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/** Validate password complexity: 8+ chars, at least one digit and one letter */
function isStrongPassword(password) {
  return password.length >= 8 && password.length <= 128 && /[a-zA-Z]/.test(password) && /\d/.test(password);
}

/**
 * Register a new user
 * POST /api/auth/register
 */
authRouter.post('/register', (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkAuthRateLimit(clientIp)) {
    return res.status(429).json({ success: false, error: 'Too many authentication attempts. Try again later.' });
  }

  const { email, password, name, role } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ success: false, error: 'Email, password, and name are required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);
  const cleanName = String(name).trim().slice(0, 100);

  // Server-side validation (never trust client alone)
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ success: false, error: 'Invalid email format' });
  }
  if (!isStrongPassword(String(password))) {
    return res.status(400).json({ success: false, error: 'Password must be 8-128 characters and contain letters and numbers' });
  }
  if (cleanName.length < 2) {
    return res.status(400).json({ success: false, error: 'Name must be at least 2 characters' });
  }

  // Prevent admin self-registration under any circumstances
  const safeRole = role === 'buddy' ? 'buddy' : 'traveler';

  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res.status(409).json({ success: false, error: 'Email already registered' });
    }

    const userId = `usr_${crypto.randomUUID()}`;
    const saltedHash = hashPassword(password);

    const insertStmt = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, status)
      VALUES (?, ?, ?, ?, ?, 'active')
    `);
    insertStmt.run(userId, cleanName, cleanEmail, saltedHash, safeRole);

    const token = signToken({ id: userId, email: cleanEmail, role: safeRole });
    return res.status(201).json({
      success: true,
      token,
      user: { id: userId, name: cleanName, email: cleanEmail, role: safeRole },
    });
  } catch (err) {
    console.error('[AUTH] Registration error:', err.message);
    return res.status(500).json({ success: false, error: 'Registration failed' });
  }
});

/**
 * Login existing user
 * POST /api/auth/login
 */
authRouter.post('/login', (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkAuthRateLimit(clientIp)) {
    return res.status(429).json({ success: false, error: 'Too many login attempts. Please wait 15 minutes.' });
  }

  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);

  if (!isValidEmail(cleanEmail) || String(password).length > 128) {
    return res.status(401).json({ success: false, error: 'Invalid email or password' });
  }

  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

    // Always run scrypt verification to prevent timing-based email enumeration
    const hashMatches = verifyPassword(password, user?.password_hash);

    if (!user || !hashMatches) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, error: 'Account suspended. Please contact support.' });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error('[AUTH] Login error:', err.message);
    return res.status(500).json({ success: false, error: 'Authentication failed' });
  }
});

/**
 * Get current authenticated user
 * GET /api/auth/me
 * Note: id is sourced from verified JWT, NOT from request body
 */
authRouter.get('/me', requireAuth, (req, res) => {
  // Always look up fresh from DB — never trust stale JWT claims for sensitive data
  const user = db.prepare('SELECT id, name, email, role, status FROM users WHERE id = ?').get(req.user.id);
  if (!user || user.status !== 'active') {
    return res.status(404).json({ success: false, error: 'User not found or account inactive' });
  }
  return res.json({ success: true, user });
});
