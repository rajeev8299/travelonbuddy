-- ====================================================================
-- MIGRATION: 20261206_004_auth_rate_limiting.sql
-- DESCRIPTION: Persistent login security, rate limiting, lockouts, and audit logs
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.auth_security_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  enabled BOOLEAN NOT NULL DEFAULT true,
  max_failed_attempts INTEGER NOT NULL DEFAULT 5 CHECK (max_failed_attempts BETWEEN 1 AND 50),
  lockout_duration_minutes INTEGER NOT NULL DEFAULT 15 CHECK (lockout_duration_minutes BETWEEN 1 AND 1440),
  window_minutes INTEGER NOT NULL DEFAULT 15 CHECK (window_minutes BETWEEN 1 AND 1440),
  registration_limit_per_hour INTEGER NOT NULL DEFAULT 5,
  forgot_password_limit_per_hour INTEGER NOT NULL DEFAULT 3,
  otp_gen_limit_per_10m INTEGER NOT NULL DEFAULT 3,
  otp_verify_limit_per_10m INTEGER NOT NULL DEFAULT 5,
  resend_verify_limit_per_15m INTEGER NOT NULL DEFAULT 3,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.auth_security_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  identifier_masked TEXT NOT NULL,
  ip_address TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  window_start_ms BIGINT NOT NULL,
  locked_until_ms BIGINT NOT NULL DEFAULT 0,
  lock_reason TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_scope ON public.auth_rate_limits(scope);
CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_locked ON public.auth_rate_limits(locked_until_ms);

CREATE TABLE IF NOT EXISTS public.auth_security_logs (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  event_type TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  account_masked TEXT NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  lockout_minutes INTEGER NOT NULL DEFAULT 0,
  reason TEXT,
  actor_id TEXT
);

CREATE INDEX IF NOT EXISTS idx_auth_security_logs_created ON public.auth_security_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_security_logs_event ON public.auth_security_logs(event_type);

ALTER TABLE public.auth_security_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_security_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage security settings"
  ON public.auth_security_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can manage rate limits"
  ON public.auth_rate_limits FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can view security logs"
  ON public.auth_security_logs FOR SELECT
  USING (public.is_admin());
