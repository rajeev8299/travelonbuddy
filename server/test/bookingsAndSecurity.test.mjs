import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tob-bksec-test-'));
process.env.TRAVEL_DB_PATH = path.join(tmpDir, 'test-bookings-sec.db');
process.env.JWT_SECRET = 'test_jwt_secret_for_bookings_and_security_suite_2026';
process.env.NODE_ENV = 'test';
process.env.ADMIN_INITIAL_PASSWORD = 'AdminPassword123!';

const { app } = await import('../src/app.js');
const { db } = await import('../src/db.js');

let server;
let baseUrl;
let adminToken;
let travelerToken;
let buddy1Token;
let buddy2Token;
let bookingId;
let enquiryId;
let ticketId;

function seedAccount(userId, buddyId, name, email, password, role, buddyStatus) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status)
    VALUES (?, ?, ?, ?, ?, 'active')
  `).run(userId, name, email, `scrypt:${salt}:${hash}`, role);

  if (buddyId) {
    db.prepare(`
      INSERT OR IGNORE INTO buddies (id, user_id, name, email, title, city, bio, hourly_rate, status)
      VALUES (?, ?, ?, ?, 'Local Guide', 'Varanasi', 'Local guide', 500, ?)
    `).run(buddyId, userId, name, email, buddyStatus);
  }
}

async function login(email, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return { status: res.status, json: await res.json() };
}

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  seedAccount('usr-bk-trav', null, 'Traveler Bk', 'traveler.bk@example.com', 'Pass123456!', 'traveler', null);
  seedAccount('usr-bk-b1', 'buddy-bk-1', 'Buddy Bk1', 'buddy1.bk@example.com', 'Pass123456!', 'buddy', 'Approved');
  seedAccount('usr-bk-b2', 'buddy-bk-2', 'Buddy Bk2', 'buddy2.bk@example.com', 'Pass123456!', 'buddy', 'Approved');

  adminToken = (await login('admin@travelonbuddy.com', 'AdminPassword123!')).json.token;
  travelerToken = (await login('traveler.bk@example.com', 'Pass123456!')).json.token;
  buddy1Token = (await login('buddy1.bk@example.com', 'Pass123456!')).json.token;
  buddy2Token = (await login('buddy2.bk@example.com', 'Pass123456!')).json.token;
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

test('1. Booking creation forces Request Submitted & Pending payment regardless of client payload', async () => {
  const res = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${travelerToken}` },
    body: JSON.stringify({
      destination: 'Varanasi (Kashi)',
      startDate: '2026-12-20',
      category: 'HALF_DAY',
      travelerCount: 2,
      travelerName: 'Traveler Bk',
      travelerEmail: 'traveler.bk@example.com',
      assignedBuddyId: 'buddy-bk-1',
      status: 'Booking Confirmed', // tamper attempt
      paymentStatus: 'Successful', // tamper attempt
      priceBreakdown: { baseRate: 1400, serviceFee: 150, totalAmount: 1550 },
    }),
  });
  assert.equal(res.status, 201);
  const json = await res.json();
  assert.equal(json.data.status, 'Request Submitted');
  assert.equal(json.data.paymentStatus, 'Pending');
  bookingId = json.data.id;
});

test('2. Traveler cannot self-confirm booking (403); Admin assigns & confirms; Buddy IDOR blocked', async () => {
  const travConfirm = await fetch(`${baseUrl}/api/bookings/${bookingId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${travelerToken}` },
    body: JSON.stringify({ status: 'Booking Confirmed' }),
  });
  assert.equal(travConfirm.status, 403);

  // Buddy 2 (not assigned) cannot accept Buddy 1's booking
  const buddy2Accept = await fetch(`${baseUrl}/api/bookings/${bookingId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buddy2Token}` },
    body: JSON.stringify({ status: 'Buddy Accepted' }),
  });
  assert.equal(buddy2Accept.status, 403);

  // Assigned Buddy 1 accepts
  const buddy1Accept = await fetch(`${baseUrl}/api/bookings/${bookingId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buddy1Token}` },
    body: JSON.stringify({ status: 'Buddy Accepted' }),
  });
  assert.equal(buddy1Accept.status, 200);
  assert.equal((await buddy1Accept.json()).data.status, 'Buddy Accepted');

  // Admin confirms
  const adminConfirm = await fetch(`${baseUrl}/api/bookings/${bookingId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'Booking Confirmed' }),
  });
  assert.equal(adminConfirm.status, 200);
  assert.equal((await adminConfirm.json()).data.status, 'Booking Confirmed');

  // Traveler cancels own booking
  const travCancel = await fetch(`${baseUrl}/api/bookings/${bookingId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${travelerToken}` },
    body: JSON.stringify({ status: 'Cancelled', cancellationReason: 'Plans changed' }),
  });
  assert.equal(travCancel.status, 200);
  assert.equal((await travCancel.json()).data.status, 'Cancelled');
});

test('3. Enquiries and Support Tickets persist with role-based access control', async () => {
  const enqRes = await fetch(`${baseUrl}/api/support/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Guest User',
      email: 'guest@example.com',
      subject: 'Group visit query',
      message: 'Planning a 4-person ghat walk.',
      city: 'Varanasi',
    }),
  });
  assert.equal(enqRes.status, 201);
  enquiryId = (await enqRes.json()).data.id;

  const nonAdminEnq = await fetch(`${baseUrl}/api/support/enquiries/admin`, {
    headers: { Authorization: `Bearer ${travelerToken}` },
  });
  assert.equal(nonAdminEnq.status, 403);

  const adminEnqPatch = await fetch(`${baseUrl}/api/support/enquiries/admin/${enquiryId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'Resolved' }),
  });
  assert.equal(adminEnqPatch.status, 200);

  const tktRes = await fetch(`${baseUrl}/api/support/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${travelerToken}` },
    body: JSON.stringify({
      subject: 'Pickup location update',
      category: 'Booking Issue',
      message: 'Please update pickup to Assi Ghat.',
    }),
  });
  assert.equal(tktRes.status, 201);
  ticketId = (await tktRes.json()).data.id;

  const myTickets = await fetch(`${baseUrl}/api/support/tickets/me`, {
    headers: { Authorization: `Bearer ${travelerToken}` },
  }).then((r) => r.json());
  assert.ok(myTickets.data.some((t) => t.id === ticketId));
});

test('4. Password change & JWT logout revocation invalidate old tokens immediately', async () => {
  const badChange = await fetch(`${baseUrl}/api/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${travelerToken}` },
    body: JSON.stringify({ currentPassword: 'WrongPassword!', newPassword: 'NewPassword123!' }),
  });
  assert.equal(badChange.status, 401);

  const goodChange = await fetch(`${baseUrl}/api/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${travelerToken}` },
    body: JSON.stringify({ currentPassword: 'Pass123456!', newPassword: 'NewPassword123!' }),
  });
  assert.equal(goodChange.status, 200);

  // Logout revokes current JWT
  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${travelerToken}` },
  });
  assert.equal(logoutRes.status, 200);

  // Reusing revoked JWT must fail with 401
  const meAfterLogout = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${travelerToken}` },
  });
  assert.equal(meAfterLogout.status, 401);

  // Logging in with new password succeeds
  const relogin = await login('traveler.bk@example.com', 'NewPassword123!');
  assert.equal(relogin.status, 200);
  assert.ok(relogin.json.token);
});
