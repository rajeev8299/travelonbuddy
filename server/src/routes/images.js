import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const uploadsDir = path.resolve(__dirname, '../../uploads/images');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

export const imagesRouter = Router();

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif']);
const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function isValidImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/images/') || trimmed.startsWith('images/') || trimmed.startsWith('/images/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function recordAudit(adminId, imageId, previousUrl, newUrl, actionType) {
  const id = `img_aud_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  db.prepare(`
    INSERT INTO image_audit_logs (id, admin_id, image_id, previous_url, new_url, action_type)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, String(adminId), String(imageId), previousUrl || null, String(newUrl), String(actionType));
}

/**
 * Public: Get all website image mappings
 * GET /api/images
 */
imagesRouter.get('/', (req, res) => {
  try {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const rows = db.prepare('SELECT * FROM website_images ORDER BY section ASC, name ASC').all();
    return res.json({ success: true, images: rows });
  } catch (err) {
    console.error('[IMAGES] Failed to fetch website images:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load website images' });
  }
});

/**
 * Admin: Get image audit logs
 * GET /api/images/admin/audit
 */
imagesRouter.get('/admin/audit', requireAuth, requireAdmin, (req, res) => {
  try {
    const logs = db.prepare('SELECT * FROM image_audit_logs ORDER BY created_at DESC, rowid DESC LIMIT 100').all();
    return res.json({ success: true, logs });
  } catch (err) {
    console.error('[IMAGES] Audit query failed:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load image audit logs' });
  }
});

/**
 * Admin: Upload an optimized image file (base64 data URI) and assign to imageId
 * POST /api/images/admin/upload
 */
