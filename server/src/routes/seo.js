import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

export const seoRouter = Router();

function isValidCanonical(url) {
  try {
    const parsed = new URL(String(url));
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Public: Get all SEO page overrides & public tracking settings
 * GET /api/seo/pages
 */
seoRouter.get('/pages', (req, res) => {
  try {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const pages = db.prepare('SELECT * FROM seo_pages ORDER BY route_path ASC').all();
    const settings = db.prepare('SELECT site_url, ga4_measurement_id, gtm_id, gsc_verification_code, last_audit_at FROM seo_settings WHERE id = ?').get('default');
    return res.json({ success: true, pages, settings });
  } catch (err) {
    console.error('[SEO] Failed to load SEO pages:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to load SEO configuration' });
  }
});

/**
 * Public: Dynamic XML Sitemap
 * GET /api/seo/sitemap.xml
 */
seoRouter.get('/sitemap.xml', (req, res) => {
  try {
    const settings = db.prepare("SELECT site_url FROM seo_settings WHERE id = 'default'").get();
    const baseUrl = (settings?.site_url || 'https://travelonbuddy.com').replace(/\/+$/, '');
    const customPages = db.prepare("SELECT canonical_url, updated_at FROM seo_pages WHERE robots_directive LIKE 'index%'").all();

    const defaultUrls = [
      `${baseUrl}/`,
      `${baseUrl}/destinations`,
      `${baseUrl}/destinations/varanasi`,
      `${baseUrl}/destinations/jaipur`,
      `${baseUrl}/buddies`,
      `${baseUrl}/experiences`,
      `${baseUrl}/events`,
      `${baseUrl}/travel-guides`,
      `${baseUrl}/travel-guides/varanasi`,
      `${baseUrl}/travel-guides/jaipur`,
      `${baseUrl}/about`,
      `${baseUrl}/safety`,
      `${baseUrl}/contact`,
      `${baseUrl}/faqs`,
      `${baseUrl}/book`,
    ];

    const urlSet = new Set(defaultUrls);
    for (const p of customPages) {
      if (p.canonical_url) urlSet.add(p.canonical_url);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Array.from(urlSet)
  .map(
    (loc) => `  <url>
    <loc>${loc}</loc>
    <changefreq>weekly</changefreq>
    <priority>${loc === `${baseUrl}/` ? '1.0' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.send(xml);
  } catch (err) {
    console.error('[SEO] Sitemap generation error:', err.message);
    return res.status(500).send('Sitemap generation error');
  }
});

/**
 * Admin: Update or create SEO metadata for a page
 * PUT /api/seo/admin/pages/:id
 */
seoRouter.put('/admin/pages/:id', requireAuth, requireAdmin, (req, res) => {
  const cleanId = String(req.params.id || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 100);
  const {
    routePath,
    slug,
    pageType,
    titleEn,
    titleHi,
    descriptionEn,
    descriptionHi,
    focusKeyword,
    secondaryKeywords,
    canonicalUrl,
    ogTitle,
    ogDescription,
    ogImage,
    imageAlt,
    robotsDirective,
    schemaType,
  } = req.body || {};

  if (!cleanId || !routePath || !titleEn || !descriptionEn || !canonicalUrl) {
    return res.status(400).json({ success: false, error: 'routePath, titleEn, descriptionEn, and canonicalUrl are required' });
  }
  if (!isValidCanonical(canonicalUrl)) {
    return res.status(400).json({ success: false, error: 'canonicalUrl must be a valid HTTPS URL' });
  }

  try {
    db.prepare(`
      INSERT INTO seo_pages
        (id, route_path, slug, page_type, title_en, title_hi, description_en, description_hi, focus_keyword, secondary_keywords, canonical_url, og_title, og_description, og_image, image_alt, robots_directive, schema_type, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        route_path = excluded.route_path,
        slug = excluded.slug,
        page_type = excluded.page_type,
        title_en = excluded.title_en,
        title_hi = excluded.title_hi,
        description_en = excluded.description_en,
        description_hi = excluded.description_hi,
        focus_keyword = excluded.focus_keyword,
        secondary_keywords = excluded.secondary_keywords,
        canonical_url = excluded.canonical_url,
        og_title = excluded.og_title,
        og_description = excluded.og_description,
        og_image = excluded.og_image,
        image_alt = excluded.image_alt,
        robots_directive = excluded.robots_directive,
        schema_type = excluded.schema_type,
        updated_by = excluded.updated_by,
        updated_at = datetime('now')
    `).run(
      cleanId,
      String(routePath).slice(0, 200),
      String(slug || routePath).slice(0, 150),
      ['core', 'destination', 'guide', 'event'].includes(pageType) ? pageType : 'core',
      String(titleEn).trim().slice(0, 140),
      String(titleHi || '').trim().slice(0, 140),
      String(descriptionEn).trim().slice(0, 320),
      String(descriptionHi || '').trim().slice(0, 320),
      String(focusKeyword || '').trim().slice(0, 120),
      String(secondaryKeywords || '').trim().slice(0, 300),
      String(canonicalUrl).trim().slice(0, 500),
      String(ogTitle || titleEn).trim().slice(0, 140),
      String(ogDescription || descriptionEn).trim().slice(0, 320),
      String(ogImage || '').trim().slice(0, 500),
      String(imageAlt || '').trim().slice(0, 250),
      ['index,follow', 'noindex,nofollow', 'noindex,follow'].includes(robotsDirective) ? robotsDirective : 'index,follow',
      String(schemaType || 'WebPage').slice(0, 60),
      req.user.email || req.user.id
    );

    const updated = db.prepare('SELECT * FROM seo_pages WHERE id = ?').get(cleanId);
    return res.json({ success: true, page: updated });
  } catch (err) {
    console.error('[SEO] Failed to save SEO page:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to save SEO configuration' });
  }
});

/**
 * Admin: Update Google Search Console, GA4, GTM & Site URL settings
 * PUT /api/seo/admin/settings
 */
seoRouter.put('/admin/settings', requireAuth, requireAdmin, (req, res) => {
  const { siteUrl, ga4MeasurementId, gtmId, gscVerificationCode } = req.body || {};

  if (siteUrl && !isValidCanonical(siteUrl)) {
    return res.status(400).json({ success: false, error: 'siteUrl must be a valid HTTPS URL' });
  }

  try {
    db.prepare(`
      UPDATE seo_settings SET
        site_url = COALESCE(?, site_url),
        ga4_measurement_id = COALESCE(?, ga4_measurement_id),
        gtm_id = COALESCE(?, gtm_id),
        gsc_verification_code = COALESCE(?, gsc_verification_code),
        last_audit_at = datetime('now'),
        updated_by = ?,
        updated_at = datetime('now')
      WHERE id = 'default'
    `).run(
      siteUrl ? String(siteUrl).trim().replace(/\/+$/, '') : null,
      ga4MeasurementId !== undefined ? String(ga4MeasurementId).trim().slice(0, 40) : null,
      gtmId !== undefined ? String(gtmId).trim().slice(0, 40) : null,
      gscVerificationCode !== undefined ? String(gscVerificationCode).trim().slice(0, 120) : null,
      req.user.email || req.user.id
    );

    const settings = db.prepare("SELECT * FROM seo_settings WHERE id = 'default'").get();
    return res.json({ success: true, settings });
  } catch (err) {
    console.error('[SEO] Failed to update SEO settings:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update SEO settings' });
  }
});
