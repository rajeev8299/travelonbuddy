import { Router } from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

export const bookingsRouter = Router();

const ALLOWED_STATUSES = [
  'Request Submitted',
  'Under Review',
  'Buddy Proposed',
  'Buddy Accepted',
  'Buddy Declined',
  'Booking Confirmed',
  'Trip Completed',
  'Cancelled',
];

function parseJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapBookingRow(row) {
  return {
    id: row.id,
    bookingRef: row.booking_ref,
    userId: row.user_id,
    destination: row.destination,
    startDate: row.start_date,
    endDate: row.end_date || row.start_date,
    startTime: row.start_time || '08:00 AM',
    isMultiDay: Boolean(row.is_multi_day),
    category: row.category,
    durationText: row.duration_text,
    travelerCount: Number(row.traveler_count) || 1,
    travelerName: row.traveler_name,
    travelerEmail: row.traveler_email,
    travelerPhone: row.traveler_phone,
    pickupLocation: row.pickup_location,
    preferredLanguage: row.preferred_language,
    interests: parseJsonArray(row.interests),
    selectedPlaces: parseJsonArray(row.selected_places),
    specialRequests: row.special_requests || '',
    packageId: row.package_id || undefined,
    packageTitle: row.package_title || undefined,
    assignedBuddyId: row.assigned_buddy_id || undefined,
    assignedBuddyName: row.assigned_buddy_name || undefined,
    priceBreakdown: {
      baseRate: Number(row.base_rate) || 0,
      serviceFee: Number(row.service_fee) || 0,
      totalAmount: Number(row.total_amount) || 0,
    },
    status: row.status,
    paymentStatus: row.payment_status,
    timeline: parseJsonArray(row.timeline),
    cancellationReason: row.cancellation_reason || undefined,
    createdAt: row.created_at,
  };
}

function extractOptionalUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.decode(authHeader.slice(7));
    if (decoded?.id) {
      return db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(decoded.id) || null;
    }
  } catch {
    // ignore optional decode
  }
  return null;
}

/**
 * Create a new booking request (forces 'Request Submitted' & 'Pending' payment)
 * POST /api/bookings
 */
bookingsRouter.post('/', (req, res) => {
  const {
    destination,
    startDate,
    endDate,
    startTime,
    isMultiDay,
    category,
    durationText,
    travelerCount,
    travelerName,
    travelerEmail,
    travelerPhone,
    pickupLocation,
    preferredLanguage,
    interests,
    selectedPlaces,
    specialRequests,
    packageId,
    packageTitle,
    assignedBuddyId,
    assignedBuddyName,
    priceBreakdown,
  } = req.body || {};

  if (!destination || !startDate || !travelerName || !travelerEmail) {
    return res.status(400).json({
      success: false,
      error: 'destination, startDate, travelerName, and travelerEmail are required',
    });
  }

  const cleanEmail = String(travelerEmail).trim().toLowerCase().slice(0, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ success: false, error: 'Valid traveler email is required' });
  }

  const optionalUser = extractOptionalUser(req);
  const bookingId = `req-${crypto.randomUUID().slice(0, 8)}`;
  const bookingRef = `TOB-KSH-${Math.floor(1000 + Math.random() * 9000)}`;
  const baseRate = Math.max(0, Math.round(Number(priceBreakdown?.baseRate) || 0));
  const serviceFee = Math.max(0, Math.round(Number(priceBreakdown?.serviceFee) || 0));
  const totalAmount = Math.max(0, Math.round(Number(priceBreakdown?.totalAmount) || baseRate + serviceFee));

  // Verify assignedBuddyId exists if supplied
  let validBuddyId = null;
  let validBuddyName = String(assignedBuddyName || '').trim().slice(0, 120);
  if (assignedBuddyId) {
    const buddyRow = db
      .prepare("SELECT id, name FROM buddies WHERE id = ? AND status = 'Approved'")
      .get(String(assignedBuddyId));
    if (buddyRow) {
      validBuddyId = buddyRow.id;
      validBuddyName = buddyRow.name;
    }
  }

  const initialTimeline = [
    {
      title: 'Request Submitted',
      description: 'Your Travel Buddy request was placed and is under verification.',
      time: new Date().toISOString(),
      status: 'completed',
    },
  ];

  try {
    db.prepare(`
      INSERT INTO bookings (
        id, booking_ref, user_id, destination, start_date, end_date, start_time, is_multi_day,
        category, duration_text, traveler_count, traveler_name, traveler_email, traveler_phone,
        pickup_location, preferred_language, interests, selected_places, special_requests,
        package_id, package_title, assigned_buddy_id, assigned_buddy_name,
        base_rate, service_fee, total_amount, status, payment_status, timeline
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Request Submitted', 'Pending', ?)
    `).run(
      bookingId,
      bookingRef,
      optionalUser?.id || null,
      String(destination).trim().slice(0, 120),
      String(startDate).trim().slice(0, 30),
      String(endDate || startDate).trim().slice(0, 30),
      String(startTime || '08:00 AM').trim().slice(0, 30),
      isMultiDay ? 1 : 0,
      ['HOURLY', 'HALF_DAY', 'FULL_DAY'].includes(category) ? category : 'HALF_DAY',
      String(durationText || '').trim().slice(0, 80),
      Math.max(1, Math.min(30, Math.round(Number(travelerCount) || 1))),
      String(travelerName).trim().slice(0, 120),
      cleanEmail,
      String(travelerPhone || '').trim().slice(0, 30),
      String(pickupLocation || '').trim().slice(0, 250),
      String(preferredLanguage || 'English').trim().slice(0, 50),
      JSON.stringify(Array.isArray(interests) ? interests : []),
      JSON.stringify(Array.isArray(selectedPlaces) ? selectedPlaces : []),
      String(specialRequests || '').trim().slice(0, 1000),
      packageId ? String(packageId).trim().slice(0, 80) : null,
      String(packageTitle || '').trim().slice(0, 140),
      validBuddyId,
      validBuddyName,
      baseRate,
      serviceFee,
      totalAmount,
      JSON.stringify(initialTimeline)
    );

    const created = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    return res.status(201).json({ success: true, data: mapBookingRow(created) });
  } catch (err) {
    console.error('[BOOKINGS] Create error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to create booking' });
  }
});