imagesRouter.post('/admin/upload', requireAuth, requireAdmin, (req, res) => {
  const { imageId, name, section, dataUrl, altText, title, objectPosition, objectFit, brightness, overlayOpacity, isHero, usagePaths } = req.body || {};

  if (!imageId || !dataUrl || typeof dataUrl !== 'string') {
    return res.status(400).json({ success: false, error: 'imageId and image dataUrl are required' });
  }

  const cleanId = String(imageId).replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 100);
  if (!cleanId) {
    return res.status(400).json({ success: false, error: 'Invalid imageId' });
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return res.status(400).json({ success: false, error: 'Unsupported or malformed image payload' });
  }

  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime];
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    return res.status(400).json({ success: false, error: 'Unsupported image format. Allowed: JPG, JPEG, PNG, WEBP, AVIF.' });
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    return res.status(400).json({ success: false, error: 'Image file size must be between 1 byte and 5 MB' });
  }

  try {
    const filename = `${cleanId.replace(/\./g, '_')}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const targetPath = path.join(uploadsDir, filename);
    fs.writeFileSync(targetPath, buffer);

    const publicUrl = `/uploads/images/${filename}`;
    const existing = db.prepare('SELECT * FROM website_images WHERE id = ?').get(cleanId);
    const previousUrl = existing?.url || null;

    db.prepare(`
      INSERT INTO website_images
        (id, name, section, url, previous_url, source_type, alt_text, title, object_position, object_fit, brightness, overlay_opacity, is_hero, usage_paths, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, 'upload', ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        name = COALESCE(excluded.name, website_images.name),
        section = COALESCE(excluded.section, website_images.section),
        previous_url = website_images.url,
        url = excluded.url,
        source_type = 'upload',
        alt_text = excluded.alt_text,
        title = excluded.title,
        object_position = excluded.object_position,
        object_fit = excluded.object_fit,
        brightness = excluded.brightness,
        overlay_opacity = excluded.overlay_opacity,
        updated_by = excluded.updated_by,
        updated_at = datetime('now')
    `).run(
      cleanId,
      String(name || existing?.name || cleanId).slice(0, 150),
      String(section || existing?.section || 'Other Website Sections').slice(0, 80),
      publicUrl,
      previousUrl,
      String(altText ?? existing?.alt_text ?? '').slice(0, 300),
      String(title ?? existing?.title ?? '').slice(0, 200),
      String(objectPosition || existing?.object_position || 'center center').slice(0, 60),
      objectFit === 'contain' ? 'contain' : 'cover',
      Number.isFinite(Number(brightness)) ? Math.max(0.3, Math.min(1.5, Number(brightness))) : (existing?.brightness ?? 1.0),
      Number.isFinite(Number(overlayOpacity)) ? Math.max(0, Math.min(0.9, Number(overlayOpacity))) : (existing?.overlay_opacity ?? 0.55),
      isHero ? 1 : (existing?.is_hero ?? 0),
      JSON.stringify(Array.isArray(usagePaths) ? usagePaths : JSON.parse(existing?.usage_paths || '[]')),
      req.user.email || req.user.id
    );

    recordAudit(req.user.email || req.user.id, cleanId, previousUrl, publicUrl, 'UPLOAD');
    const updated = db.prepare('SELECT * FROM website_images WHERE id = ?').get(cleanId);
    return res.status(201).json({ success: true, image: updated });
  } catch (err) {
    console.error('[IMAGES] Upload failed:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to store uploaded image' });
  }
});

/**
 * Admin: Update image URL or metadata
 * PUT /api/images/admin/:id
 */
imagesRouter.put('/admin/:id', requireAuth, requireAdmin, (req, res) => {
  const cleanId = String(req.params.id || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 100);
  const { name, section, url, sourceType, altText, title, objectPosition, objectFit, brightness, overlayOpacity, isHero, usagePaths } = req.body || {};

  if (!cleanId) {
    return res.status(400).json({ success: false, error: 'Invalid image ID' });
  }

  if (url !== undefined && !isValidImageUrl(url)) {
    return res.status(400).json({ success: false, error: 'Invalid image URL. External URLs must use HTTPS.' });
  }

  try {
    const existing = db.prepare('SELECT * FROM website_images WHERE id = ?').get(cleanId);
    const nextUrl = url ? String(url).trim().slice(0, 1000) : existing?.url;
    if (!nextUrl) {
      return res.status(400).json({ success: false, error: 'Image URL is required' });
    }

    const urlChanged = existing && existing.url !== nextUrl;
    const previousUrl = urlChanged ? existing.url : (existing?.previous_url || null);
    const nextSource = urlChanged
      ? (sourceType === 'upload' ? 'upload' : sourceType === 'default' ? 'default' : 'external_url')
      : (existing?.source_type || sourceType || 'external_url');

    db.prepare(`
      INSERT INTO website_images
        (id, name, section, url, previous_url, source_type, alt_text, title, object_position, object_fit, brightness, overlay_opacity, is_hero, usage_paths, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        section = excluded.section,
        url = excluded.url,
        previous_url = excluded.previous_url,
        source_type = excluded.source_type,
        alt_text = excluded.alt_text,
        title = excluded.title,
        object_position = excluded.object_position,
        object_fit = excluded.object_fit,
        brightness = excluded.brightness,
        overlay_opacity = excluded.overlay_opacity,
        updated_by = excluded.updated_by,
        updated_at = datetime('now')
    `).run(
      cleanId,
      String(name || existing?.name || cleanId).slice(0, 150),
      String(section || existing?.section || 'Other Website Sections').slice(0, 80),
      nextUrl,
      previousUrl,
      nextSource,
      String(altText ?? existing?.alt_text ?? '').slice(0, 300),
      String(title ?? existing?.title ?? '').slice(0, 200),
      String(objectPosition || existing?.object_position || 'center center').slice(0, 60),
      objectFit === 'contain' ? 'contain' : 'cover',
      Number.isFinite(Number(brightness)) ? Math.max(0.3, Math.min(1.5, Number(brightness))) : (existing?.brightness ?? 1.0),
      Number.isFinite(Number(overlayOpacity)) ? Math.max(0, Math.min(0.9, Number(overlayOpacity))) : (existing?.overlay_opacity ?? 0.55),
      isHero ? 1 : (existing?.is_hero ?? 0),
      JSON.stringify(Array.isArray(usagePaths) ? usagePaths : JSON.parse(existing?.usage_paths || '[]')),
      req.user.email || req.user.id
    );

    recordAudit(req.user.email || req.user.id, cleanId, existing?.url || null, nextUrl, urlChanged ? 'EXTERNAL_URL' : 'METADATA');
    const updated = db.prepare('SELECT * FROM website_images WHERE id = ?').get(cleanId);
    return res.json({ success: true, image: updated });
  } catch (err) {
    console.error('[IMAGES] Update failed:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update image configuration' });
  }
});

/**
 * Admin: Restore previous image URL
 * POST /api/images/admin/:id/restore
 */
imagesRouter.post('/admin/:id/restore', requireAuth, requireAdmin, (req, res) => {
  const cleanId = String(req.params.id || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 100);
  try {
    const existing = db.prepare('SELECT * FROM website_images WHERE id = ?').get(cleanId);
    if (!existing || !existing.previous_url) {
      return res.status(400).json({ success: false, error: 'No previous image available to restore' });
    }

    const prev = existing.previous_url;
    const curr = existing.url;
    const restoredSource = prev.startsWith('/uploads/') ? 'upload' : prev.startsWith('images/') ? 'default' : 'external_url';

    db.prepare(`
      UPDATE website_images
      SET url = ?, previous_url = ?, source_type = ?, updated_by = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(prev, curr, restoredSource, req.user.email || req.user.id, cleanId);

    recordAudit(req.user.email || req.user.id, cleanId, curr, prev, 'RESTORE');
    const updated = db.prepare('SELECT * FROM website_images WHERE id = ?').get(cleanId);
    return res.json({ success: true, image: updated });
  } catch (err) {
    console.error('[IMAGES] Restore failed:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to restore previous image' });
  }
});

/**
 * Admin: Remove custom image override (restores default fallback cleanly)
 * DELETE /api/images/admin/:id
 */
imagesRouter.delete('/admin/:id', requireAuth, requireAdmin, (req, res) => {
  const cleanId = String(req.params.id || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 100);
  try {
    const existing = db.prepare('SELECT * FROM website_images WHERE id = ?').get(cleanId);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Image record not found' });
    }

    db.prepare('DELETE FROM website_images WHERE id = ?').run(cleanId);
    recordAudit(req.user.email || req.user.id, cleanId, existing.url, 'DEFAULT_FALLBACK', 'DELETE');

    // Only delete uploaded file from disk if no other image record still references it
    if (existing.url.startsWith('/uploads/images/')) {
      const stillInUse = db.prepare('SELECT COUNT(*) as c FROM website_images WHERE url = ?').get(existing.url).c;
      if (stillInUse === 0) {
        const filePath = path.join(uploadsDir, path.basename(existing.url));
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    }

    return res.json({ success: true, deletedId: cleanId });
  } catch (err) {
    console.error('[IMAGES] Delete failed:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to remove image override' });
  }
});
