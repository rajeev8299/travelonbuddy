import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { signToken, requireAuth } from '../auth.js';
import {
  getClientIp,
  maskEmail,
  maskIp,
  hashIdentifier,
  getSecuritySettings,
  checkLoginGate,
  recordFailedLogin,
  resetLoginAttempts,
  consumeRateLimit,
  resetRateLimitBucket,
  logSecurityEvent,
} from '../rateLimiter.js';

export const authRouter = Router();

/** Hash password using Node-native scrypt + 16-byte random salt */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derivedKey}`;
}

/** Verify password against stored scrypt hash in constant time */
function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.startsWith('scrypt:')) {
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

function sendRateLimitResponse(res, retryAfterSec, message) {
  const mins = Math.max(1, Math.ceil(retryAfterSec / 60));
  res.setHeader('Retry-After', String(retryAfterSec));
  return res.status(429).json({
    success: false,
    error: message || `Too many attempts. Please try again in ${mins} minute(s).`,
    retryAfterSeconds: retryAfterSec,
  });
}

/**
 * 1. Register a new user
 * POST /api/auth/register
 * Limit: 5 requests per hour per IP (configurable)
 */
authRouter.post('/register', (req, res) => {
  const clientIp = getClientIp(req);
  const settings = getSecuritySettings();

  const regLimit = consumeRateLimit({
    scope: 'register',
    identifier: clientIp,
    identifierMasked: maskIp(clientIp),
    ipAddress: clientIp,
    endpoint: '/api/auth/register',
    maxRequests: settings.registrationLimitPerHour,
    windowMinutes: 60,
  });

  if (!regLimit.allowed) {
    return sendRateLimitResponse(res, regLimit.retryAfterSec);
  }

  const { email, password, name, role } = req.body || {};
  if (!email || !password || !name) {
    return res.status(400).json({ success: false, error: 'Email, password, and name are required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);
  const cleanName = String(name).trim().slice(0, 100);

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
      return res.status(409).json({ success: false, error: 'Registration could not be completed with the provided details' });
    }

    const userId = `usr_${crypto.randomUUID()}`;
    const saltedHash = hashPassword(password);

    db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, status)
      VALUES (?, ?, ?, ?, ?, 'active')
    `).run(userId, cleanName, cleanEmail, saltedHash, safeRole);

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
 * 2. Login existing user
 * POST /api/auth/login
 * Limit: max 5 failed attempts per account within 15m -> 15m lockout + IP spray guard
 */
