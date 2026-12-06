import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

export const supportRouter = Router();

const enquiryRateMap = new Map();

/**
 * Public: Submit Contact Enquiry (rate limited)
 * POST /api/support/enquiries
 */
supportRouter.post('/enquiries', (req, res) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const rec = enquiryRateMap.get(ip);
  if (!rec || now - rec.start > 60_000) {
    enquiryRateMap.set(ip, { start: now, count: 1 });
  } else {
    rec.count += 1;
    if (rec.count > 10) {
      return res.status(429).json({ success: false, error: 'Too many enquiries submitted. Please try again later.' });
    }
  }

  const { name, email, phone, subject, message, city } = req.body || {};
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ success: false, error: 'name, email, subject, and message are required' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ success: false, error: 'Valid email address is required' });
  }

  const id = `enq-${crypto.randomUUID().slice(0, 8)}`;
  try {
    db.prepare(`
      INSERT INTO enquiries (id, name, email, phone, subject, message, city, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'New')
    `).run(
      id,
      String(name).trim().slice(0, 120),
      cleanEmail,
      String(phone || '').trim().slice(0, 30),
      String(subject).trim().slice(0, 200),
      String(message).trim().slice(0, 2000),
      city === 'Jaipur' ? 'Jaipur' : 'Varanasi'
    );

    const created = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id);
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    console.error('[SUPPORT] Enquiry create error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to submit enquiry' });
  }
});

/**
 * Admin: List all contact enquiries
 * GET /api/support/enquiries/admin
 */
supportRouter.get('/enquiries/admin', requireAuth, requireAdmin, (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC').all();
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('[SUPPORT] Enquiry list error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load enquiries' });
  }
});

/**
 * Admin: Update enquiry status
 * PATCH /api/support/enquiries/admin/:id
 */
supportRouter.patch('/enquiries/admin/:id', requireAuth, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const { status } = req.body || {};
  if (!['New', 'In Progress', 'Resolved'].includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid enquiry status' });
  }
  try {
    const result = db
      .prepare("UPDATE enquiries SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(status, id);
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Enquiry not found' });
    }
    return res.json({ success: true, status });
  } catch (err) {
    console.error('[SUPPORT] Enquiry update error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update enquiry' });
  }
});

/**
 * Authenticated User: Create support ticket
 * POST /api/support/tickets
 */
supportRouter.post('/tickets', requireAuth, (req, res) => {
  const { subject, category, message, priority } = req.body || {};
  if (!subject || !message) {
    return res.status(400).json({ success: false, error: 'subject and message are required' });
  }

  const id = `tkt-${crypto.randomUUID().slice(0, 8)}`;
  const ticketRef = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
  const safePriority = ['Low', 'Medium', 'High', 'Urgent'].includes(priority) ? priority : 'Medium';

  try {
    db.prepare(`
      INSERT INTO support_tickets (id, ticket_ref, user_id, user_name, user_role, subject, category, message, priority, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Open')
    `).run(
      id,
      ticketRef,
      req.user.id,
      String(req.user.name || req.user.email).slice(0, 120),
      req.user.role === 'buddy' ? 'buddy' : 'traveler',
      String(subject).trim().slice(0, 200),
      String(category || 'General Query').trim().slice(0, 80),
      String(message).trim().slice(0, 2000),
      safePriority
    );

    const created = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id);
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    console.error('[SUPPORT] Ticket create error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to create support ticket' });
  }
});

/**
 * Authenticated User: List own support tickets
 * GET /api/support/tickets/me
 */
supportRouter.get('/tickets/me', requireAuth, (req, res) => {
  try {
    const rows = db
      .prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC')
      .all(req.user.id);
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('[SUPPORT] Ticket list error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load tickets' });
  }
});

/**
 * Admin: List all support tickets
 * GET /api/support/tickets/admin
 */
supportRouter.get('/tickets/admin', requireAuth, requireAdmin, (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM support_tickets ORDER BY created_at DESC').all();
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('[SUPPORT] Admin ticket list error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load tickets' });
  }
});

/**
 * Admin: Update support ticket status
 * PATCH /api/support/tickets/admin/:id
 */
supportRouter.patch('/tickets/admin/:id', requireAuth, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const { status } = req.body || {};
  if (!['Open', 'In Progress', 'Resolved', 'Closed'].includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid ticket status' });
  }
  try {
    const result = db
      .prepare("UPDATE support_tickets SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(status, id);
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Support ticket not found' });
    }
    return res.json({ success: true, status });
  } catch (err) {
    console.error('[SUPPORT] Ticket update error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update ticket' });
  }
});
