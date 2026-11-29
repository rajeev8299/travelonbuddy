import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import crypto from 'node:crypto';

export const analyticsRouter = Router();

/** Allowed page path characters whitelist — prevents injection via path params */
const PATH_REGEX = /^[a-zA-Z0-9/_\-?=&%.]+$/;

/** Rate-limit tracker for analytics tracking endpoint (simple in-memory per IP) */
const trackRateLimiter = new Map();
const TRACK_LIMIT = 60;         // max 60 events per window per IP
const TRACK_WINDOW_MS = 60_000; // 1 minute window

function checkTrackRateLimit(ip) {
  const now = Date.now();
  const entry = trackRateLimiter.get(ip);
  if (!entry || now - entry.windowStart > TRACK_WINDOW_MS) {
    trackRateLimiter.set(ip, { count: 1, windowStart: now });
    return true;
  }
  entry.count++;
  if (entry.count > TRACK_LIMIT) return false;
  return true;
}

/**
 * Public Endpoint: Track a page view event from client SPA
 * POST /api/analytics/track
 * Rate-limited & input-validated to prevent abuse / data poisoning
 */
analyticsRouter.post('/track', (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';

  // Rate limit check
  if (!checkTrackRateLimit(clientIp)) {
    return res.status(429).json({ success: false, error: 'Too many requests. Please slow down.' });
  }

  const { visitorId, pagePath, sessionId } = req.body;

  // Validate required fields
  if (!visitorId || !pagePath) {
    return res.status(400).json({ success: false, error: 'visitorId and pagePath are required' });
  }

  // Sanitize and validate page path to prevent injection
  const rawPath = String(pagePath).slice(0, 255);
  if (!PATH_REGEX.test(rawPath)) {
    return res.status(400).json({ success: false, error: 'Invalid page path format' });
  }

  const cleanPath = rawPath;
  const cleanVid = String(visitorId).replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 100);
  const cleanSid = sessionId ? String(sessionId).replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 100) : null;

  // Never store role from client request — always default anonymous
  const eventId = `evt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  try {
    const stmt = db.prepare(`
      INSERT INTO visitor_events (id, visitor_id, user_role, page_path, event_type, session_id)
      VALUES (?, ?, 'anonymous', ?, 'PAGE_VIEW', ?)
    `);
    stmt.run(eventId, cleanVid, cleanPath, cleanSid);
    return res.status(201).json({ success: true });
  } catch (err) {
    console.error('[ANALYTICS] Error inserting visitor event:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to record event' });
  }
});

/**
 * Admin Protected: Analytics Overview Summary
 * GET /api/analytics/admin/overview
 * Uses parameterized queries — no string interpolation
 */
analyticsRouter.get('/admin/overview', requireAuth, requireAdmin, (req, res) => {
  try {
    const todayVisitorsStmt = db.prepare(`
      SELECT COUNT(DISTINCT visitor_id) as count
      FROM visitor_events
      WHERE date(created_at) = date('now')
    `);
    const todayPageViewsStmt = db.prepare(`
      SELECT COUNT(*) as count
      FROM visitor_events
      WHERE date(created_at) = date('now')
    `);
    const thisWeekVisitorsStmt = db.prepare(`
      SELECT COUNT(DISTINCT visitor_id) as count
      FROM visitor_events
      WHERE created_at >= datetime('now', '-7 days')
    `);
    const thisMonthVisitorsStmt = db.prepare(`
      SELECT COUNT(DISTINCT visitor_id) as count
      FROM visitor_events
      WHERE created_at >= datetime('now', '-30 days')
    `);
    const totalUniqueStmt = db.prepare(`
      SELECT COUNT(DISTINCT visitor_id) as count
      FROM visitor_events
    `);

    return res.json({
      success: true,
      data: {
        todayVisitors: todayVisitorsStmt.get().count,
        todayPageViews: todayPageViewsStmt.get().count,
        thisWeekVisitors: thisWeekVisitorsStmt.get().count,
        thisMonthVisitors: thisMonthVisitorsStmt.get().count,
        totalUniqueVisitors: totalUniqueStmt.get().count,
      },
    });
  } catch (err) {
    console.error('[ANALYTICS] Error fetching overview:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to aggregate analytics' });
  }
});

/**
 * Admin Protected: Daily Hourly Breakdown
 * GET /api/analytics/admin/daily
 * Input validated with strict date format check
 */
analyticsRouter.get('/admin/daily', requireAuth, requireAdmin, (req, res) => {
  // Strict ISO date format validation — prevents injection via query param
  const rawDate = req.query.date;
  const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
  const targetDate = (rawDate && ISO_DATE_REGEX.test(String(rawDate))) 
    ? String(rawDate) 
    : new Date().toISOString().split('T')[0];

  try {
    const stmt = db.prepare(`
      SELECT strftime('%H:00', created_at) as hour,
             COUNT(DISTINCT visitor_id) as visitors,
             COUNT(*) as pageViews
      FROM visitor_events
      WHERE date(created_at) = date(?)
      GROUP BY strftime('%H', created_at)
      ORDER BY hour ASC
    `);

    const rows = stmt.all(targetDate);
    return res.json({ success: true, date: targetDate, data: rows });
  } catch (err) {
    console.error('[ANALYTICS] Daily query error:', err.message);
    return res.status(500).json({ success: false, error: 'Database query failed' });
  }
});