authRouter.post('/login', (req, res) => {
  const clientIp = getClientIp(req);
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);

  // Check atomic persistent lockout BEFORE password verification
  const gate = checkLoginGate(cleanEmail, clientIp);
  if (!gate.allowed) {
    return sendRateLimitResponse(
      res,
      gate.retryAfterSec,
      `Too many failed login attempts. Access is temporarily locked for ${Math.max(1, Math.ceil(gate.retryAfterSec / 60))} minute(s).`
    );
  }

  if (!isValidEmail(cleanEmail) || String(password).length > 128) {
    const failState = recordFailedLogin(cleanEmail, clientIp);
    if (failState.locked) {
      return sendRateLimitResponse(
        res,
        failState.retryAfterSec,
        `Too many failed login attempts. Access is temporarily locked for ${Math.max(1, Math.ceil(failState.retryAfterSec / 60))} minute(s).`
      );
    }
    return res.status(401).json({ success: false, error: 'Invalid email or password' });
  }

  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

    // Always execute scrypt verification to prevent timing-based email enumeration
    const hashMatches = verifyPassword(password, user?.password_hash);

    if (!user || !hashMatches) {
      const failState = recordFailedLogin(cleanEmail, clientIp);
      if (failState.locked) {
        return sendRateLimitResponse(
          res,
          failState.retryAfterSec,
          `Too many failed login attempts. Access is temporarily locked for ${Math.max(1, Math.ceil(failState.retryAfterSec / 60))} minute(s).`
        );
      }
      // Uniform error message — never reveal whether account exists
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    if (user.status !== 'active') {
      logSecurityEvent({
        eventType: 'LOGIN_SUSPENDED_ACCOUNT',
        endpoint: '/api/auth/login',
        ipAddress: clientIp,
        accountMasked: maskEmail(cleanEmail),
        reason: 'Login attempted on non-active account',
      });
      // Still avoid leaking account status differently if possible, or return generic forbidden
      return res.status(403).json({ success: false, error: 'Account access is restricted. Please contact support.' });
    }

    // Successful login: atomically reset failed attempt counter
    resetLoginAttempts(cleanEmail, clientIp);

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
 * 3. Forgot Password API
 * POST /api/auth/forgot-password
 * Limit: 3 requests per hour per account (+ IP cap)
 */
authRouter.post('/forgot-password', (req, res) => {
  const clientIp = getClientIp(req);
  const settings = getSecuritySettings();
  const { email } = req.body || {};

  if (!email || !isValidEmail(String(email).trim().toLowerCase())) {
    return res.status(400).json({ success: false, error: 'A valid email address is required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);

  // Account-level limit
  const acctLimit = consumeRateLimit({
    scope: 'forgot_password',
    identifier: cleanEmail,
    identifierMasked: maskEmail(cleanEmail),
    ipAddress: clientIp,
    endpoint: '/api/auth/forgot-password',
    maxRequests: settings.forgotPasswordLimitPerHour,
    windowMinutes: 60,
  });

  if (!acctLimit.allowed) {
    return sendRateLimitResponse(res, acctLimit.retryAfterSec);
  }

  // IP-level spray cap (prevents enumerating many emails from 1 IP)
  const ipLimit = consumeRateLimit({
    scope: 'forgot_password_ip',
    identifier: clientIp,
    identifierMasked: maskIp(clientIp),
    ipAddress: clientIp,
    endpoint: '/api/auth/forgot-password',
    maxRequests: settings.forgotPasswordLimitPerHour * 4,
    windowMinutes: 60,
  });

  if (!ipLimit.allowed) {
    return sendRateLimitResponse(res, ipLimit.retryAfterSec);
  }

  // Uniform response — never reveal whether the email exists in database
  return res.json({
    success: true,
    message: 'If an account matches that email address, password reset instructions have been sent.',
  });
});

/**
 * 4. Password Reset API
 * POST /api/auth/reset-password
 * Limit: 5 attempts per 15 minutes per account & IP
 */
authRouter.post('/reset-password', (req, res) => {
  const clientIp = getClientIp(req);
  const { email, otp, newPassword } = req.body || {};

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ success: false, error: 'Email, verification code, and new password are required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ success: false, error: 'Invalid email format' });
  }

  const limit = consumeRateLimit({
    scope: 'reset_password',
    identifier: `${cleanEmail}:${clientIp}`,
    identifierMasked: maskEmail(cleanEmail),
    ipAddress: clientIp,
    endpoint: '/api/auth/reset-password',
    maxRequests: 5,
    windowMinutes: 15,
  });

  if (!limit.allowed) {
    return sendRateLimitResponse(res, limit.retryAfterSec);
  }

  if (!isStrongPassword(String(newPassword))) {
    return res.status(400).json({ success: false, error: 'Password must be 8-128 characters and contain letters and numbers' });
  }

  const emailHash = hashIdentifier(cleanEmail);
  const otpHash = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
  const nowMs = Date.now();

  const otpRecord = db.prepare(`
    SELECT * FROM auth_otps
    WHERE email_hash = ? AND otp_hash = ? AND purpose = 'reset' AND used = 0 AND expires_at_ms > ?
    ORDER BY created_at DESC LIMIT 1
  `).get(emailHash, otpHash, nowMs);

  if (!otpRecord) {
    return res.status(400).json({ success: false, error: 'Invalid or expired reset code' });
  }

  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (!user) {
    return res.status(400).json({ success: false, error: 'Invalid or expired reset code' });
  }

  db.prepare('UPDATE auth_otps SET used = 1 WHERE id = ?').run(otpRecord.id);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), user.id);
  resetRateLimitBucket('reset_password', `${cleanEmail}:${clientIp}`);
  resetLoginAttempts(cleanEmail, clientIp);

  return res.json({ success: true, message: 'Password updated successfully.' });
});

/**
 * 5. OTP Generation API
 * POST /api/auth/otp/generate
 * Limit: 3 requests per 10 minutes per account (+ IP cap)
 */
authRouter.post('/otp/generate', (req, res) => {
  const clientIp = getClientIp(req);
  const settings = getSecuritySettings();
  const { email, purpose = 'verify' } = req.body || {};

  if (!email || !isValidEmail(String(email).trim().toLowerCase())) {
    return res.status(400).json({ success: false, error: 'A valid email address is required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);
  const safePurpose = ['login', 'reset', 'verify'].includes(purpose) ? purpose : 'verify';

  const acctLimit = consumeRateLimit({
    scope: 'otp_generate',
    identifier: cleanEmail,
    identifierMasked: maskEmail(cleanEmail),
    ipAddress: clientIp,
    endpoint: '/api/auth/otp/generate',
    maxRequests: settings.otpGenLimitPer10m,
    windowMinutes: 10,
  });

  if (!acctLimit.allowed) {
    return sendRateLimitResponse(res, acctLimit.retryAfterSec);
  }

  const ipLimit = consumeRateLimit({
    scope: 'otp_generate_ip',
    identifier: clientIp,
    identifierMasked: maskIp(clientIp),
    ipAddress: clientIp,
    endpoint: '/api/auth/otp/generate',
    maxRequests: settings.otpGenLimitPer10m * 3,
    windowMinutes: 10,
  });

  if (!ipLimit.allowed) {
    return sendRateLimitResponse(res, ipLimit.retryAfterSec);
  }

  // Generate cryptographically random 6-digit OTP & store ONLY its hash
  const otpPlain = String(crypto.randomInt(100000, 999999));
  const otpHash = crypto.createHash('sha256').update(otpPlain).digest('hex');
  const emailHash = hashIdentifier(cleanEmail);
  const otpId = `otp_${crypto.randomUUID()}`;
  const expiresAtMs = Date.now() + 10 * 60_000;

  db.prepare(`
    INSERT INTO auth_otps (id, email_hash, otp_hash, purpose, expires_at_ms, used)
    VALUES (?, ?, ?, ?, ?, 0)
  `).run(otpId, emailHash, otpHash, safePurpose, expiresAtMs);

  // Never expose plaintext OTP in production responses or security logs
  return res.json({
    success: true,
    message: 'If eligible, a verification code has been dispatched.',
    expiresInSeconds: 600,
    ...(process.env.NODE_ENV === 'test' && { devOtp: otpPlain }),
  });
});

/**
 * 6. OTP Verification API
 * POST /api/auth/otp/verify
 * Limit: 5 failed attempts per 10 minutes per account (+ IP cap)
 */
authRouter.post('/otp/verify', (req, res) => {
  const clientIp = getClientIp(req);
  const settings = getSecuritySettings();
  const { email, otp, purpose = 'verify' } = req.body || {};

  if (!email || !otp) {
    return res.status(400).json({ success: false, error: 'Email and OTP code are required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);
  const safePurpose = ['login', 'reset', 'verify'].includes(purpose) ? purpose : 'verify';

  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ success: false, error: 'Invalid email format' });
  }

  // Check existing failure count without incrementing unless verification fails
  const acctIdentifier = cleanEmail;
  const checkKey = `otp_verify:${hashIdentifier(acctIdentifier)}`;
  const existingRow = db.prepare('SELECT * FROM auth_rate_limits WHERE bucket_key = ?').get(checkKey);
  if (settings.enabled && existingRow && existingRow.locked_until_ms > Date.now()) {
    const retryAfterSec = Math.max(1, Math.ceil((existingRow.locked_until_ms - Date.now()) / 1000));
    logSecurityEvent({
      eventType: 'RATE_LIMIT_BLOCKED',
      endpoint: '/api/auth/otp/verify',
      ipAddress: clientIp,
      accountMasked: maskEmail(cleanEmail),
      attemptCount: existingRow.attempt_count,
      lockoutMinutes: Math.ceil(retryAfterSec / 60),
      reason: 'OTP verification temporarily locked after repeated failures',
    });
    return sendRateLimitResponse(res, retryAfterSec);
  }

  const emailHash = hashIdentifier(cleanEmail);
  const otpHash = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
  const nowMs = Date.now();

  const record = db.prepare(`
    SELECT * FROM auth_otps
    WHERE email_hash = ? AND otp_hash = ? AND purpose = ? AND used = 0 AND expires_at_ms > ?
    ORDER BY created_at DESC LIMIT 1
  `).get(emailHash, otpHash, safePurpose, nowMs);

  if (!record) {
    const failLimit = consumeRateLimit({
      scope: 'otp_verify',
      identifier: acctIdentifier,
      identifierMasked: maskEmail(cleanEmail),
      ipAddress: clientIp,
      endpoint: '/api/auth/otp/verify',
      maxRequests: settings.otpVerifyLimitPer10m - 1, // lock on 5th failed attempt
      windowMinutes: 10,
    });
    if (!failLimit.allowed) {
      return sendRateLimitResponse(res, failLimit.retryAfterSec);
    }
    return res.status(401).json({ success: false, error: 'Invalid or expired verification code' });
  }

  db.prepare('UPDATE auth_otps SET used = 1 WHERE id = ?').run(record.id);
  resetRateLimitBucket('otp_verify', acctIdentifier);

  return res.json({ success: true, verified: true });
});

/**
 * 7. Resend Verification Email API
 * POST /api/auth/resend-verification
 * Limit: 3 requests per 15 minutes per account (+ IP cap)
 */
authRouter.post('/resend-verification', (req, res) => {
  const clientIp = getClientIp(req);
  const settings = getSecuritySettings();
  const { email } = req.body || {};

  if (!email || !isValidEmail(String(email).trim().toLowerCase())) {
    return res.status(400).json({ success: false, error: 'A valid email address is required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);

  const acctLimit = consumeRateLimit({
    scope: 'resend_verification',
    identifier: cleanEmail,
    identifierMasked: maskEmail(cleanEmail),
    ipAddress: clientIp,
    endpoint: '/api/auth/resend-verification',
    maxRequests: settings.resendVerifyLimitPer15m,
    windowMinutes: 15,
  });

  if (!acctLimit.allowed) {
    return sendRateLimitResponse(res, acctLimit.retryAfterSec);
  }

  return res.json({
    success: true,
    message: 'If your account requires verification, a new verification email has been queued.',
  });
});

/**
 * Get current authenticated user
 * GET /api/auth/me
 */
authRouter.get('/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role, status FROM users WHERE id = ?').get(req.user.id);
  if (!user || user.status !== 'active') {
    return res.status(404).json({ success: false, error: 'User not found or account inactive' });
  }
  return res.json({ success: true, user });
});

/**
 * Logout & revoke current JWT token
 * POST /api/auth/logout
 */
authRouter.post('/logout', requireAuth, (req, res) => {
  try {
    const jti = req.user.jti;
    const expMs = req.user.exp ? req.user.exp * 1000 : Date.now() + 2 * 60 * 60 * 1000;
    if (jti) {
      db.prepare('INSERT OR IGNORE INTO revoked_tokens (jti, user_id, expires_at_ms) VALUES (?, ?, ?)').run(
        jti,
        req.user.id,
        expMs
      );
      db.prepare('DELETE FROM revoked_tokens WHERE expires_at_ms < ?').run(Date.now());
    }
    return res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    console.error('[AUTH] Logout error:', err.message);
    return res.status(500).json({ success: false, error: 'Logout failed' });
  }
});

/**
 * Authenticated User: Change password
 * POST /api/auth/change-password
 */
authRouter.post('/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, error: 'Current password and new password are required' });
  }
  if (String(newPassword).length < 8) {
    return res.status(400).json({ success: false, error: 'New password must be at least 8 characters' });
  }

  try {
    const user = db.prepare('SELECT id, email, password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!user || !verifyPassword(currentPassword, user.password_hash)) {
      return res.status(401).json({ success: false, error: 'Current password is incorrect' });
    }

    const updatedHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(updatedHash, user.id);

    logSecurityEvent('PASSWORD_CHANGED', {
      emailHash: hashIdentifier(user.email),
      emailMasked: maskEmail(user.email),
      ipMasked: maskIp(getClientIp(req)),
    });

    return res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    console.error('[AUTH] Change password error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update password' });
  }
});
