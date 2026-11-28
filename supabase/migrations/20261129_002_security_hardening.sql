-- ====================================================================
-- MIGRATION: 20261129_002_security_hardening.sql
-- DESCRIPTION: Anti-privilege escalation & RLS hardening for profiles
-- ====================================================================

-- 1. Tighten RLS policies on public.profiles
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (
  auth.uid() = id AND (role IN ('traveler', 'buddy') OR is_admin())
);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (
  auth.uid() = id
) WITH CHECK (
  auth.uid() = id AND (role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()) OR is_admin())
);

-- 2. Anti-escalation trigger: strictly prevent modifying role to admin
CREATE OR REPLACE FUNCTION public.check_profile_role_security()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.role <> OLD.role AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Privilege escalation blocked: only administrators can modify user roles.';
    END IF;
  ELSIF TG_OP = 'INSERT' THEN
    IF NEW.role = 'admin' AND NOT public.is_admin() THEN
      IF EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') THEN
        RAISE EXCEPTION 'Unauthorized admin creation: self-registration as admin is prohibited.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_check_profile_role_security ON public.profiles;
CREATE TRIGGER trg_check_profile_role_security
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.check_profile_role_security();
