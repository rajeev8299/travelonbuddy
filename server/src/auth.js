import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { db } from './db.js';
import { getClientIp, maskEmail, logSecurityEvent } from './rateLimiter.js';

// ⚠️  JWT_SECRET MUST be set via environment variable in production.
// Generate a strong secret: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('[FATAL] JWT_SECRET environment variable is not set. Refusing to start in production.');
    process.exit(1);
  } else {
    // Dev-only fallback — clearly marked so it cannot be missed
    console.warn('[SECURITY WARNING] JWT_SECRET not set — using ephemeral random secret. All tokens will be invalidated on restart.');
  }
}

// Use a per-process ephemeral key in dev if none provided, so dev tokens never accidentally work in prod
const EFFECTIVE_SECRET = JWT_SECRET || crypto.randomBytes(64).toString('hex');

/** Token expiry: 2 hours for access tokens (short-lived for security) */
const TOKEN_EXPIRY = process.env.JWT_EXPIRY || '2h';

/**
 * Signs a JWT access token for an authenticated user.
 * Only id, email, and role are encoded — no sensitive fields.
 */
export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,          // 'sub' is the standard JWT claim for subject
      id: user.id,
      email: user.email,
      role: user.role,
    },
    EFFECTIVE_SECRET,
    {
      expiresIn: TOKEN_EXPIRY,
      algorithm: 'HS256',
      issuer: 'travelonbuddy-api',
      audience: 'travelonbuddy-client',
      jwtid: crypto.randomUUID(),
    }
  );
}

/**
 * Authentication Middleware: Verifies Bearer JWT token.
 * Validates algorithm, issuer, and audience to prevent algorithm-confusion attacks.
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Authentication token required' });
  }

  const token = authHeader.split(' ')[1];

  // Reject tokens that are suspiciously long (possible DoS or token-stuffing)
  if (token.length > 2048) {
    return res.status(401).json({ success: false, error: 'Invalid token format' });
  }

  try {
    const decoded = jwt.verify(token, EFFECTIVE_SECRET, {
      algorithms: ['HS256'],          // Explicitly whitelist — prevents 'alg: none' attack
      issuer: 'travelonbuddy-api',
      audience: 'travelonbuddy-client',
    });
    if (decoded.jti) {
      const revoked = db.prepare('SELECT 1 FROM revoked_tokens WHERE jti = ?').get(decoded.jti);
      if (revoked) {
        return res.status(401).json({ success: false, error: 'Session has been logged out. Please sign in again.' });
      }
    }
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, error: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ success: false, error: 'Invalid or expired authentication token' });
  }
}

/**
 * Authorization Middleware: Strictly ensures user role is 'admin'
 * and verifies against the live SQLite database that the user is still active and admin.
 */
export function requireAdmin(req, res, next) {
  const clientIp = getClientIp(req);
  if (!req.user || req.user.role !== 'admin') {
    console.warn(`[SECURITY] Admin access denied for user ${req.user?.id || 'unknown'} with role ${req.user?.role || 'none'} on ${req.method} ${req.originalUrl}`);
    logSecurityEvent({
      eventType: 'UNAUTHORIZED_ADMIN_ACCESS',
      endpoint: req.originalUrl,
      ipAddress: clientIp,
      accountMasked: req.user?.email ? maskEmail(req.user.email) : '***',
      reason: `Non-admin role (${req.user?.role || 'none'}) attempted admin endpoint`,
      actorId: req.user?.id || null,
    });
    return res.status(403).json({ success: false, error: 'Access denied: Administrator privileges required' });
  }

  try {
    const dbUser = db.prepare('SELECT role, status FROM users WHERE id = ?').get(req.user.id);
    if (!dbUser || dbUser.role !== 'admin' || dbUser.status !== 'active') {
      console.warn(`[SECURITY] Revoked or non-admin DB record attempted admin access: ${req.user.id}`);
      logSecurityEvent({
        eventType: 'UNAUTHORIZED_ADMIN_ACCESS',
        endpoint: req.originalUrl,
        ipAddress: clientIp,
        accountMasked: req.user?.email ? maskEmail(req.user.email) : '***',
        reason: 'DB role/status verification failed for admin route',
        actorId: req.user?.id || null,
      });
      return res.status(403).json({ success: false, error: 'Access denied: Administrator privileges required' });
    }
  } catch (err) {
    console.error('[SECURITY] Failed DB role verification:', err.message);
    return res.status(500).json({ success: false, error: 'Authorization check failed' });
  }

  next();
}

/**
 * Authorization Middleware: Strictly ensures user is an APPROVED, active Buddy.
 * Pending, Rejected, or Suspended applicants are blocked (403) even if they attempt Buddy APIs directly.
 */
export function requireApprovedBuddy(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  try {
    const dbUser = db.prepare('SELECT id, email, role, status FROM users WHERE id = ?').get(req.user.id);
    if (!dbUser || dbUser.status !== 'active' || (dbUser.role !== 'buddy' && dbUser.role !== 'admin')) {
      return res.status(403).json({ success: false, error: 'Approved Buddy privileges required' });
    }
    if (dbUser.role === 'buddy') {
      const buddyProfile = db
        .prepare('SELECT * FROM buddies WHERE user_id = ? OR LOWER(email) = LOWER(?)')
        .get(dbUser.id, dbUser.email);
      if (!buddyProfile || buddyProfile.status !== 'Approved') {
        return res.status(403).json({ success: false, error: 'Your Buddy profile is not currently approved or active' });
      }
      req.buddyProfile = buddyProfile;
    }
    next();
  } catch (err) {
    console.error('[SECURITY] Buddy role check failed:', err.message);
    return res.status(500).json({ success: false, error: 'Authorization check failed' });
  }
}
