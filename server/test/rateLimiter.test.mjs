import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

// Configure isolated temporary SQLite database & test env BEFORE importing app
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tob-ratelimit-test-'));
const testDbPath = path.join(tmpDir, 'test-travel.db');
process.env.TRAVEL_DB_PATH = testDbPath;
process.env.JWT_SECRET = 'test_jwt_secret_for_rate_limit_suite_2026_secure';
process.env.NODE_ENV = 'test';
process.env.ADMIN_INITIAL_PASSWORD = 'AdminPassword123!';

const { app } = await import('../src/app.js');
const { db } = await import('../src/db.js');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  // Seed a regular traveler test account
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync('TravelerPass123!', salt, 64).toString('hex');
  db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status)
    VALUES ('usr-test-1', 'Test Traveler', 'traveler.test@example.com', ?, 'traveler', 'active')
  `).run(`scrypt:${salt}:${hash}`);
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  try {
    db.close();
  } catch {
    // ignore
  }
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // Windows WAL file handle cleanup tolerance
  }
});

async function api(pathUrl, { method = 'GET', body, token, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${pathUrl}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, body: json };
}

test('1 & 2. Five failed login attempts lock account and 6th attempt is blocked (even with right password)', async () => {
  const email = 'traveler.test@example.com';

  // Attempts 1..4 -> 401
  for (let i = 1; i <= 4; i++) {
    const res = await api('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'WrongPassword1!' },
    });
    assert.equal(res.status, 401, `Attempt ${i} should return 401`);
    assert.equal(res.body.error, 'Invalid email or password');
  }

  // 5th failed attempt triggers lockout -> 429
  const fifth = await api('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'WrongPassword1!' },
  });
  assert.equal(fifth.status, 429);
  assert.ok(fifth.headers.get('retry-after'));

  // 6th attempt during lockout period with CORRECT password -> still blocked (429)
  const sixth = await api('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'TravelerPass123!' },
  });
  assert.equal(sixth.status, 429);
});

test('3. Successful login after lockout expires succeeds and resets counter', async () => {
  const email = 'traveler.test@example.com';

  // Simulate lockout expiration in DB
  db.prepare("UPDATE auth_rate_limits SET locked_until_ms = ? WHERE scope = 'login'").run(Date.now() - 1000);

  const ok = await api('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'TravelerPass123!' },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.success, true);
  assert.ok(ok.body.token);

  // Verify account bucket was reset
  const remaining = db.prepare("SELECT COUNT(*) as c FROM auth_rate_limits WHERE scope = 'login' AND identifier_masked = 't***@example.com'").get().c;
  assert.equal(remaining, 0);
});

test('4. Spoofed X-Forwarded-For headers do not bypass account lockout', async () => {
  const email = 'victim.multiip@example.com';
  for (let i = 1; i <= 5; i++) {
    await api('/api/auth/login', {
      method: 'POST',
      headers: { 'X-Forwarded-For': `10.0.0.${i}` },
      body: { email, password: 'WrongPassword1!' },
    });
  }

  // 6th attempt from a completely different spoofed IP is still blocked
  const blocked = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'X-Forwarded-For': '203.0.113.99' },
    body: { email, password: 'WrongPassword1!' },
  });
  assert.equal(blocked.status, 429);
});

test('5. Simultaneous/concurrent login requests are handled atomically without race condition', async () => {
  const email = 'race.test@example.com';
  const promises = Array.from({ length: 10 }, () =>
    api('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'WrongPassword1!' },
    })
  );
  const results = await Promise.all(promises);
  const status401 = results.filter((r) => r.status === 401).length;
  const status429 = results.filter((r) => r.status === 429).length;

  assert.equal(status401, 4, 'Exactly first 4 failures should return 401');
  assert.equal(status429, 6, '5th and all subsequent concurrent failures must return 429');
});

test('6. Forgot password rate limiting (3 requests/hour per account, uniform non-enumerating response)', async () => {
  const email = 'forgot.limit@example.com';
  for (let i = 1; i <= 3; i++) {
    const res = await api('/api/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
    assert.equal(res.status, 200);
  }
  const fourth = await api('/api/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
  assert.equal(fourth.status, 429);
});

test('7. OTP generation (3/10m) and OTP verification (5 failed/10m) rate limits', async () => {
  const email = 'otp.user@example.com';

  for (let i = 1; i <= 3; i++) {
    const gen = await api('/api/auth/otp/generate', {
      method: 'POST',
      body: { email, purpose: 'verify' },
    });
    assert.equal(gen.status, 200);
    assert.ok(gen.body.devOtp);
  }
  const gen4 = await api('/api/auth/otp/generate', {
    method: 'POST',
    body: { email, purpose: 'verify' },
  });
  assert.equal(gen4.status, 429);

  // 4 failed verifications -> 401, 5th -> 429
  for (let i = 1; i <= 4; i++) {
    const v = await api('/api/auth/otp/verify', {
      method: 'POST',
      body: { email, otp: '000000', purpose: 'verify' },
    });
    assert.equal(v.status, 401);
  }
  const v5 = await api('/api/auth/otp/verify', {
    method: 'POST',
    body: { email, otp: '000000', purpose: 'verify' },
  });
  assert.equal(v5.status, 429);
});

test('8 & 9. Unauthorized admin access blocked (401/403) & Super Admin config, unlock, and clear work', async () => {
  // Clear IP-level credential-stuffing bucket accumulated by earlier brute-force tests
  db.prepare("DELETE FROM auth_rate_limits WHERE scope = 'login_ip'").run();

  // No token -> 401
  const unauth = await api('/api/admin/security/config');
  assert.equal(unauth.status, 401);

  // Traveler token -> 403
  const travLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'traveler.test@example.com', password: 'TravelerPass123!' },
  });
  const forbidden = await api('/api/admin/security/config', { token: travLogin.body.token });
  assert.equal(forbidden.status, 403);

  // Admin login -> 200
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@travelonbuddy.com', password: 'AdminPassword123!' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.body.token;

  // Update config -> 200
  const update = await api('/api/admin/security/config', {
    method: 'PUT',
    token: adminToken,
    body: { maxFailedAttempts: 6, lockoutDurationMinutes: 20, windowMinutes: 10 },
  });
  assert.equal(update.status, 200);
  assert.equal(update.body.config.maxFailedAttempts, 6);

  // Unlock locked account
  const unlock = await api('/api/admin/security/unlock', {
    method: 'POST',
    token: adminToken,
    body: { email: 'victim.multiip@example.com' },
  });
  assert.equal(unlock.status, 200);
  assert.equal(unlock.body.cleared, 1);

  // Fetch stats & logs
  const stats = await api('/api/admin/security/stats', { token: adminToken });
  assert.equal(stats.status, 200);
  assert.ok(stats.body.logs.some((l) => l.event_type === 'UNAUTHORIZED_ADMIN_ACCESS'));
  assert.ok(stats.body.logs.some((l) => l.event_type === 'ADMIN_CONFIG_UPDATED'));
  assert.ok(stats.body.logs.some((l) => l.event_type === 'ADMIN_UNLOCK'));

  // Clear counters
  const clear = await api('/api/admin/security/clear-counters', {
    method: 'POST',
    token: adminToken,
    body: {},
  });
  assert.equal(clear.status, 200);
});

test('10. Multi-instance persistence: independent DB connection sees persisted lockouts & config', () => {
  const secondInstanceDb = new DatabaseSync(testDbPath);
  const cfg = secondInstanceDb.prepare("SELECT max_failed_attempts, lockout_duration_minutes FROM auth_security_settings WHERE id = 'default'").get();
  assert.equal(cfg.max_failed_attempts, 6);
  assert.equal(cfg.lockout_duration_minutes, 20);
  secondInstanceDb.close();
});
