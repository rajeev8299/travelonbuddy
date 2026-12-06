import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { db } from '../db.js';
import { requireAuth, requireAdmin, requireApprovedBuddy } from '../auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Private directory for identity verification documents — NEVER served statically!
const privateDocsDir = path.resolve(__dirname, '../../private/buddy-docs');
if (!fs.existsSync(privateDocsDir)) {
  fs.mkdirSync(privateDocsDir, { recursive: true });
}

export const buddyApplicationsRouter = Router();

function createNotification(userId, userEmail, title, message, type = 'system') {
  const id = `notif_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  db.prepare(`
    INSERT INTO notifications (id, user_id, user_email, title, message, type)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, userId || null, userEmail || null, title, message, type);
}

/**
 * Authenticated User: Submit an independent Buddy Application
 * POST /api/buddy-applications
 * Strictly forces status = 'Pending' (cannot self-approve)
 */
buddyApplicationsRouter.post('/', requireAuth, (req, res) => {
  const {
    fullName,
    email,
    phone,
    profilePhotoUrl,
    city,
    address,
    dateOfBirth,
    gender,
    languages,
    intro,
    experienceYears,
    experienceSummary,
    placesToGuide,
    availability,
    expectedHourlyRate,
    docType,
    docDataUrl,
  } = req.body || {};

  if (!fullName || !email || !phone || !city || !address || !dateOfBirth || !gender || !intro || !docType) {
    return res.status(400).json({ success: false, error: 'All required Buddy registration fields must be provided' });
  }
  if (city !== 'Varanasi' && city !== 'Jaipur') {
    return res.status(400).json({ success: false, error: 'Only Varanasi and Jaipur are supported cities' });
  }

  const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);
  const cleanName = String(fullName).trim().slice(0, 100);
  const cleanPhone = String(phone).trim().slice(0, 30);

  try {
    // Prevent duplicate applications by email or user_id
    const existing = db
      .prepare('SELECT id, status FROM buddy_applications WHERE LOWER(email) = LOWER(?) OR user_id = ?')
      .get(cleanEmail, req.user.id);

    if (existing) {
      return res.status(409).json({
        success: false,
        error: `An application already exists for this account (Current status: ${existing.status}).`,
      });
    }

    // Store identity verification document privately (never in public folder)
    let savedDocPath = 'submitted_metadata_only';
    if (docDataUrl && typeof docDataUrl === 'string') {
      const match = docDataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return res.status(400).json({ success: false, error: 'Identity document must be JPG, PNG, WEBP, or PDF' });
      }
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > 5 * 1024 * 1024) {
        return res.status(400).json({ success: false, error: 'Identity document exceeds 5 MB limit' });
      }
      const ext = match[1].includes('pdf') ? 'pdf' : match[1].split('/')[1];
      const docFilename = `doc_${req.user.id}_${Date.now()}.${ext}`;
      fs.writeFileSync(path.join(privateDocsDir, docFilename), buf);
      savedDocPath = docFilename;
    }

    const appId = `app_${crypto.randomUUID()}`;
    const langList = Array.isArray(languages) ? languages : String(languages || 'English, Hindi').split(',').map((s) => s.trim()).filter(Boolean);
    const placesList = Array.isArray(placesToGuide) ? placesToGuide : String(placesToGuide || '').split(',').map((s) => s.trim()).filter(Boolean);

    db.prepare(`
      INSERT INTO buddy_applications (
        id, user_id, applicant_name, email, phone, profile_photo_url, city, address, date_of_birth,
        gender, languages, intro, experience_years, experience_summary, places_to_guide, availability,
        expected_hourly_rate, doc_type, doc_number_masked, doc_file_path, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
    `).run(
      appId,
      req.user.id,
      cleanName,
      cleanEmail,
      cleanPhone,
      profilePhotoUrl ? String(profilePhotoUrl).slice(0, 500) : '',
      city,
      String(address).trim().slice(0, 300),
      String(dateOfBirth).trim().slice(0, 20),
      ['Male', 'Female', 'Other'].includes(gender) ? gender : 'Male',
      JSON.stringify(langList),
      String(intro).trim().slice(0, 1500),
      Math.max(0, Math.min(60, Number(experienceYears) || 1)),
      String(experienceSummary || intro).trim().slice(0, 1000),
      JSON.stringify(placesList),
      String(availability || 'Flexible').trim().slice(0, 120),
      Math.max(100, Math.min(20000, Number(expectedHourlyRate) || 500)),
      String(docType).trim().slice(0, 80),
      'PRIVATE-ENCRYPTED-DOC',
      savedDocPath
    );

    db.prepare(`
      INSERT INTO buddy_approval_history (id, application_id, previous_status, new_status, reason, actor_id)
      VALUES (?, ?, NULL, 'Pending', 'Application submitted by user', ?)
    `).run(`hist_${crypto.randomUUID()}`, appId, req.user.id);

    createNotification(
      req.user.id,
      cleanEmail,
      'Buddy Application Submitted',
      'Your Travel Buddy application has been received and is currently Pending Approval by our operations team.',
      'buddy_application'
    );

    const created = db.prepare('SELECT id, user_id, applicant_name, email, phone, city, status, created_at FROM buddy_applications WHERE id = ?').get(appId);
    return res.status(201).json({ success: true, application: created });
  } catch (err) {
    console.error('[BUDDY APPS] Submission error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to submit Buddy application' });
  }
});

