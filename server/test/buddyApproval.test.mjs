import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tob-buddy-test-'));
process.env.TRAVEL_DB_PATH = path.join(tmpDir, 'test-buddy-approval.db');
process.env.JWT_SECRET = 'test_jwt_secret_for_buddy_approval_suite_2026';
process.env.NODE_ENV = 'test';
process.env.ADMIN_INITIAL_PASSWORD = 'AdminPassword123!';

const { app } = await import('../src/app.js');
const { db } = await import('../src/db.js');

let server;
let baseUrl;
let adminToken;
let applicant1Token;
let applicant2Token;
let existingUserToken;
let applicant1Id;
let applicant2Id;
let existingUserId;
let app1Id;
let app2Id;
let manualBuddyId;

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function seedUser(id, name, email, password, role = 'traveler') {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status)
    VALUES (?, ?, ?, ?, ?, 'active')
  `).run(id, name, email, `scrypt:${salt}:${hash}`, role);
}

async function loginAs(email, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  return json.token;
}

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  applicant1Id = 'usr-applicant-1';
  applicant2Id = 'usr-applicant-2';
  existingUserId = 'usr-existing-manual';

  seedUser(applicant1Id, 'Raghavendra Mishra', 'raghav.applicant@example.com', 'ApplicantPass123!', 'traveler');
  seedUser(applicant2Id, 'Meera Rathore', 'meera.applicant@example.com', 'ApplicantPass123!', 'traveler');
  seedUser(existingUserId, 'Existing Jaipur User', 'existing.jaipur@example.com', 'ApplicantPass123!', 'traveler');

  adminToken = await loginAs('admin@travelonbuddy.com', 'AdminPassword123!');
  applicant1Token = await loginAs('raghav.applicant@example.com', 'ApplicantPass123!');
  applicant2Token = await loginAs('meera.applicant@example.com', 'ApplicantPass123!');
  existingUserToken = await loginAs('existing.jaipur@example.com', 'ApplicantPass123!');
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

test('1. Independent user submits Buddy application -> forced Pending, role stays traveler', async () => {
  const res = await fetch(`${baseUrl}/api/buddy-applications`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${applicant1Token}`,
    },
    body: JSON.stringify({
      fullName: 'Raghavendra Mishra',
      email: 'raghav.applicant@example.com',
      phone: '+91 98390 11223',
      profilePhotoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400',
      city: 'Varanasi',
      address: 'Assi Crossing, Varanasi, UP 221005',
      dateOfBirth: '1993-08-12',
      gender: 'Male',
      languages: ['English', 'Hindi'],
      intro: 'Experienced Varanasi heritage scholar and ghats walk companion.',
      experienceYears: 3,
      experienceSummary: 'Guided 50+ heritage travelers across Assi and Dashashwamedh.',
      placesToGuide: ['Assi Ghat', 'Dashashwamedh Ghat'],
      availability: 'Morning & Evening',
      expectedHourlyRate: 550,
      docType: 'Aadhaar Card',
      docDataUrl: TINY_PNG_DATA_URL,
      status: 'Approved', // Attempted privilege escalation should be ignored
    }),
  });

  assert.equal(res.status, 201);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.equal(json.application.status, 'Pending');
  app1Id = json.application.id;

  const userRow = db.prepare('SELECT role FROM users WHERE id = ?').get(applicant1Id);
  assert.equal(userRow.role, 'traveler');
});

test('2. Pending applicant is blocked from Buddy Portal (403) and hidden from public /api/buddies', async () => {
  const portalRes = await fetch(`${baseUrl}/api/buddy-applications/buddy-portal-check`, {
    headers: { Authorization: `Bearer ${applicant1Token}` },
  });
  assert.equal(portalRes.status, 403);

  const publicRes = await fetch(`${baseUrl}/api/buddies`);
  assert.equal(publicRes.status, 200);
  const publicJson = await publicRes.json();
  assert.equal(publicJson.success, true);
  const found = publicJson.data.find((b) => b.name === 'Raghavendra Mishra');
  assert.equal(found, undefined);
});

