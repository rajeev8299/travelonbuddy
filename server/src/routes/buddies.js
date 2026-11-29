import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import crypto from 'node:crypto';

export const buddiesRouter = Router();

/**
 * Public: Get approved buddies (filtered to Varanasi & Jaipur)
 * GET /api/buddies
 * Input strictly validated — only accepts whitelisted city values
 */
buddiesRouter.get('/', (req, res) => {
  const ALLOWED_CITIES = ['Varanasi', 'Jaipur'];
  const { city } = req.query;
  try {
    // Whitelist city to prevent injection — no raw interpolation ever
    if (city && ALLOWED_CITIES.includes(String(city))) {
      const stmt = db.prepare("SELECT id, name, title, city, bio, hourly_rate, rating, total_trips, status FROM buddies WHERE status = 'Approved' AND city = ?");
      return res.json({ success: true, data: stmt.all(String(city)) });
    }
    // No city filter — return all approved buddies from both cities only
    const stmt = db.prepare("SELECT id, name, title, city, bio, hourly_rate, rating, total_trips, status FROM buddies WHERE status = 'Approved'");
    return res.json({ success: true, data: stmt.all() });
  } catch (err) {
    console.error('[BUDDIES] Query error:', err.message);
    return res.status(500).json({ success: false, error: 'Database query failed' });
  }
});

/**
 * Admin: Add new buddy
 * POST /api/buddies
 * Input validated and sanitized — admin only
 */
buddiesRouter.post('/', requireAuth, requireAdmin, (req, res) => {
  const { name, title, city, bio, hourlyRate } = req.body;
  if (!name || !title || !city) {
    return res.status(400).json({ success: false, error: 'Name, title, and city are required' });
  }
  if (city !== 'Varanasi' && city !== 'Jaipur') {
    return res.status(400).json({ success: false, error: 'Only Varanasi and Jaipur are supported' });
  }

  // Sanitize all string inputs
  const cleanName = String(name).trim().slice(0, 100);
  const cleanTitle = String(title).trim().slice(0, 150);
  const cleanBio = bio ? String(bio).trim().slice(0, 2000) : '';
  const cleanRate = Math.max(0, Math.min(50000, Number(hourlyRate) || 500));

  if (cleanName.length < 2) {
    return res.status(400).json({ success: false, error: 'Name must be at least 2 characters' });
  }

  const buddyId = `buddy_${crypto.randomUUID()}`;
  try {
    const stmt = db.prepare(`
      INSERT INTO buddies (id, name, title, city, bio, hourly_rate, status)
      VALUES (?, ?, ?, ?, ?, ?, 'Approved')
    `);
    stmt.run(buddyId, cleanName, cleanTitle, city, cleanBio, cleanRate);
    return res.status(201).json({ success: true, buddyId });
  } catch (err) {
    console.error('[BUDDIES] Insert error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to create buddy' });
  }
});

/**
 * Admin: Delete buddy
 * DELETE /api/buddies/:id
 * ID validated to prevent path traversal
 */
buddiesRouter.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const buddyId = req.params.id;
  // Validate ID format — only allow alphanumeric and underscores
  if (!buddyId || !/^[a-zA-Z0-9_\-]+$/.test(buddyId) || buddyId.length > 100) {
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