/**
 * Authenticated User: View own application status & notifications
 * GET /api/buddy-applications/me
 */
buddyApplicationsRouter.get('/me', requireAuth, (req, res) => {
  try {
    const application = db
      .prepare(`
        SELECT id, user_id, applicant_name, email, phone, profile_photo_url, city, address, date_of_birth,
               gender, languages, intro, experience_years, experience_summary, places_to_guide, availability,
               expected_hourly_rate, doc_type, status, rejection_reason, reviewed_at, created_at
        FROM buddy_applications
        WHERE user_id = ? OR LOWER(email) = LOWER(?)
      `)
      .get(req.user.id, req.user.email);

    const notifications = db
      .prepare('SELECT * FROM notifications WHERE user_id = ? OR LOWER(user_email) = LOWER(?) ORDER BY created_at DESC LIMIT 20')
      .all(req.user.id, req.user.email);

    return res.json({ success: true, application: application || null, notifications });
  } catch (err) {
    console.error('[BUDDY APPS] Fetch own error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to fetch application status' });
  }
});

/**
 * Approved Buddy Only: Verify Buddy Dashboard Access
 * GET /api/buddy-applications/buddy-portal-check
 */
buddyApplicationsRouter.get('/buddy-portal-check', requireAuth, requireApprovedBuddy, (req, res) => {
  return res.json({ success: true, authorized: true, userId: req.user.id });
});

/**
 * Admin Only: List all applications & approval history
 * GET /api/buddy-applications/admin/all
 */
buddyApplicationsRouter.get('/admin/all', requireAuth, requireAdmin, (req, res) => {
  try {
    const applications = db
      .prepare('SELECT * FROM buddy_applications ORDER BY created_at DESC')
      .all();
    const history = db
      .prepare('SELECT * FROM buddy_approval_history ORDER BY created_at DESC LIMIT 100')
      .all();
    return res.json({ success: true, applications, history });
  } catch (err) {
    console.error('[BUDDY APPS] Admin list error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load Buddy applications' });
  }
});

/**
 * Admin Only: Securely view uploaded identity verification document
 * GET /api/buddy-applications/admin/:id/document
 */