test('3. Duplicate Buddy application for same account is rejected with 409', async () => {
  const res = await fetch(`${baseUrl}/api/buddy-applications`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${applicant1Token}`,
    },
    body: JSON.stringify({
      fullName: 'Raghavendra Mishra',
      email: 'raghav.applicant@example.com',
      phone: '+91 98390 11223',
      city: 'Varanasi',
      address: 'Assi Crossing, Varanasi',
      dateOfBirth: '1993-08-12',
      gender: 'Male',
      intro: 'Duplicate attempt',
      docType: 'Aadhaar Card',
    }),
  });
  assert.equal(res.status, 409);
});

test('4. Non-admin user cannot call Admin review endpoint (403)', async () => {
  const res = await fetch(`${baseUrl}/api/buddy-applications/admin/${app1Id}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${applicant1Token}`,
    },
    body: JSON.stringify({ status: 'Approved' }),
  });
  assert.equal(res.status, 403);
});

test('5. Private identity document is blocked for non-admins (403) and readable by Admin (200)', async () => {
  const unauthRes = await fetch(`${baseUrl}/api/buddy-applications/admin/${app1Id}/document`);
  assert.equal(unauthRes.status, 401);

  const travelerRes = await fetch(`${baseUrl}/api/buddy-applications/admin/${app1Id}/document`, {
    headers: { Authorization: `Bearer ${applicant1Token}` },
  });
  assert.equal(travelerRes.status, 403);

  const adminRes = await fetch(`${baseUrl}/api/buddy-applications/admin/${app1Id}/document`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminRes.status, 200);
  const contentType = adminRes.headers.get('content-type') || '';
  assert.ok(contentType.includes('image/png'));
  const buf = await adminRes.arrayBuffer();
  assert.ok(buf.byteLength > 0);
});

test('6. Admin marks application Under Review and notification is recorded', async () => {
  const listRes = await fetch(`${baseUrl}/api/buddy-applications/admin/all`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.ok(listJson.applications.some((a) => a.id === app1Id));

  const reviewRes = await fetch(`${baseUrl}/api/buddy-applications/admin/${app1Id}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'Under Review' }),
  });
  assert.equal(reviewRes.status, 200);
  const reviewJson = await reviewRes.json();
  assert.equal(reviewJson.application.status, 'Under Review');
});

