-- ====================================================================
-- MIGRATION: 20261206_005_image_management.sql
-- DESCRIPTION: Centralized Website Image Management & Audit Trail + Storage Bucket
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.website_images (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  section TEXT NOT NULL,
  url TEXT NOT NULL,
  previous_url TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('default', 'upload', 'external_url')) DEFAULT 'default',
  alt_text TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  object_position TEXT NOT NULL DEFAULT 'center center',
  object_fit TEXT NOT NULL CHECK (object_fit IN ('cover', 'contain')) DEFAULT 'cover',
  brightness NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  overlay_opacity NUMERIC(4,2) NOT NULL DEFAULT 0.55,
  is_hero BOOLEAN NOT NULL DEFAULT false,
  usage_paths JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_website_images_section ON public.website_images(section);

CREATE TABLE IF NOT EXISTS public.image_audit_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  image_id TEXT NOT NULL,
  previous_url TEXT,
  new_url TEXT NOT NULL,
  action_type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_image_audit_logs_created ON public.image_audit_logs(created_at DESC);

ALTER TABLE public.website_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.image_audit_logs ENABLE ROW LEVEL SECURITY;

-- Public can read active website images for rendering
CREATE POLICY "Public can read website images"
  ON public.website_images FOR SELECT
  USING (true);

-- Only authorized admins can insert/update/delete website images
CREATE POLICY "Admins can manage website images"
  ON public.website_images FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Only admins can view and insert image audit logs
CREATE POLICY "Admins can view image audit logs"
  ON public.image_audit_logs FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can insert image audit logs"
  ON public.image_audit_logs FOR INSERT
  WITH CHECK (public.is_admin());

-- Create Supabase Storage bucket for uploaded website images
INSERT INTO storage.buckets (id, name, public)
VALUES ('website-images', 'website-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for website-images bucket"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'website-images');

CREATE POLICY "Admins can upload to website-images bucket"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'website-images' AND public.is_admin());

CREATE POLICY "Admins can update website-images bucket"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'website-images' AND public.is_admin());

CREATE POLICY "Admins can delete from website-images bucket"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'website-images' AND public.is_admin());
