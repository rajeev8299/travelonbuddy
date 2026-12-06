import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import {
  getClientIp,
  getSecuritySettings,
  hashIdentifier,
  maskEmail,
  logSecurityEvent,
} from '../rateLimiter.js';

export const securityRouter = Router();

// All routes in this router require verified JWT + live DB admin status
securityRouter.use(requireAuth, requireAdmin);

/**
 * GET /api/admin/security/config
 * Returns current login security & rate-limit configuration
 */
securityRouter.get('/config', (req, res) => {
  try {
    return res.json({ success: true, config: getSecuritySettings() });
  } catch (err) {
    console.error('[ADMIN SECURITY] Failed to read config:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load security configuration' });
  }
});

/**
 * PUT /api/admin/security/config
 * Updates login rate-limiting settings with strict validation & audit logging
 */
securityRouter.put('/config', (req, res) => {
  const clientIp = getClientIp(req);
  const {
    enabled,
    maxFailedAttempts,
    lockoutDurationMinutes,
    windowMinutes,
    registrationLimitPerHour,
    forgotPasswordLimitPerHour,
    otpGenLimitPer10m,
    otpVerifyLimitPer10m,
    resendVerifyLimitPer15m,
  } = req.body || {};

  const current = getSecuritySettings();

  const nextEnabled = typeof enabled === 'boolean' ? enabled : current.enabled;
  const nextMaxFailed = maxFailedAttempts !== undefined ? Number(maxFailedAttempts) : current.maxFailedAttempts;
  const nextLockoutMins = lockoutDurationMinutes !== undefined ? Number(lockoutDurationMinutes) : current.lockoutDurationMinutes;
  const nextWindowMins = windowMinutes !== undefined ? Number(windowMinutes) : current.windowMinutes;
  const nextRegLimit = registrationLimitPerHour !== undefined ? Number(registrationLimitPerHour) : current.registrationLimitPerHour;
  const nextForgotLimit = forgotPasswordLimitPerHour !== undefined ? Number(forgotPasswordLimitPerHour) : current.forgotPasswordLimitPerHour;
  const nextOtpGenLimit = otpGenLimitPer10m !== undefined ? Number(otpGenLimitPer10m) : current.otpGenLimitPer10m;
  const nextOtpVerifyLimit = otpVerifyLimitPer10m !== undefined ? Number(otpVerifyLimitPer10m) : current.otpVerifyLimitPer10m;
  const nextResendLimit = resendVerifyLimitPer15m !== undefined ? Number(resendVerifyLimitPer15m) : current.resendVerifyLimitPer15m;

  // Validate numeric bounds to prevent disabling via absurd values or DoS
  if (!Number.isInteger(nextMaxFailed) || nextMaxFailed < 1 || nextMaxFailed > 50) {
    return res.status(400).json({ success: false, error: 'maxFailedAttempts must be an integer between 1 and 50' });
  }
  if (!Number.isInteger(nextLockoutMins) || nextLockoutMins < 1 || nextLockoutMins > 1440) {
    return res.status(400).json({ success: false, error: 'lockoutDurationMinutes must be an integer between 1 and 1440' });
  }
  if (!Number.isInteger(nextWindowMins) || nextWindowMins < 1 || nextWindowMins > 1440) {
    return res.status(400).json({ success: false, error: 'windowMinutes must be an integer between 1 and 1440' });
  }

  const otherLimits = [nextRegLimit, nextForgotLimit, nextOtpGenLimit, nextOtpVerifyLimit, nextResendLimit];
  if (otherLimits.some((v) => !Number.isInteger(v) || v < 1 || v > 200)) {
    return res.status(400).json({ success: false, error: 'Endpoint rate limits must be integers between 1 and 200' });
  }

  try {
    db.prepare(`
      UPDATE auth_security_settings SET
        enabled = ?,
        max_failed_attempts = ?,
        lockout_duration_minutes = ?,
        window_minutes = ?,
        registration_limit_per_hour = ?,
        forgot_password_limit_per_hour = ?,
        otp_gen_limit_per_10m = ?,
        otp_verify_limit_per_10m = ?,
        resend_verify_limit_per_15m = ?,
        updated_by = ?,
        updated_at = datetime('now')
      WHERE id = 'default'
    `).run(
      nextEnabled ? 1 : 0,
      nextMaxFailed,
      nextLockoutMins,
      nextWindowMins,
      nextRegLimit,
      nextForgotLimit,
      nextOtpGenLimit,
      nextOtpVerifyLimit,
      nextResendLimit,
      req.user.email || req.user.id
    );

    logSecurityEvent({
      eventType: 'ADMIN_CONFIG_UPDATED',
      endpoint: '/api/admin/security/config',
      ipAddress: clientIp,
      accountMasked: maskEmail(req.user.email),
      attemptCount: nextMaxFailed,
      lockoutMinutes: nextLockoutMins,
      reason: `Policy ${nextEnabled ? 'enabled' : 'disabled'}: max=${nextMaxFailed}, lock=${nextLockoutMins}m, window=${nextWindowMins}m`,
      actorId: req.user.id,
    });

    return res.json({ success: true, config: getSecuritySettings() });
  } catch (err) {
    console.error('[ADMIN SECURITY] Failed to update config:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update security configuration' });
  }
});

