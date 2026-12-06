import crypto from 'node:crypto';
import { db } from './db.js';

const IDENTIFIER_HASH_SALT = process.env.RATE_LIMIT_SALT || 'tob_rl_persistent_salt_v1';

/**
 * Extracts the trusted client IP without blindly trusting spoofable proxy headers.
 * Express `req.ip` respects `app.set('trust proxy', ...)` safely.
 */
export function getClientIp(req) {
  let raw = req.ip || req.socket?.remoteAddress || '0.0.0.0';
  raw = String(raw).trim();
  if (raw.startsWith('::ffff:')) {
    raw = raw.slice(7);
  }
  return raw.slice(0, 64) || '0.0.0.0';
}

/**
 * Privacy-preserving IP masking for logs (e.g. 192.168.1.***).
 */
export function maskIp(ip) {
  if (!ip) return '0.0.0.***';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.${parts[2]}.***`;
    }
  }
  if (ip.includes(':')) {
    const parts = ip.split(':');
    return `${parts.slice(0, 3).join(':')}:****`;
  }
  return '***';
}

/**
 * Privacy-preserving email masking (e.g. a***@travelonbuddy.com).
 */
export function maskEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx + 1);
  return `${local[0]}***@${domain}`;
}

/**
 * Deterministic cryptographic hash for account bucket keys (never stores raw email in bucket_key).
 */
export function hashIdentifier(value) {
  return crypto
    .createHmac('sha256', IDENTIFIER_HASH_SALT)
    .update(String(value || '').trim().toLowerCase())
    .digest('hex')
    .slice(0, 32);
}

/**
 * Reads current persisted security settings from SQLite.
 */
export function getSecuritySettings() {
  const row = db.prepare("SELECT * FROM auth_security_settings WHERE id = 'default'").get();
  if (!row) {
    return {
      enabled: true,
      maxFailedAttempts: 5,
      lockoutDurationMinutes: 15,
      windowMinutes: 15,
      registrationLimitPerHour: 5,
      forgotPasswordLimitPerHour: 3,
      otpGenLimitPer10m: 3,
      otpVerifyLimitPer10m: 5,
      resendVerifyLimitPer15m: 3,
      updatedBy: null,
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    enabled: Boolean(row.enabled),
    maxFailedAttempts: Number(row.max_failed_attempts),
    lockoutDurationMinutes: Number(row.lockout_duration_minutes),
    windowMinutes: Number(row.window_minutes),
    registrationLimitPerHour: Number(row.registration_limit_per_hour),
    forgotPasswordLimitPerHour: Number(row.forgot_password_limit_per_hour),
    otpGenLimitPer10m: Number(row.otp_gen_limit_per_10m),
    otpVerifyLimitPer10m: Number(row.otp_verify_limit_per_10m),
    resendVerifyLimitPer15m: Number(row.resend_verify_limit_per_15m),
    updatedBy: row.updated_by || null,
    updatedAt: row.updated_at,
  };
}

/**
 * Writes a security audit log entry (never stores passwords or OTPs).
 */
export function logSecurityEvent({
  eventType,
  endpoint,
  ipAddress,
  accountMasked = '***',
  attemptCount = 0,
  lockoutMinutes = 0,
  reason = '',
  actorId = null,
}) {
  try {
    const id = `sec_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    db.prepare(`
      INSERT INTO auth_security_logs
        (id, event_type, endpoint, ip_address, account_masked, attempt_count, lockout_minutes, reason, actor_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      String(eventType).slice(0, 60),
      String(endpoint).slice(0, 120),
      maskIp(ipAddress),
      String(accountMasked).slice(0, 120),
      Number(attemptCount) || 0,
      Number(lockoutMinutes) || 0,
      String(reason || '').slice(0, 300),
      actorId ? String(actorId).slice(0, 80) : null
    );
  } catch (err) {
    console.error('[SECURITY LOG ERROR]', err.message);
  }
}

/**
 * Runs a callback inside an atomic SQLite IMMEDIATE transaction to prevent race conditions.
 */
function runAtomic(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback failure
    }
    throw err;
  }
}

/**
 * Checks whether a login request (account + IP) is currently blocked/locked BEFORE verifying password.
 * Atomic read-and-expire check.
 */
export function checkLoginGate(email, ipAddress, nowMs = Date.now()) {
  const settings = getSecuritySettings();
  if (!settings.enabled) {
    return { allowed: true, settings };
  }

  const acctKey = `login:acct:${hashIdentifier(email)}`;
  const ipKey = `login:ip:${hashIdentifier(ipAddress)}`;
  const maskedAcct = maskEmail(email);

  return runAtomic(() => {
    const acctRow = db.prepare('SELECT * FROM auth_rate_limits WHERE bucket_key = ?').get(acctKey);
    const ipRow = db.prepare('SELECT * FROM auth_rate_limits WHERE bucket_key = ?').get(ipKey);

    if (acctRow && acctRow.locked_until_ms > nowMs) {
      const retryAfterSec = Math.max(1, Math.ceil((acctRow.locked_until_ms - nowMs) / 1000));
      logSecurityEvent({
        eventType: 'LOGIN_BLOCKED',
        endpoint: '/api/auth/login',
        ipAddress,
        accountMasked: maskedAcct,
        attemptCount: acctRow.attempt_count,
        lockoutMinutes: Math.ceil(retryAfterSec / 60),
        reason: acctRow.lock_reason || 'Account temporarily locked due to repeated failed attempts',
      });
      return {
        allowed: false,
        retryAfterSec,
        scope: 'account',
        settings,
      };
    }

    if (ipRow && ipRow.locked_until_ms > nowMs) {
      const retryAfterSec = Math.max(1, Math.ceil((ipRow.locked_until_ms - nowMs) / 1000));
      logSecurityEvent({
        eventType: 'LOGIN_BLOCKED',
        endpoint: '/api/auth/login',
        ipAddress,
        accountMasked: maskedAcct,
        attemptCount: ipRow.attempt_count,
        lockoutMinutes: Math.ceil(retryAfterSec / 60),
        reason: ipRow.lock_reason || 'IP temporarily throttled due to excessive failed logins',
      });
      return {
        allowed: false,
        retryAfterSec,
        scope: 'ip',
        settings,
      };
    }

    return { allowed: true, settings };
  });
}

/**
 * Atomically records a failed login attempt for BOTH account and IP buckets.
 * Locks the account after `maxFailedAttempts` failures within `windowMinutes`.
 * Protects against credential stuffing across multiple accounts from one IP.
 */
export function recordFailedLogin(email, ipAddress, nowMs = Date.now()) {
  const settings = getSecuritySettings();
  if (!settings.enabled) {
    return { locked: false, attempts: 0 };
  }

  const acctKey = `login:acct:${hashIdentifier(email)}`;
  const ipKey = `login:ip:${hashIdentifier(ipAddress)}`;
  const maskedAcct = maskEmail(email);
  const maskedIpAddr = maskIp(ipAddress);
  const windowMs = settings.windowMinutes * 60_000;
  const lockoutMs = settings.lockoutDurationMinutes * 60_000;
  // IP-level credential-stuffing threshold (e.g. 3x account max across any accounts)
  const ipMaxAttempts = Math.max(settings.maxFailedAttempts * 3, 15);

  return runAtomic(() => {
    // 1. Account bucket update
    const acctRow = db.prepare('SELECT * FROM auth_rate_limits WHERE bucket_key = ?').get(acctKey);
    let acctCount = 1;
    let acctWindowStart = nowMs;

    if (acctRow) {
      const expiredLock = acctRow.locked_until_ms > 0 && acctRow.locked_until_ms <= nowMs;
      const expiredWindow = nowMs - acctRow.window_start_ms > windowMs;
      if (!expiredLock && !expiredWindow) {
        acctCount = acctRow.attempt_count + 1;
        acctWindowStart = acctRow.window_start_ms;
      }
    }

    const shouldLockAcct = acctCount >= settings.maxFailedAttempts;
    const acctLockedUntil = shouldLockAcct ? nowMs + lockoutMs : 0;
    const acctReason = shouldLockAcct
      ? `Exceeded ${settings.maxFailedAttempts} failed login attempts in ${settings.windowMinutes}m`
      : null;

    db.prepare(`
      INSERT INTO auth_rate_limits
        (bucket_key, scope, identifier_masked, ip_address, attempt_count, window_start_ms, locked_until_ms, lock_reason, updated_at)
      VALUES (?, 'login', ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(bucket_key) DO UPDATE SET
        ip_address = excluded.ip_address,
        attempt_count = excluded.attempt_count,
        window_start_ms = excluded.window_start_ms,
        locked_until_ms = excluded.locked_until_ms,
        lock_reason = excluded.lock_reason,
        updated_at = datetime('now')
    `).run(acctKey, maskedAcct, maskedIpAddr, acctCount, acctWindowStart, acctLockedUntil, acctReason);

    // 2. IP bucket update (prevents credential stuffing across different emails)
    const ipRow = db.prepare('SELECT * FROM auth_rate_limits WHERE bucket_key = ?').get(ipKey);
    let ipCount = 1;
    let ipWindowStart = nowMs;

    if (ipRow) {
      const expiredLock = ipRow.locked_until_ms > 0 && ipRow.locked_until_ms <= nowMs;
      const expiredWindow = nowMs - ipRow.window_start_ms > windowMs;
      if (!expiredLock && !expiredWindow) {
        ipCount = ipRow.attempt_count + 1;
        ipWindowStart = ipRow.window_start_ms;
      }
    }

    const shouldLockIp = ipCount >= ipMaxAttempts;
    const ipLockedUntil = shouldLockIp ? nowMs + lockoutMs : 0;
    const ipReason = shouldLockIp
      ? `Credential-stuffing protection: ${ipCount} failed logins from IP`
      : null;

    db.prepare(`
      INSERT INTO auth_rate_limits
        (bucket_key, scope, identifier_masked, ip_address, attempt_count, window_start_ms, locked_until_ms, lock_reason, updated_at)
      VALUES (?, 'login_ip', ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(bucket_key) DO UPDATE SET
        attempt_count = excluded.attempt_count,
        window_start_ms = excluded.window_start_ms,
        locked_until_ms = excluded.locked_until_ms,
        lock_reason = excluded.lock_reason,
        updated_at = datetime('now')
    `).run(ipKey, maskedIpAddr, maskedIpAddr, ipCount, ipWindowStart, ipLockedUntil, ipReason);

    logSecurityEvent({
      eventType: shouldLockAcct ? 'LOGIN_LOCKED' : 'LOGIN_FAILED',
      endpoint: '/api/auth/login',
      ipAddress,
      accountMasked: maskedAcct,
      attemptCount: acctCount,
      lockoutMinutes: shouldLockAcct ? settings.lockoutDurationMinutes : 0,
      reason: acctReason || 'Invalid credentials supplied',
    });

    return {
      locked: shouldLockAcct || shouldLockIp,
      attempts: acctCount,
      retryAfterSec: shouldLockAcct || shouldLockIp ? settings.lockoutDurationMinutes * 60 : 0,
    };
  });
}

/**
 * Resets failed login attempt counter for an account after a successful login.
 */
export function resetLoginAttempts(email, ipAddress) {
  const acctKey = `login:acct:${hashIdentifier(email)}`;
  const maskedAcct = maskEmail(email);

  runAtomic(() => {
    const existing = db.prepare('SELECT attempt_count FROM auth_rate_limits WHERE bucket_key = ?').get(acctKey);
    db.prepare('DELETE FROM auth_rate_limits WHERE bucket_key = ?').run(acctKey);

    if (existing && existing.attempt_count > 0) {
      logSecurityEvent({
        eventType: 'LOGIN_SUCCESS_RESET',
        endpoint: '/api/auth/login',
        ipAddress,
        accountMasked: maskedAcct,
        attemptCount: existing.attempt_count,
        lockoutMinutes: 0,
        reason: 'Counter reset on successful login',
      });
    }
  });
}

/**
 * Generic atomic fixed-window rate limiter for registration, forgot-password, OTP, and resend endpoints.
 * Increments counter atomically and blocks when limit is exceeded.
 */
export function consumeRateLimit({
  scope,
  identifier,
  identifierMasked,
  ipAddress,
  endpoint,
  maxRequests,
  windowMinutes,
  nowMs = Date.now(),
}) {
  const settings = getSecuritySettings();
  if (!settings.enabled) {
    return { allowed: true, remaining: maxRequests, retryAfterSec: 0 };
  }

  const bucketKey = `${scope}:${hashIdentifier(identifier)}`;
  const windowMs = windowMinutes * 60_000;
  const maskedIpAddr = maskIp(ipAddress);

  return runAtomic(() => {
    const row = db.prepare('SELECT * FROM auth_rate_limits WHERE bucket_key = ?').get(bucketKey);

    if (row && row.locked_until_ms > nowMs) {
      const retryAfterSec = Math.max(1, Math.ceil((row.locked_until_ms - nowMs) / 1000));
      logSecurityEvent({
        eventType: 'RATE_LIMIT_BLOCKED',
        endpoint,
        ipAddress,
        accountMasked: identifierMasked,
        attemptCount: row.attempt_count,
        lockoutMinutes: Math.ceil(retryAfterSec / 60),
        reason: row.lock_reason || `Rate limit exceeded on ${scope}`,
      });
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    let count = 1;
    let windowStart = nowMs;

    if (row && nowMs - row.window_start_ms <= windowMs) {
      count = row.attempt_count + 1;
      windowStart = row.window_start_ms;
    }

    if (count > maxRequests) {
      const lockUntil = windowStart + windowMs;
      const retryAfterSec = Math.max(1, Math.ceil((lockUntil - nowMs) / 1000));
      const lockReason = `Exceeded ${maxRequests} requests in ${windowMinutes}m on ${scope}`;

      db.prepare(`
        INSERT INTO auth_rate_limits
          (bucket_key, scope, identifier_masked, ip_address, attempt_count, window_start_ms, locked_until_ms, lock_reason, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(bucket_key) DO UPDATE SET
          attempt_count = excluded.attempt_count,
          locked_until_ms = excluded.locked_until_ms,
          lock_reason = excluded.lock_reason,
          updated_at = datetime('now')
      `).run(bucketKey, scope, identifierMasked, maskedIpAddr, count, windowStart, lockUntil, lockReason);

      logSecurityEvent({
        eventType: 'RATE_LIMIT_BLOCKED',
        endpoint,
        ipAddress,
        accountMasked: identifierMasked,
        attemptCount: count,
        lockoutMinutes: Math.ceil(retryAfterSec / 60),
        reason: lockReason,
      });

      return { allowed: false, remaining: 0, retryAfterSec };
    }

    db.prepare(`
      INSERT INTO auth_rate_limits
        (bucket_key, scope, identifier_masked, ip_address, attempt_count, window_start_ms, locked_until_ms, lock_reason, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, NULL, datetime('now'))
      ON CONFLICT(bucket_key) DO UPDATE SET
        ip_address = excluded.ip_address,
        attempt_count = excluded.attempt_count,
        window_start_ms = excluded.window_start_ms,
        locked_until_ms = 0,
        lock_reason = NULL,
        updated_at = datetime('now')
    `).run(bucketKey, scope, identifierMasked, maskedIpAddr, count, windowStart);

    return { allowed: true, remaining: Math.max(0, maxRequests - count), retryAfterSec: 0 };
  });
}

/**
 * Resets a specific rate-limit bucket (e.g. after successful OTP verification).
 */
export function resetRateLimitBucket(scope, identifier) {
  const bucketKey = `${scope}:${hashIdentifier(identifier)}`;
  db.prepare('DELETE FROM auth_rate_limits WHERE bucket_key = ?').run(bucketKey);
}
