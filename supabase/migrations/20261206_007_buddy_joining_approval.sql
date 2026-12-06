-- ====================================================================
-- MIGRATION: 20261206_007_buddy_joining_approval.sql
-- DESCRIPTION: Buddy Joining Applications, Approval History, and Private Identity Docs
-- ====================================================================

ALTER TABLE public.buddy_documents
  ADD COLUMN IF NOT EXISTS application_id TEXT;

CREATE TABLE IF NOT EXISTS public.buddy_applications (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  profile_photo_url TEXT,
  city TEXT NOT NULL CHECK (city IN ('Varanasi', 'Jaipur')),
  address TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  languages TEXT[] NOT NULL DEFAULT '{}',
  intro TEXT NOT NULL,
  experience_years INTEGER NOT NULL DEFAULT 1,
  experience_summary TEXT NOT NULL,
  places_to_guide TEXT[] NOT NULL DEFAULT '{}',
  availability TEXT NOT NULL,
  expected_hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 500,
  doc_type TEXT NOT NULL,
  doc_storage_path TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Under Review', 'Approved', 'Rejected', 'Suspended')) DEFAULT 'Pending',
  rejection_reason TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_buddy_applications_email UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_buddy_applications_status ON public.buddy_applications(status);
CREATE INDEX IF NOT EXISTS idx_buddy_applications_user ON public.buddy_applications(user_id);

CREATE TABLE IF NOT EXISTS public.buddy_approval_history (
  id TEXT PRIMARY KEY,
  application_id TEXT REFERENCES public.buddy_applications(id) ON DELETE CASCADE,
  buddy_id TEXT,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  reason TEXT,
  actor_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.buddy_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buddy_approval_history ENABLE ROW LEVEL SECURITY;

-- Users can view and submit ONLY their own application (never self-approve)
CREATE POLICY "Users can view own buddy application"
  ON public.buddy_applications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Authenticated users can submit pending buddy application"
  ON public.buddy_applications FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'Pending');

-- Only Admins can approve, reject, suspend, or view approval history
CREATE POLICY "Admins can manage buddy applications"
  ON public.buddy_applications FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete buddy applications"
  ON public.buddy_applications FOR DELETE
  USING (public.is_admin());

CREATE POLICY "Admins can manage buddy approval history"
  ON public.buddy_approval_history FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Private Storage bucket for identity documents (NEVER public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('buddy-identity-docs', 'buddy-identity-docs', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Applicants can upload own identity docs"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'buddy-identity-docs' AND auth.uid() IS NOT NULL);

CREATE POLICY "Only admins and document owners can read identity docs"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'buddy-identity-docs' AND (public.is_admin() OR auth.uid() = owner));
