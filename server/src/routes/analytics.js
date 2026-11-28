import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

export const analyticsRouter = Router();

/**
 * Public Endpoint: Track a page view event from client SPA
 * POST /api/analytics/track
 */
analyticsRouter.post('/track', (req, res) => {
  const { visitorId, pagePath, userRole, sessionId } = req.body;

  if (!visitorId || !pagePath) {
    return res.status(400).json({ success: false, error: 'visitorId and pagePath are required' });
  }

  const cleanPath = String(pagePath).slice(0, 255);
  const cleanVid = String(visitorId).slice(0, 100);
  const cleanSid = sessionId ? String(sessionId).slice(0, 100) : null;
  const cleanRole = userRole ? String(userRole).slice(0, 50) : 'anonymous';
  const eventId = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  try {
    const stmt = db.prepare(`
      INSERT INTO visitor_events (id, visitor_id, user_role, page_path, event_type, session_id)
      VALUES (?, ?, ?, ?, 'PAGE_VIEW', ?)
    `);
    stmt.run(eventId, cleanVid, cleanRole, cleanPath, cleanSid);
    return res.status(201).json({ success: true, eventId });
  } catch (err) {
    console.error('Error inserting visitor event:', err);
    return res.status(500).json({ success: false, error: 'Failed to record event' });
  }
});

/**
 * Admin Protected: Analytics Overview Summary
 * GET /api/admin/analytics/overview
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
    const registeredUsersStmt = db.prepare(`
      SELECT COUNT(DISTINCT user_id) as count
      FROM visitor_events
      WHERE user_id IS NOT NULL
    `);

    return res.json({
      success: true,
      data: {
        todayVisitors: todayVisitorsStmt.get().count,
        todayPageViews: todayPageViewsStmt.get().count,
        thisWeekVisitors: thisWeekVisitorsStmt.get().count,
        thisMonthVisitors: thisMonthVisitorsStmt.get().count,
        totalUniqueVisitors: totalUniqueStmt.get().count,
        registeredUsersVisited: registeredUsersStmt.get().count,
      },
    });
  } catch (err) {
    console.error('Error fetching analytics overview:', err);
    return res.status(500).json({ success: false, error: 'Failed to aggregate analytics' });
  }
});

/**
 * Admin Protected: Daily Hourly Breakdown
 * GET /api/admin/analytics/daily
 */
analyticsRouter.get('/admin/daily', requireAuth, requireAdmin, (req, res) => {
  const targetDate = req.query.date || new Date().toISOString().split('T')[0];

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
    return res.status(500).json({ success: false, error: 'Database query failed' });
  }
});