/**
 * Authenticated User / Buddy: Get own bookings or buddy assignments
 * GET /api/bookings/me
 */
bookingsRouter.get('/me', requireAuth, (req, res) => {
  try {
    if (req.user.role === 'buddy') {
      const buddy = db
        .prepare('SELECT id FROM buddies WHERE user_id = ? OR LOWER(email) = LOWER(?)')
        .get(req.user.id, req.user.email);

      const rows = buddy
        ? db
            .prepare(
              'SELECT * FROM bookings WHERE assigned_buddy_id = ? OR user_id = ? OR LOWER(traveler_email) = LOWER(?) ORDER BY created_at DESC'
            )
            .all(buddy.id, req.user.id, req.user.email)
        : db
            .prepare('SELECT * FROM bookings WHERE user_id = ? OR LOWER(traveler_email) = LOWER(?) ORDER BY created_at DESC')
            .all(req.user.id, req.user.email);

      return res.json({ success: true, data: rows.map(mapBookingRow) });
    }

    const rows = db
      .prepare('SELECT * FROM bookings WHERE user_id = ? OR LOWER(traveler_email) = LOWER(?) ORDER BY created_at DESC')
      .all(req.user.id, req.user.email);

    return res.json({ success: true, data: rows.map(mapBookingRow) });
  } catch (err) {
    console.error('[BOOKINGS] Fetch own error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load bookings' });
  }
});

/**
 * Admin: List all bookings
 * GET /api/bookings/admin/all
 */
bookingsRouter.get('/admin/all', requireAuth, requireAdmin, (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all();
    return res.json({ success: true, data: rows.map(mapBookingRow) });
  } catch (err) {
    console.error('[BOOKINGS] Admin list error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load bookings' });
  }
});

/**
 * Role-enforced booking status transition
 * PATCH /api/bookings/:id/status
 */
bookingsRouter.patch('/:id/status', requireAuth, (req, res) => {
  const bookingId = String(req.params.id || '').trim();
  const { status, assignedBuddyId, assignedBuddyName, cancellationReason } = req.body || {};

  if (!bookingId || !/^[a-zA-Z0-9_-]+$/.test(bookingId)) {
    return res.status(400).json({ success: false, error: 'Invalid booking ID' });
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid booking status' });
  }

  try {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found' });
    }

    const dbUser = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(req.user.id);
    if (!dbUser) {
      return res.status(401).json({ success: false, error: 'Invalid session' });
    }

    const isOwner =
      booking.user_id === dbUser.id ||
      booking.traveler_email.toLowerCase() === dbUser.email.toLowerCase();

    if (dbUser.role === 'admin') {
      // Admin allowed any valid status + buddy assignment
    } else if (dbUser.role === 'buddy') {
      const buddy = db
        .prepare("SELECT id FROM buddies WHERE (user_id = ? OR LOWER(email) = LOWER(?)) AND status = 'Approved'")
        .get(dbUser.id, dbUser.email);
      const isAssignedBuddy = Boolean(buddy && booking.assigned_buddy_id === buddy.id);
      if (isAssignedBuddy && ['Buddy Accepted', 'Buddy Declined'].includes(status)) {
        // Allowed for assigned approved buddy
      } else if (isOwner && status === 'Cancelled') {
        // Allowed if buddy is cancelling their own traveler booking
      } else {
        return res.status(403).json({ success: false, error: 'Not authorized to transition this booking' });
      }
    } else if (isOwner && status === 'Cancelled') {
      // Traveler can cancel their own booking
    } else {
      return res.status(403).json({ success: false, error: 'Not authorized to modify this booking' });
    }

    const timeline = parseJsonArray(booking.timeline);
    timeline.push({
      title: status,
      description: assignedBuddyName ? `Assigned to ${assignedBuddyName}` : `Status updated to ${status}`,
      time: new Date().toISOString(),
      status: 'completed',
    });

    const nextBuddyId =
      dbUser.role === 'admin' && assignedBuddyId !== undefined
        ? assignedBuddyId || null
        : booking.assigned_buddy_id;
    const nextBuddyName =
      dbUser.role === 'admin' && assignedBuddyName !== undefined
        ? String(assignedBuddyName || '').slice(0, 120)
        : booking.assigned_buddy_name;

    db.prepare(`
      UPDATE bookings
      SET status = ?, assigned_buddy_id = ?, assigned_buddy_name = ?,
          cancellation_reason = ?, timeline = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      status,
      nextBuddyId,
      nextBuddyName,
      cancellationReason ? String(cancellationReason).trim().slice(0, 500) : booking.cancellation_reason,
      JSON.stringify(timeline),
      bookingId
    );

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    return res.json({ success: true, data: mapBookingRow(updated) });
  } catch (err) {
    console.error('[BOOKINGS] Status update error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update booking' });
  }
});
