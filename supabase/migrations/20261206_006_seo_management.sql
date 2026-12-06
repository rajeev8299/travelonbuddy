-- ====================================================================
-- MIGRATION: 20261206_006_seo_management.sql
-- DESCRIPTION: Website SEO Management, Metadata, and Analytics Settings
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.seo_pages (
  id TEXT PRIMARY KEY,
  route_path TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL,
  page_type TEXT NOT NULL CHECK (page_type IN ('core', 'destination', 'guide', 'event')) DEFAULT 'core',
  title_en TEXT NOT NULL,
  title_hi TEXT DEFAULT '',
  description_en TEXT NOT NULL,
  description_hi TEXT DEFAULT '',
  focus_keyword TEXT DEFAULT '',
  secondary_keywords TEXT DEFAULT '',
  canonical_url TEXT NOT NULL,
  og_title TEXT DEFAULT '',
  og_description TEXT DEFAULT '',
  og_image TEXT DEFAULT '',
  image_alt TEXT DEFAULT '',
  robots_directive TEXT NOT NULL DEFAULT 'index,follow',
  schema_type TEXT NOT NULL DEFAULT 'WebPage',
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.seo_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  site_url TEXT NOT NULL DEFAULT 'https://travelonbuddy.com',
  ga4_measurement_id TEXT DEFAULT '',
  gtm_id TEXT DEFAULT '',
  gsc_verification_code TEXT DEFAULT '',
  last_audit_at TIMESTAMPTZ,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.seo_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.seo_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read SEO pages"
  ON public.seo_pages FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage SEO pages"
  ON public.seo_pages FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read public SEO settings"
  ON public.seo_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage SEO settings"
  ON public.seo_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
