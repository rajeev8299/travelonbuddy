import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

export const packagesRouter = Router();

const ALLOWED_CITIES = ['Varanasi', 'Jaipur'];
const ALLOWED_CATEGORIES = ['Spiritual', 'Heritage', 'Food', 'Full Day', 'Custom'];
const ALLOWED_STATUSES = ['Published', 'Draft'];

function parseJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapPackageRow(row) {
  return {
    id: row.id,
    titleEn: row.title_en,
    titleHi: row.title_hi || '',
    city: row.city,
    category: row.category,
    duration: row.duration,
    descriptionEn: row.description_en,
    descriptionHi: row.description_hi || '',
    price: Number(row.price) || 0,
    maxPartySize: Number(row.max_party_size) || 5,
    includedEn: parseJsonArray(row.included_en),
    includedHi: parseJsonArray(row.included_hi),
    coverImage: row.cover_image || '',
    status: row.status,
  };
}

/**
 * Public: Get Published travel packages (optional ?city=Varanasi|Jaipur)
 * GET /api/packages
 */
packagesRouter.get('/', (req, res) => {
  const { city } = req.query;
  try {
    if (city && ALLOWED_CITIES.includes(String(city))) {
      const rows = db
        .prepare("SELECT * FROM packages WHERE status = 'Published' AND city = ? ORDER BY created_at DESC")
        .all(String(city));
      return res.json({ success: true, data: rows.map(mapPackageRow) });
    }
    const rows = db
      .prepare("SELECT * FROM packages WHERE status = 'Published' ORDER BY created_at DESC")
      .all();
    return res.json({ success: true, data: rows.map(mapPackageRow) });
  } catch (err) {
    console.error('[PACKAGES] Query error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load packages' });
  }
});

/**
 * Admin: List all packages (Published + Draft)
 * GET /api/packages/admin/all
 */
packagesRouter.get('/admin/all', requireAuth, requireAdmin, (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM packages ORDER BY created_at DESC').all();
    return res.json({ success: true, data: rows.map(mapPackageRow) });
  } catch (err) {
    console.error('[PACKAGES] Admin list error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load packages' });
  }
});

/**
 * Admin: Create a new package
 * POST /api/packages
 */
