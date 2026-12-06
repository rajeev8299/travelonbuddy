import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

export const buddiesRouter = Router();

/**
 * Public: Get approved buddies ONLY (filtered to Varanasi & Jaipur)
 * GET /api/buddies
 */
buddiesRouter.get('/', (req, res) => {
  const ALLOWED_CITIES = ['Varanasi', 'Jaipur'];
  const { city } = req.query;
  try {
    if (city && ALLOWED_CITIES.includes(String(city))) {
      const stmt = db.prepare(
        "SELECT id, name, title, city, bio, avatar, gender, languages, places_covered, availability, hourly_rate, rating, total_trips, status FROM buddies WHERE status = 'Approved' AND city = ?"
      );
      return res.json({ success: true, data: stmt.all(String(city)) });
    }
    const stmt = db.prepare(
      "SELECT id, name, title, city, bio, avatar, gender, languages, places_covered, availability, hourly_rate, rating, total_trips, status FROM buddies WHERE status = 'Approved'"
    );
    return res.json({ success: true, data: stmt.all() });
  } catch (err) {
    console.error('[BUDDIES] Query error:', err.message);
    return res.status(500).json({ success: false, error: 'Database query failed' });
  }
});

/**
 * Admin: List all buddies (Approved, Under Review, Suspended, Rejected)
 * GET /api/buddies/admin/all
 */
buddiesRouter.get('/admin/all', requireAuth, requireAdmin, (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM buddies ORDER BY created_at DESC').all();
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('[BUDDIES] Admin list error:', err.message);
    return res.status(500).json({ success: false, error: 'Database query failed' });
  }
});

/**
 * Admin: Manually add a new Buddy (reuses existing user account if email already exists)
 * POST /api/buddies
 */
