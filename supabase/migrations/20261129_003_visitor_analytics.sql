-- ====================================================================
-- MIGRATION: 20261129_003_visitor_analytics.sql
-- DESCRIPTION: Production Website Visitor Analytics Tables & RLS Policies
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.visitor_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  visitor_id TEXT NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  user_role TEXT DEFAULT 'anonymous',
  page_path TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'PAGE_VIEW',
  session_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Optimize high-frequency analytical queries and aggregations
CREATE INDEX IF NOT EXISTS idx_visitor_events_created_at ON public.visitor_events(created_at);
CREATE INDEX IF NOT EXISTS idx_visitor_events_visitor_id ON public.visitor_events(visitor_id);
CREATE INDEX IF NOT EXISTS idx_visitor_events_user_id ON public.visitor_events(user_id);
CREATE INDEX IF NOT EXISTS idx_visitor_events_page_path ON public.visitor_events(page_path);
CREATE INDEX IF NOT EXISTS idx_visitor_events_event_type ON public.visitor_events(event_type);

-- Row Level Security (RLS)
ALTER TABLE public.visitor_events ENABLE ROW LEVEL SECURITY;

-- 1. Anyone (anonymous or logged-in) can insert tracking events via PostgREST
DROP POLICY IF EXISTS "Anyone can record visitor event" ON public.visitor_events;
CREATE POLICY "Anyone can record visitor event" ON public.visitor_events
  FOR INSERT WITH CHECK (true);

-- 2. Strictly restrict read access to verified administrators only
DROP POLICY IF EXISTS "Only admins can view analytics" ON public.visitor_events;
CREATE POLICY "Only admins can view analytics" ON public.visitor_events
  FOR SELECT USING (is_admin());

-- 3. Prevent non-admins from modifying or deleting historical analytics records
DROP POLICY IF EXISTS "Only admins can delete analytics" ON public.visitor_events;
CREATE POLICY "Only admins can delete analytics" ON public.visitor_events
  FOR DELETE USING (is_admin());

DROP POLICY IF EXISTS "No one can update analytics records" ON public.visitor_events;
CREATE POLICY "No one can update analytics records" ON public.visitor_events
  FOR UPDATE USING (false);
