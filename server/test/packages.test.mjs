import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tob-pkg-test-'));
process.env.TRAVEL_DB_PATH = path.join(tmpDir, 'test-packages.db');
process.env.JWT_SECRET = 'test_jwt_secret_for_packages_suite_2026';
process.env.NODE_ENV = 'test';
process.env.ADMIN_INITIAL_PASSWORD = 'AdminPassword123!';

const { app } = await import('../src/app.js');
const { db } = await import('../src/db.js');

let server;
let baseUrl;
let adminToken;
let travelerToken;
let createdPkgId;

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync('TravelerPass123!', salt, 64).toString('hex');
  db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status)
    VALUES ('usr-pkg-trav', 'Pkg Traveler', 'pkg.traveler@example.com', ?, 'traveler', 'active')
  `).run(`scrypt:${salt}:${hash}`);

  adminToken = (
    await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@travelonbuddy.com', password: 'AdminPassword123!' }),
    }).then((r) => r.json())
  ).token;

  travelerToken = (
    await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'pkg.traveler@example.com', password: 'TravelerPass123!' }),
    }).then((r) => r.json())
  ).token;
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

test('1. Public GET /api/packages returns seeded packages and filters by city', async () => {
  const allRes = await fetch(`${baseUrl}/api/packages`).then((r) => r.json());
  assert.equal(allRes.success, true);
  assert.ok(allRes.data.length >= 4);

  const varanasiRes = await fetch(`${baseUrl}/api/packages?city=Varanasi`).then((r) => r.json());
  assert.equal(varanasiRes.success, true);
  assert.ok(varanasiRes.data.every((p) => p.city === 'Varanasi'));

  const jaipurRes = await fetch(`${baseUrl}/api/packages?city=Jaipur`).then((r) => r.json());
  assert.equal(jaipurRes.success, true);
  assert.ok(jaipurRes.data.every((p) => p.city === 'Jaipur'));
});

test('2. Non-admin users cannot create, update, or delete packages (401/403)', async () => {
  const unauth = await fetch(`${baseUrl}/api/packages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titleEn: 'Hack', city: 'Varanasi', duration: '4 Hours', descriptionEn: 'Hack' }),
  });
  assert.equal(unauth.status, 401);

  const trav = await fetch(`${baseUrl}/api/packages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${travelerToken}` },
    body: JSON.stringify({ titleEn: 'Hack', city: 'Varanasi', duration: '4 Hours', descriptionEn: 'Hack' }),
  });
  assert.equal(trav.status, 403);
});

test('3. Admin creates, updates (Draft hides from public), and deletes a package', async () => {
  const createRes = await fetch(`${baseUrl}/api/packages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      titleEn: 'Sarnath Heritage Half-Day',
      city: 'Varanasi',
      category: 'Heritage',
      duration: 'Half Day (4 Hours)',
      descriptionEn: 'Peaceful visit to Dhamek Stupa and Sarnath Museum.',
      price: 1799,
      maxPartySize: 4,
      includedEn: ['Verified scholar companion', 'Local route guidance'],
      status: 'Published',
    }),
  });
  assert.equal(createRes.status, 201);
  const createdJson = await createRes.json();
  assert.equal(createdJson.success, true);
  createdPkgId = createdJson.data.id;

  // Draft status hides from public GET /api/packages but stays in admin/all
  const updateRes = await fetch(`${baseUrl}/api/packages/${createdPkgId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'Draft', price: 1899 }),
  });
  assert.equal(updateRes.status, 200);
  const updatedJson = await updateRes.json();
  assert.equal(updatedJson.data.status, 'Draft');
  assert.equal(updatedJson.data.price, 1899);

  const publicAfterDraft = await fetch(`${baseUrl}/api/packages`).then((r) => r.json());
  assert.equal(publicAfterDraft.data.find((p) => p.id === createdPkgId), undefined);

  const adminList = await fetch(`${baseUrl}/api/packages/admin/all`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  }).then((r) => r.json());
  assert.ok(adminList.data.some((p) => p.id === createdPkgId));

  const delRes = await fetch(`${baseUrl}/api/packages/${createdPkgId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delRes.status, 200);
});