buddyApplicationsRouter.get('/admin/:id/document', requireAuth, requireAdmin, (req, res) => {
  const appId = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const record = db.prepare('SELECT doc_file_path, doc_type FROM buddy_applications WHERE id = ?').get(appId);
  if (!record || !record.doc_file_path || record.doc_file_path === 'submitted_metadata_only') {
    return res.status(404).json({ success: false, error: 'No uploaded identity document file found' });
  }
  const safePath = path.join(privateDocsDir, path.basename(record.doc_file_path));
  if (!fs.existsSync(safePath)) {
    return res.status(404).json({ success: false, error: 'Identity document file missing on disk' });
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.sendFile(safePath);
});

/**
 * Admin Only: Review & transition Buddy Application status (Under Review / Approved / Rejected / Suspended)
 * POST /api/buddy-applications/admin/:id/review
 */
buddyApplicationsRouter.post('/admin/:id/review', requireAuth, requireAdmin, (req, res) => {
  const appId = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const { status, rejectionReason } = req.body || {};

  if (!['Under Review', 'Approved', 'Rejected', 'Suspended'].includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid status transition' });
  }
  if (status === 'Rejected' && (!rejectionReason || String(rejectionReason).trim().length < 3)) {
    return res.status(400).json({ success: false, error: 'An internal rejection reason is required when rejecting' });
  }

  try {
    const appRow = db.prepare('SELECT * FROM buddy_applications WHERE id = ?').get(appId);
    if (!appRow) {
      return res.status(404).json({ success: false, error: 'Buddy application not found' });
    }

    const prevStatus = appRow.status;
    const cleanReason = rejectionReason ? String(rejectionReason).trim().slice(0, 500) : null;
    const actor = req.user.email || req.user.id;

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`
        UPDATE buddy_applications
        SET status = ?, rejection_reason = ?, reviewed_by = ?, reviewed_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ?
      `).run(status, cleanReason, actor, appId);

      let buddyId = null;

      if (status === 'Approved') {
        const existingBuddy = db
          .prepare('SELECT id FROM buddies WHERE user_id = ? OR LOWER(email) = LOWER(?)')
          .get(appRow.user_id, appRow.email);

        buddyId = existingBuddy?.id || `buddy_${crypto.randomUUID()}`;

        if (existingBuddy) {
          db.prepare(`
            UPDATE buddies SET
              name = ?, phone = ?, city = ?, bio = ?, avatar = ?, gender = ?,
              languages = ?, places_covered = ?, availability = ?, hourly_rate = ?, status = 'Approved'
            WHERE id = ?
          `).run(
            appRow.applicant_name,
            appRow.phone,
            appRow.city,
            appRow.intro,
            appRow.profile_photo_url || '',
            appRow.gender,
            appRow.languages,
            appRow.places_to_guide,
            appRow.availability,
            appRow.expected_hourly_rate,
            buddyId
          );
        } else {
          db.prepare(`
            INSERT INTO buddies (
              id, user_id, name, email, phone, title, city, bio, avatar, gender,
              languages, places_covered, availability, hourly_rate, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Approved')
          `).run(
            buddyId,
            appRow.user_id,
            appRow.applicant_name,
            appRow.email,
            appRow.phone,
            `${appRow.city} Local Companion`,
            appRow.city,
            appRow.intro,
            appRow.profile_photo_url || '',
            appRow.gender,
            appRow.languages,
            appRow.places_to_guide,
            appRow.availability,
            appRow.expected_hourly_rate
          );
        }

        // Promote user role to 'buddy' (never overwrite an 'admin' role)
        if (appRow.user_id) {
          db.prepare("UPDATE users SET role = 'buddy' WHERE id = ? AND role != 'admin'").run(appRow.user_id);
        }

        createNotification(
          appRow.user_id,
          appRow.email,
          'Buddy Application Approved!',
          `Congratulations ${appRow.applicant_name}! Your TravelOnBuddy application for ${appRow.city} has been approved. You can now access the Buddy Dashboard.`,
          'buddy_approval'
        );
      } else if (status === 'Rejected') {
        // Ensure any existing buddy profile is hidden
        db.prepare("UPDATE buddies SET status = 'Rejected' WHERE user_id = ? OR LOWER(email) = LOWER(?)").run(
          appRow.user_id,
          appRow.email
        );
        createNotification(
          appRow.user_id,
          appRow.email,
          'Buddy Application Update',
          'Thank you for applying to TravelOnBuddy. At this time your application could not be approved.',
          'buddy_rejection'
        );
      } else if (status === 'Suspended') {
        db.prepare("UPDATE buddies SET status = 'Suspended' WHERE user_id = ? OR LOWER(email) = LOWER(?)").run(
          appRow.user_id,
          appRow.email
        );
        createNotification(
          appRow.user_id,
          appRow.email,
          'Buddy Account Suspended',
          'Your Travel Buddy profile has been temporarily suspended by operations.',
          'buddy_suspension'
        );
      } else if (status === 'Under Review') {
        createNotification(
          appRow.user_id,
          appRow.email,
          'Application Under Review',
          'Our operations team is currently reviewing your Travel Buddy application and identity documents.',
          'buddy_review'
        );
      }

      db.prepare(`
        INSERT INTO buddy_approval_history (id, application_id, buddy_id, previous_status, new_status, reason, actor_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(`hist_${crypto.randomUUID()}`, appId, buddyId, prevStatus, status, cleanReason, actor);

      db.exec('COMMIT');
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }

    const updated = db.prepare('SELECT * FROM buddy_applications WHERE id = ?').get(appId);
    return res.json({ success: true, application: updated });
  } catch (err) {
    console.error('[BUDDY APPS] Review error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to process application review' });
  }
});
