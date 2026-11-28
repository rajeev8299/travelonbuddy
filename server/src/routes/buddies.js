import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

export const buddiesRouter = Router();

/**
 * Public: Get approved buddies (filtered to Varanasi & Jaipur)
 * GET /api/buddies
 */
buddiesRouter.get('/', (req, res) => {
  const { city } = req.query;
  try {
    let stmt;
    if (city && (city === 'Varanasi' || city === 'Jaipur')) {
      stmt = db.prepare("SELECT * FROM buddies WHERE status = 'Approved' AND city = ?");
      return res.json({ success: true, data: stmt.all(city) });
    }
    stmt = db.prepare("SELECT * FROM buddies WHERE status = 'Approved'");
    return res.json({ success: true, data: stmt.all() });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Database query failed' });
  }
});

/**
 * Admin: Add new buddy
 * POST /api/buddies
 */
buddiesRouter.post('/', requireAuth, requireAdmin, (req, res) => {
  const { name, title, city, bio, hourlyRate } = req.body;
  if (!name || !title || !city) {
    return res.status(400).json({ success: false, error: 'Name, title, and city are required' });
  }
  if (city !== 'Varanasi' && city !== 'Jaipur') {
    return res.status(400).json({ success: false, error: 'Only Varanasi and Jaipur are supported' });
  }

  const buddyId = `buddy_${Date.now()}`;
  try {
    const stmt = db.prepare(`
      INSERT INTO buddies (id, name, title, city, bio, hourly_rate, status)
      VALUES (?, ?, ?, ?, ?, ?, 'Approved')
    `);
    stmt.run(buddyId, name, title, city, bio || '', Number(hourlyRate) || 500);
    return res.status(201).json({ success: true, buddyId });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to create buddy' });
  }
});

/**
 * Admin: Delete buddy
 * DELETE /api/buddies/:id
 */
buddiesRouter.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const stmt = db.prepare('DELETE FROM buddies WHERE id = ?');
    stmt.run(req.params.id);
    return res.json({ success: true, message: 'Buddy deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Delete operation failed' });
  }
});