buddiesRouter.post('/', requireAuth, requireAdmin, (req, res) => {
  const {
    name,
    email,
    phone,
    title,
    city,
    bio,
    avatar,
    gender,
    languages,
    placesCovered,
    availability,
    hourlyRate,
    status,
  } = req.body || {};

  if (!name || !title || !city) {
    return res.status(400).json({ success: false, error: 'Name, title, and city are required' });
  }
  if (city !== 'Varanasi' && city !== 'Jaipur') {
    return res.status(400).json({ success: false, error: 'Only Varanasi and Jaipur are supported' });
  }

  const cleanName = String(name).trim().slice(0, 100);
  const cleanTitle = String(title).trim().slice(0, 150);
  const cleanEmail = email ? String(email).trim().toLowerCase().slice(0, 254) : null;
  const cleanPhone = phone ? String(phone).trim().slice(0, 30) : null;
  const cleanBio = bio ? String(bio).trim().slice(0, 2000) : '';
  const cleanRate = Math.max(100, Math.min(50000, Number(hourlyRate) || 500));
  const safeStatus = ['Approved', 'Under Review', 'Suspended'].includes(status) ? status : 'Approved';

  if (cleanName.length < 2) {
    return res.status(400).json({ success: false, error: 'Name must be at least 2 characters' });
  }

  try {
    let linkedUserId = null;
    if (cleanEmail) {
      const existingUser = db.prepare('SELECT id, role FROM users WHERE LOWER(email) = LOWER(?)').get(cleanEmail);
      if (existingUser) {
        // Reuse existing user account without creating duplicates
        linkedUserId = existingUser.id;
        if (safeStatus === 'Approved' && existingUser.role !== 'admin') {
          db.prepare("UPDATE users SET role = 'buddy' WHERE id = ?").run(linkedUserId);
        }
      }
    }

    const buddyId = `buddy_${crypto.randomUUID()}`;
    const langJson = JSON.stringify(
      Array.isArray(languages) ? languages : String(languages || 'English, Hindi').split(',').map((s) => s.trim()).filter(Boolean)
    );
    const placesJson = JSON.stringify(
      Array.isArray(placesCovered) ? placesCovered : String(placesCovered || '').split(',').map((s) => s.trim()).filter(Boolean)
    );

    db.prepare(`
      INSERT INTO buddies (
        id, user_id, name, email, phone, title, city, bio, avatar, gender,
        languages, places_covered, availability, hourly_rate, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      buddyId,
      linkedUserId,
      cleanName,
      cleanEmail,
      cleanPhone,
      cleanTitle,
      city,
      cleanBio,
      avatar ? String(avatar).slice(0, 500) : '',
      ['Male', 'Female', 'Other'].includes(gender) ? gender : 'Male',
      langJson,
      placesJson,
      String(availability || 'Flexible').slice(0, 120),
      cleanRate,
      safeStatus
    );

    const created = db.prepare('SELECT * FROM buddies WHERE id = ?').get(buddyId);
    return res.status(201).json({ success: true, buddyId, data: created });
  } catch (err) {
    console.error('[BUDDIES] Insert error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to create buddy' });
  }
});

/**
 * Admin: Edit Buddy details
 * PUT /api/buddies/:id
 */
buddiesRouter.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const buddyId = req.params.id;
  if (!buddyId || !/^[a-zA-Z0-9_-]+$/.test(buddyId) || buddyId.length > 100) {
    return res.status(400).json({ success: false, error: 'Invalid buddy ID format' });
  }

  const existing = db.prepare('SELECT * FROM buddies WHERE id = ?').get(buddyId);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Buddy not found' });
  }

  const { name, title, city, bio, phone, availability, hourlyRate, languages, placesCovered } = req.body || {};
  const nextCity = city && (city === 'Varanasi' || city === 'Jaipur') ? city : existing.city;

  try {
    db.prepare(`
      UPDATE buddies SET
        name = ?, title = ?, city = ?, bio = ?, phone = ?, availability = ?, hourly_rate = ?, languages = ?, places_covered = ?
      WHERE id = ?
    `).run(
      name ? String(name).trim().slice(0, 100) : existing.name,
      title ? String(title).trim().slice(0, 150) : existing.title,
      nextCity,
      bio !== undefined ? String(bio).trim().slice(0, 2000) : existing.bio,
      phone !== undefined ? String(phone).trim().slice(0, 30) : existing.phone,
      availability !== undefined ? String(availability).trim().slice(0, 120) : existing.availability,
      hourlyRate !== undefined ? Math.max(100, Math.min(50000, Number(hourlyRate) || 500)) : existing.hourly_rate,
      languages !== undefined
        ? JSON.stringify(Array.isArray(languages) ? languages : String(languages).split(',').map((s) => s.trim()).filter(Boolean))
        : existing.languages,
      placesCovered !== undefined
        ? JSON.stringify(Array.isArray(placesCovered) ? placesCovered : String(placesCovered).split(',').map((s) => s.trim()).filter(Boolean))
        : existing.places_covered,
      buddyId
    );

    const updated = db.prepare('SELECT * FROM buddies WHERE id = ?').get(buddyId);
    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error('[BUDDIES] Update error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update buddy' });
  }
});

/**
 * Admin: Update Buddy Status (Approve / Suspend / Activate / Reject)
 * PATCH /api/buddies/:id/status
 */
buddiesRouter.patch('/:id/status', requireAuth, requireAdmin, (req, res) => {
  const buddyId = req.params.id;
  const { status } = req.body || {};

  if (!['Approved', 'Under Review', 'Suspended', 'Rejected'].includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid buddy status' });
  }

  try {
    const existing = db.prepare('SELECT * FROM buddies WHERE id = ?').get(buddyId);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Buddy not found' });
    }

    db.prepare('UPDATE buddies SET status = ? WHERE id = ?').run(status, buddyId);
    if (existing.user_id && status === 'Approved') {
      db.prepare("UPDATE users SET role = 'buddy' WHERE id = ? AND role != 'admin'").run(existing.user_id);
    }
    return res.json({ success: true, status });
  } catch (err) {
    console.error('[BUDDIES] Status update error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update buddy status' });
  }
});

/**
 * Admin: Delete buddy
 * DELETE /api/buddies/:id
 */
buddiesRouter.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const buddyId = req.params.id;
  if (!buddyId || !/^[a-zA-Z0-9_-]+$/.test(buddyId) || buddyId.length > 100) {
    return res.status(400).json({ success: false, error: 'Invalid buddy ID format' });
  }
  try {
    const result = db.prepare('DELETE FROM buddies WHERE id = ?').run(buddyId);
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Buddy not found' });
    }
    return res.json({ success: true, message: 'Buddy deleted successfully' });
  } catch (err) {
    console.error('[BUDDIES] Delete error:', err.message);
    return res.status(500).json({ success: false, error: 'Delete operation failed' });
  }
});