/**
 * GET /api/admin/security/stats
 * Returns active lockouts, blocked counts, and security audit logs
 */
securityRouter.get('/stats', (req, res) => {
  try {
    const nowMs = Date.now();
    const activeLockouts = db.prepare(`
      SELECT bucket_key, scope, identifier_masked, ip_address, attempt_count, locked_until_ms, lock_reason, updated_at
      FROM auth_rate_limits
      WHERE locked_until_ms > ?
      ORDER BY locked_until_ms DESC
      LIMIT 100
    `).all(nowMs);

    const blocked24h = db.prepare(`
      SELECT COUNT(*) as count FROM auth_security_logs
      WHERE event_type IN ('LOGIN_BLOCKED', 'LOGIN_LOCKED', 'RATE_LIMIT_BLOCKED')
        AND created_at >= datetime('now', '-1 day')
    `).get().count;

    const failed24h = db.prepare(`
      SELECT COUNT(*) as count FROM auth_security_logs
      WHERE event_type = 'LOGIN_FAILED'
        AND created_at >= datetime('now', '-1 day')
    `).get().count;

    const recentLogs = db.prepare(`
      SELECT id, created_at, event_type, endpoint, ip_address, account_masked, attempt_count, lockout_minutes, reason
      FROM auth_security_logs
      ORDER BY created_at DESC, rowid DESC
      LIMIT 100
    `).all();

    return res.json({
      success: true,
      stats: {
        activeLockoutCount: activeLockouts.length,
        blockedAttempts24h: blocked24h,
        failedLogins24h: failed24h,
      },
      activeLockouts,
      logs: recentLogs,
    });
  } catch (err) {
    console.error('[ADMIN SECURITY] Failed to fetch stats:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load security telemetry' });
  }
});

/**
 * POST /api/admin/security/unlock
 * Manually unlocks a locked account/bucket by bucketKey or email
 */
securityRouter.post('/unlock', (req, res) => {
  const clientIp = getClientIp(req);
  const { bucketKey, email } = req.body || {};

  if (!bucketKey && !email) {
    return res.status(400).json({ success: false, error: 'bucketKey or email is required' });
  }

  try {
    const targetKey = bucketKey
      ? String(bucketKey).slice(0, 120)
      : `login:acct:${hashIdentifier(String(email).trim().toLowerCase())}`;

    const existing = db.prepare('SELECT identifier_masked FROM auth_rate_limits WHERE bucket_key = ?').get(targetKey);
    const result = db.prepare('DELETE FROM auth_rate_limits WHERE bucket_key = ?').run(targetKey);

    logSecurityEvent({
      eventType: 'ADMIN_UNLOCK',
      endpoint: '/api/admin/security/unlock',
      ipAddress: clientIp,
      accountMasked: existing?.identifier_masked || (email ? maskEmail(email) : '***'),
      reason: `Manual unlock by admin (${result.changes} bucket cleared)`,
      actorId: req.user.id,
    });

    return res.json({ success: true, cleared: result.changes });
  } catch (err) {
    console.error('[ADMIN SECURITY] Unlock failed:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to unlock account' });
  }
});

/**
 * POST /api/admin/security/clear-counters
 * Clears all or scoped rate-limit counters when authorized
 */
securityRouter.post('/clear-counters', (req, res) => {
  const clientIp = getClientIp(req);
  const { scope } = req.body || {};

  try {
    let result;
    if (scope && typeof scope === 'string') {
      result = db.prepare('DELETE FROM auth_rate_limits WHERE scope = ?').run(scope.slice(0, 60));
    } else {
      result = db.prepare('DELETE FROM auth_rate_limits').run();
    }

    logSecurityEvent({
      eventType: 'ADMIN_CLEAR_COUNTERS',
      endpoint: '/api/admin/security/clear-counters',
      ipAddress: clientIp,
      accountMasked: maskEmail(req.user.email),
      reason: `Cleared ${result.changes} rate-limit counter(s)${scope ? ` (scope=${scope})` : ''}`,
      actorId: req.user.id,
    });

    return res.json({ success: true, cleared: result.changes });
  } catch (err) {
    console.error('[ADMIN SECURITY] Clear counters failed:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to clear rate-limit counters' });
  }
});
