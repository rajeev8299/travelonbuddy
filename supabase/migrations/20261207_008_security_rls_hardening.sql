-- ============================================================================
-- MIGRATION: 20261207_008_security_rls_hardening.sql
-- DESCRIPTION: Complete RLS policy coverage for bookings, buddy_services,
--              notifications, saved_items, and SECURITY DEFINER search_path
-- ============================================================================

-- 1. Harden SECURITY DEFINER helper functions with explicit search_path
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Tighten bookings INSERT & UPDATE policies (prevent payment/status tampering)
DROP POLICY IF EXISTS "Users can create bookings" ON public.bookings;
CREATE POLICY "Users can create bookings" ON public.bookings
  FOR INSERT WITH CHECK (
    is_admin() OR (
      (user_id IS NULL OR auth.uid() = user_id)
      AND status = 'Request Submitted'
      AND payment_status = 'Pending'
    )
  );

DROP POLICY IF EXISTS "Users can update own bookings" ON public.bookings;
CREATE POLICY "Users can update own bookings" ON public.bookings
  FOR UPDATE USING (
    auth.uid() = user_id OR is_admin()
  )
  WITH CHECK (
    is_admin() OR (
      auth.uid() = user_id
      AND status IN ('Request Submitted', 'Cancelled')
      AND payment_status = 'Pending'
    )
  );

-- 3. Add missing RLS policies for buddy_services
DROP POLICY IF EXISTS "Public can view active buddy services" ON public.buddy_services;
CREATE POLICY "Public can view active buddy services" ON public.buddy_services
  FOR SELECT USING (status = 'Active' OR buddy_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS "Buddies can manage own services" ON public.buddy_services;
CREATE POLICY "Buddies can manage own services" ON public.buddy_services
  FOR ALL USING (buddy_id = auth.uid() OR is_admin())
  WITH CHECK (buddy_id = auth.uid() OR is_admin());

-- 4. Add missing RLS policies for notifications
DROP POLICY IF EXISTS "Users can read own notifications" ON public.notifications;
CREATE POLICY "Users can read own notifications" ON public.notifications
  FOR SELECT USING (user_id = auth.uid()::text OR user_id = 'all' OR is_admin());

DROP POLICY IF EXISTS "Users can mark own notifications read" ON public.notifications;
CREATE POLICY "Users can mark own notifications read" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid()::text OR is_admin())
  WITH CHECK (user_id = auth.uid()::text OR is_admin());

DROP POLICY IF EXISTS "Admins can manage notifications" ON public.notifications;
CREATE POLICY "Admins can manage notifications" ON public.notifications
  FOR INSERT WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can delete notifications" ON public.notifications;
CREATE POLICY "Admins can delete notifications" ON public.notifications
  FOR DELETE USING (is_admin());

-- 5. Add missing RLS policies for saved_items
DROP POLICY IF EXISTS "Users can manage own saved items" ON public.saved_items;
CREATE POLICY "Users can manage own saved items" ON public.saved_items
  FOR ALL USING (auth.uid() = user_id OR is_admin())
  WITH CHECK (auth.uid() = user_id OR is_admin());