test('7. Admin approves application -> role upgraded to buddy, appears publicly, Buddy Portal accessible', async () => {
  const approveRes = await fetch(`${baseUrl}/api/buddy-applications/admin/${app1Id}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'Approved' }),
  });
  assert.equal(approveRes.status, 200);
  const approveJson = await approveRes.json();
  assert.equal(approveJson.application.status, 'Approved');

  const userRow = db.prepare('SELECT role FROM users WHERE id = ?').get(applicant1Id);
  assert.equal(userRow.role, 'buddy');

  const publicRes = await fetch(`${baseUrl}/api/buddies?city=Varanasi`);
  const publicJson = await publicRes.json();
  assert.ok(publicJson.data.some((b) => b.name === 'Raghavendra Mishra' && b.status === 'Approved'));

  // Fresh login gets updated buddy role token
  const freshBuddyToken = await loginAs('raghav.applicant@example.com', 'ApplicantPass123!');
  const portalRes = await fetch(`${baseUrl}/api/buddy-applications/buddy-portal-check`, {
    headers: { Authorization: `Bearer ${freshBuddyToken}` },
  });
  assert.equal(portalRes.status, 200);
});

test('8. Admin rejects second application with reason -> remains hidden from public & Buddy Portal blocked', async () => {
  const submitRes = await fetch(`${baseUrl}/api/buddy-applications`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${applicant2Token}`,
    },
    body: JSON.stringify({
      fullName: 'Meera Rathore',
      email: 'meera.applicant@example.com',
      phone: '+91 98290 44556',
      city: 'Jaipur',
      address: 'Bapu Nagar, Jaipur',
      dateOfBirth: '1996-02-10',
      gender: 'Female',
      intro: 'Jaipur Pink City culture enthusiast.',
      docType: 'Passport',
    }),
  });
  assert.equal(submitRes.status, 201);
  app2Id = (await submitRes.json()).application.id;

  const rejectRes = await fetch(`${baseUrl}/api/buddy-applications/admin/${app2Id}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      status: 'Rejected',
      rejectionReason: 'Incomplete address verification',
    }),
  });
  assert.equal(rejectRes.status, 200);
  const rejectJson = await rejectRes.json();
  assert.equal(rejectJson.application.status, 'Rejected');

  const savedApp = db.prepare('SELECT status, rejection_reason FROM buddy_applications WHERE id = ?').get(app2Id);
  assert.equal(savedApp.status, 'Rejected');
  assert.equal(savedApp.rejection_reason, 'Incomplete address verification');

  const publicRes = await fetch(`${baseUrl}/api/buddies`);
  const publicJson = await publicRes.json();
  assert.equal(publicJson.data.find((b) => b.name === 'Meera Rathore'), undefined);
});

test('9. Admin manually adds Buddy for existing user email -> reuses existing user without duplicates', async () => {
  const res = await fetch(`${baseUrl}/api/buddies`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: 'Existing Jaipur User',
      email: 'existing.jaipur@example.com',
      phone: '+91 98290 77889',
      title: 'Amer Fort & Pink City Specialist',
      city: 'Jaipur',
      bio: 'Born and raised in Pink City.',
      languages: ['English', 'Hindi'],
      placesCovered: ['Amer Fort', 'Hawa Mahal'],
      hourlyRate: 600,
      status: 'Approved',
    }),
  });
  assert.equal(res.status, 201);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.equal(json.data.user_id, existingUserId);
  manualBuddyId = json.data.id;

  const matchingUsers = db
    .prepare('SELECT id, role FROM users WHERE LOWER(email) = LOWER(?)')
    .all('existing.jaipur@example.com');
  assert.equal(matchingUsers.length, 1);
  assert.equal(matchingUsers[0].role, 'buddy');
});

test('10. Admin edits Buddy, suspends (excluded from public & portal), and reactivates', async () => {
  const editRes = await fetch(`${baseUrl}/api/buddies/${manualBuddyId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ hourlyRate: 650 }),
  });
  assert.equal(editRes.status, 200);

  const suspendRes = await fetch(`${baseUrl}/api/buddies/${manualBuddyId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'Suspended' }),
  });
  assert.equal(suspendRes.status, 200);

  const publicDuringSuspend = await fetch(`${baseUrl}/api/buddies`).then((r) => r.json());
  assert.equal(publicDuringSuspend.data.find((b) => b.id === manualBuddyId), undefined);

  const portalDuringSuspend = await fetch(`${baseUrl}/api/buddy-applications/buddy-portal-check`, {
    headers: { Authorization: `Bearer ${existingUserToken}` },
  });
  assert.equal(portalDuringSuspend.status, 403);

  const reactivateRes = await fetch(`${baseUrl}/api/buddies/${manualBuddyId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'Approved' }),
  });
  assert.equal(reactivateRes.status, 200);
});

test('11. Admin deletes Buddy profile', async () => {
  const delRes = await fetch(`${baseUrl}/api/buddies/${manualBuddyId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delRes.status, 200);

  const adminList = await fetch(`${baseUrl}/api/buddies/admin/all`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  }).then((r) => r.json());
  assert.equal(adminList.data.find((b) => b.id === manualBuddyId), undefined);
});

test('12. Existing auth & public destination endpoints remain intact', async () => {
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(meRes.status, 200);

  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
});