packagesRouter.post('/', requireAuth, requireAdmin, (req, res) => {
  const {
    titleEn,
    titleHi,
    city,
    category,
    duration,
    descriptionEn,
    descriptionHi,
    price,
    maxPartySize,
    includedEn,
    includedHi,
    coverImage,
    status,
  } = req.body || {};

  if (!titleEn || !city || !duration || !descriptionEn) {
    return res.status(400).json({ success: false, error: 'titleEn, city, duration, and descriptionEn are required' });
  }
  if (!ALLOWED_CITIES.includes(city)) {
    return res.status(400).json({ success: false, error: 'Only Varanasi and Jaipur are supported cities' });
  }

  const safeCategory = ALLOWED_CATEGORIES.includes(category) ? category : 'Heritage';
  const safeStatus = ALLOWED_STATUSES.includes(status) ? status : 'Published';
  const safePrice = Math.max(100, Math.min(200000, Math.round(Number(price) || 1500)));
  const safePartySize = Math.max(1, Math.min(30, Math.round(Number(maxPartySize) || 5)));
  const pkgId = `pkg-${crypto.randomUUID().slice(0, 8)}`;

  try {
    db.prepare(`
      INSERT INTO packages (
        id, title_en, title_hi, city, category, duration,
        description_en, description_hi, price, max_party_size,
        included_en, included_hi, cover_image, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      pkgId,
      String(titleEn).trim().slice(0, 140),
      String(titleHi || '').trim().slice(0, 140),
      city,
      safeCategory,
      String(duration).trim().slice(0, 80),
      String(descriptionEn).trim().slice(0, 2000),
      String(descriptionHi || '').trim().slice(0, 2000),
      safePrice,
      safePartySize,
      JSON.stringify(Array.isArray(includedEn) ? includedEn.map((s) => String(s).trim()).filter(Boolean) : []),
      JSON.stringify(Array.isArray(includedHi) ? includedHi.map((s) => String(s).trim()).filter(Boolean) : []),
      String(coverImage || '').trim().slice(0, 500),
      safeStatus
    );

    const created = db.prepare('SELECT * FROM packages WHERE id = ?').get(pkgId);
    return res.status(201).json({ success: true, data: mapPackageRow(created) });
  } catch (err) {
    console.error('[PACKAGES] Create error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to create package' });
  }
});

/**
 * Admin: Update package
 * PUT /api/packages/:id
 */
packagesRouter.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const pkgId = String(req.params.id || '').trim();
  if (!pkgId || !/^[a-zA-Z0-9_-]+$/.test(pkgId)) {
    return res.status(400).json({ success: false, error: 'Invalid package ID' });
  }

  const existing = db.prepare('SELECT * FROM packages WHERE id = ?').get(pkgId);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Package not found' });
  }

  const {
    titleEn,
    titleHi,
    city,
    category,
    duration,
    descriptionEn,
    descriptionHi,
    price,
    maxPartySize,
    includedEn,
    includedHi,
    coverImage,
    status,
  } = req.body || {};

  const nextCity = city && ALLOWED_CITIES.includes(city) ? city : existing.city;
  const nextCategory = category && ALLOWED_CATEGORIES.includes(category) ? category : existing.category;
  const nextStatus = status && ALLOWED_STATUSES.includes(status) ? status : existing.status;

  try {
    db.prepare(`
      UPDATE packages SET
        title_en = ?, title_hi = ?, city = ?, category = ?, duration = ?,
        description_en = ?, description_hi = ?, price = ?, max_party_size = ?,
        included_en = ?, included_hi = ?, cover_image = ?, status = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      titleEn !== undefined ? String(titleEn).trim().slice(0, 140) : existing.title_en,
      titleHi !== undefined ? String(titleHi).trim().slice(0, 140) : existing.title_hi,
      nextCity,
      nextCategory,
      duration !== undefined ? String(duration).trim().slice(0, 80) : existing.duration,
      descriptionEn !== undefined ? String(descriptionEn).trim().slice(0, 2000) : existing.description_en,
      descriptionHi !== undefined ? String(descriptionHi).trim().slice(0, 2000) : existing.description_hi,
      price !== undefined ? Math.max(100, Math.min(200000, Math.round(Number(price) || existing.price))) : existing.price,
      maxPartySize !== undefined ? Math.max(1, Math.min(30, Math.round(Number(maxPartySize) || existing.max_party_size))) : existing.max_party_size,
      includedEn !== undefined ? JSON.stringify(Array.isArray(includedEn) ? includedEn : []) : existing.included_en,
      includedHi !== undefined ? JSON.stringify(Array.isArray(includedHi) ? includedHi : []) : existing.included_hi,
      coverImage !== undefined ? String(coverImage).trim().slice(0, 500) : existing.cover_image,
      nextStatus,
      pkgId
    );

    const updated = db.prepare('SELECT * FROM packages WHERE id = ?').get(pkgId);
    return res.json({ success: true, data: mapPackageRow(updated) });
  } catch (err) {
    console.error('[PACKAGES] Update error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update package' });
  }
});

/**
 * Admin: Delete package
 * DELETE /api/packages/:id
 */
packagesRouter.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const pkgId = String(req.params.id || '').trim();
  if (!pkgId || !/^[a-zA-Z0-9_-]+$/.test(pkgId)) {
    return res.status(400).json({ success: false, error: 'Invalid package ID' });
  }

  try {
    const result = db.prepare('DELETE FROM packages WHERE id = ?').run(pkgId);
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Package not found' });
    }
    return res.json({ success: true, message: 'Package deleted' });
  } catch (err) {
    console.error('[PACKAGES] Delete error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to delete package' });
  }
});
