import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tob-bsrv-test-'));
process.env.TRAVEL_DB_PATH = path.join(tmpDir, 'test-buddy-services.db');
process.env.JWT_SECRET = 'test_jwt_secret_for_buddy_services_suite_2026';
process.env.NODE_ENV = 'test';
process.env.ADMIN_INITIAL_PASSWORD = 'AdminPassword123!';

const { app } = await import('../src/app.js');
const { db } = await import('../src/db.js');

let server;
let baseUrl;
let buddy1Token;
let buddy2Token;
let travelerToken;
let createdServiceId;

function seedUserAndBuddy(userId, buddyId, name, email, role, buddyStatus) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync('Pass123456!', salt, 64).toString('hex');
  db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status)
    VALUES (?, ?, ?, ?, ?, 'active')
  `).run(userId, name, email, `scrypt:${salt}:${hash}`, role);

  if (buddyId) {
    db.prepare(`
      INSERT OR IGNORE INTO buddies (id, user_id, name, email, title, city, bio, hourly_rate, status)
      VALUES (?, ?, ?, ?, 'Local Specialist', 'Varanasi', 'Local guide', 500, ?)
    `).run(buddyId, userId, name, email, buddyStatus);
  }
}

async function login(email) {
  return (
    await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Pass123456!' }),
    }).then((r) => r.json())
  ).token;
}

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  seedUserAndBuddy('usr-b1', 'buddy-b1', 'Buddy One', 'buddy1@example.com', 'buddy', 'Approved');
  seedUserAndBuddy('usr-b2', 'buddy-b2', 'Buddy Two', 'buddy2@example.com', 'buddy', 'Approved');
  seedUserAndBuddy('usr-tr', null, 'Traveler User', 'traveler.bsrv@example.com', 'traveler', null);

  buddy1Token = await login('buddy1@example.com');
  buddy2Token = await login('buddy2@example.com');
  travelerToken = await login('traveler.bsrv@example.com');
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  try {
    db.close();
  } catch {
    // ignore
  }
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // ignore
  }
});

test('1. Non-buddy traveler is blocked (403) from /api/buddies/me/* endpoints', async () => {
  const res = await fetch(`${baseUrl}/api/buddies/me/profile`, {
    headers: { Authorization: `Bearer ${travelerToken}` },
  });
  assert.equal(res.status, 403);
});

test('2. Approved buddy reads and updates own profile, availability & hourlyRate', async () => {
  const getRes = await fetch(`${baseUrl}/api/buddies/me/profile`, {
    headers: { Authorization: `Bearer ${buddy1Token}` },
  });
  assert.equal(getRes.status, 200);
  const getJson = await getRes.json();
  assert.equal(getJson.data.id, 'buddy-b1');

  const putRes = await fetch(`${baseUrl}/api/buddies/me/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buddy1Token}` },
    body: JSON.stringify({
      title: 'Updated Varanasi Scholar',
      availability: 'Available: Mon, Wed, Fri',
      hourlyRate: 750,
    }),
  });
  assert.equal(putRes.status, 200);
  const putJson = await putRes.json();
  assert.equal(putJson.data.title, 'Updated Varanasi Scholar');
  assert.equal(putJson.data.availability, 'Available: Mon, Wed, Fri');
  assert.equal(putJson.data.hourly_rate, 750);
});

test('3. Approved buddy creates, lists, and deletes custom service with IDOR protection', async () => {
  const createRes = await fetch(`${baseUrl}/api/buddies/me/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buddy1Token}` },
    body: JSON.stringify({
      name: 'Morning Boat & Ghat Walk',
      city: 'Varanasi',
      duration: '3 Hours',
      rate: 1200,
    }),
  });
  assert.equal(createRes.status, 201);
  createdServiceId = (await createRes.json()).data.id;

  const listRes = await fetch(`${baseUrl}/api/buddies/me/services`, {
    headers: { Authorization: `Bearer ${buddy1Token}` },
  }).then((r) => r.json());
  assert.ok(listRes.data.some((s) => s.id === createdServiceId));

  // Buddy 2 cannot delete Buddy 1's service (IDOR protection)
  const idorDel = await fetch(`${baseUrl}/api/buddies/me/services/${createdServiceId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${buddy2Token}` },
  });
  assert.equal(idorDel.status, 404);

  // Buddy 1 deletes own service
  const ownDel = await fetch(`${baseUrl}/api/buddies/me/services/${createdServiceId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${buddy1Token}` },
  });
  assert.equal(ownDel.status, 200);
});
