import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tob-img-test-'));
process.env.TRAVEL_DB_PATH = path.join(tmpDir, 'test-images.db');
process.env.JWT_SECRET = 'test_jwt_secret_for_image_management_suite_2026';
process.env.NODE_ENV = 'test';
process.env.ADMIN_INITIAL_PASSWORD = 'AdminPassword123!';

const { app } = await import('../src/app.js');
const { db } = await import('../src/db.js');
const { uploadsDir } = await import('../src/routes/images.js');

let server;
let baseUrl;
let adminToken;
let travelerToken;
const createdUploadFiles = [];

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  // Seed traveler
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync('TravelerPass123!', salt, 64).toString('hex');
  db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status)
    VALUES ('usr-img-test', 'Img Traveler', 'img.traveler@example.com', ?, 'traveler', 'active')
  `).run(`scrypt:${salt}:${hash}`);

  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@travelonbuddy.com', password: 'AdminPassword123!' }),
  }).then((r) => r.json());
  adminToken = adminLogin.token;

  const travLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'img.traveler@example.com', password: 'TravelerPass123!' }),
  }).then((r) => r.json());
  travelerToken = travLogin.token;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  for (const f of createdUploadFiles) {
    try {
      const p = path.join(uploadsDir, path.basename(f));
      if (fs.existsSync(p)) fs.unlinkSync(p);
    } catch {
      // ignore
    }
  }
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

// 1x1 transparent PNG base64
const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('1. Unauthorized admin access to image APIs is blocked (401 & 403)', async () => {
  const noAuth = await fetch(`${baseUrl}/api/images/admin/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageId: 'hero.background', dataUrl: VALID_PNG_DATA_URL }),
  });
  assert.equal(noAuth.status, 401);

  const nonAdmin = await fetch(`${baseUrl}/api/images/admin/hero.background`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${travelerToken}` },
    body: JSON.stringify({ url: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc' }),
  });
  assert.equal(nonAdmin.status, 403);
});

test('2. Reject invalid URLs (non-HTTPS) and unsupported file formats (SVG/PDF)', async () => {
  const badUrl = await fetch(`${baseUrl}/api/images/admin/about.feature`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ url: 'http://insecure.example.com/pic.jpg' }),
  });
  assert.equal(badUrl.status, 400);

  const badMime = await fetch(`${baseUrl}/api/images/admin/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      imageId: 'about.feature',
      dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    }),
  });
  assert.equal(badMime.status, 400);
});

test('3. Upload new image, serve statically, and persist in DB + audit log', async () => {
  const uploadRes = await fetch(`${baseUrl}/api/images/admin/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      imageId: 'hero.background',
      name: 'Hero Background',
      section: 'Hero Section',
      dataUrl: VALID_PNG_DATA_URL,
      altText: 'Custom Varanasi Hero',
      isHero: true,
    }),
  });
  assert.equal(uploadRes.status, 201);
  const json = await uploadRes.json();
  assert.equal(json.success, true);
  assert.ok(json.image.url.startsWith('/uploads/images/'));
  createdUploadFiles.push(json.image.url);

  // Verify static serving of uploaded file
  const staticFetch = await fetch(`${baseUrl}${json.image.url}`);
  assert.equal(staticFetch.status, 200);
});

test('4. Replace hero background via HTTPS URL, verify previous image preserved & rollback works', async () => {
  const newUrl = 'https://images.unsplash.com/photo-1598977123418-454555ac1714?auto=format&fit=crop&w=2000&q=85';
  const putRes = await fetch(`${baseUrl}/api/images/admin/hero.background`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      url: newUrl,
      objectPosition: 'center center',
      brightness: 0.9,
      overlayOpacity: 0.5,
      isHero: true,
    }),
  });
  assert.equal(putRes.status, 200);
  const putJson = await putRes.json();
  assert.equal(putJson.image.url, newUrl);
  assert.ok(putJson.image.previous_url.startsWith('/uploads/images/'));

  // Verify old uploaded file still exists on disk
  const oldPath = path.join(uploadsDir, path.basename(putJson.image.previous_url));
  assert.equal(fs.existsSync(oldPath), true);

  // Verify public GET /api/images reflects persisted state
  const pubRes = await fetch(`${baseUrl}/api/images`).then((r) => r.json());
  const heroRow = pubRes.images.find((i) => i.id === 'hero.background');
  assert.equal(heroRow.url, newUrl);

  // Rollback to previous uploaded image
  const restoreRes = await fetch(`${baseUrl}/api/images/admin/hero.background/restore`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(restoreRes.status, 200);
  const restored = await restoreRes.json();
  assert.ok(restored.image.url.startsWith('/uploads/images/'));

  // Verify audit trail recorded UPLOAD, EXTERNAL_URL, and RESTORE
  const auditRes = await fetch(`${baseUrl}/api/images/admin/audit`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  }).then((r) => r.json());
  assert.ok(auditRes.logs.some((l) => l.action_type === 'UPLOAD'));
  assert.ok(auditRes.logs.some((l) => l.action_type === 'EXTERNAL_URL'));
  assert.ok(auditRes.logs.some((l) => l.action_type === 'RESTORE'));
});
