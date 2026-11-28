# TRAVELONBUDDY — SECURITY FIXES & REMEDIATION LOG

This document tracks all security patches, architectural protections, and code hardenings applied to the TravelOnBuddy codebase.

---

## 1. Authentication & Registration Hardening
* **File:** `src/services/authService.ts`
* **Changes:**
  * Coerced self-registration role strictly to `'traveler' | 'buddy'`.
  * Sanitized name input (truncated to 100 characters) and email input (trimmed, lowercased, truncated to 254 characters).
  * In `login()` fallback and `getCurrentUser()` fallback, prohibited unverified metadata from granting `role: 'admin'`. Only accounts with email `admin@travelonbuddy.com` can receive the administrative role in fallback scenarios.

## 2. Client-Side State & Storage Anti-Tampering
* **File:** `src/context/AppContext.tsx`
* **Changes:**
  * Updated `currentUser` session loader: any localStorage object claiming `role: 'admin'` without verified admin credentials is automatically demoted to `traveler`.
  * Updated `activeRole` state initialization to prevent unauthorized admin role persistence.
  * Added authorization gate in `setActiveRole`: users cannot switch active role to `admin` unless verified as a legitimate administrator.
  * Sanitized `updateCurrentUserProfile`: stripped `id`, `role`, and `email` before merging fields, preventing client-side privilege escalation.

## 3. Strict Route Guards for Admin Portal
* **File:** `src/routes/AppRoutes.tsx`
* **Changes:**
  * In `ProtectedRoleRoute`, added a secondary verification layer for `allowedRole === 'admin'`. Checks that `currentUser.role === 'admin'` AND `(currentUser.email === 'admin@travelonbuddy.com' || currentUser.id === 'user-admin-1')`.
  * Intercepts and redirects unauthorized admin access attempts to `/` with a security warning.

## 4. PostgreSQL Database RLS & Anti-Escalation Triggers
* **Files:** `supabase/migrations/20261124_001_initial_schema.sql` and `supabase/migrations/20261129_002_security_hardening.sql`
* **Changes:**
  * Added `INSERT` RLS policy on `public.profiles` requiring `role IN ('traveler', 'buddy') OR is_admin()`.
  * Added `WITH CHECK` on `UPDATE` policy to ensure users cannot change their role column.
  * Created `check_profile_role_security()` PostgreSQL trigger executing `BEFORE INSERT OR UPDATE ON public.profiles`. If a non-admin attempts to set `role = 'admin'`, the database engine raises an exception:
    ```sql
    IF NEW.role <> OLD.role AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Privilege escalation blocked: only administrators can modify user roles.';
    END IF;
    ```

## 5. Web Application Firewall & Scanner Blocking
* **File:** `vercel.json`
* **Changes:**
  * Added redirect blocking for automated vulnerability scanners targeting `/.env*`, `/.git*`, `/package.json`, `/package-lock.json`, `/tsconfig*`, and `/*.sql`.
  * Configured HTTP security headers: Content-Security-Policy (CSP), Strict-Transport-Security (HSTS), X-Frame-Options: DENY, X-Content-Type-Options: nosniff, COOP, and CORP.

## 6. Form Input Validation & Sanitization
* **Files:** `src/pages/public/ContactPage.tsx` and `src/pages/public/BookingSystemPage.tsx`
* **Changes:**
  * Added RFC 5321 email format regex validation.
  * Added length bounds: name (100 chars), subject (150 chars), message (3000 chars), phone (30 chars).
  * Added `maxLength` attributes to all form inputs.

## 7. React DOM & Component Hygiene
* **Files:** 
  * `src/components/common/ProgressiveImage.tsx`: Removed redundant `setShouldLoad(true)` inside effect, preventing cascading re-renders.
  * `src/pages/admin/AdminModulePages.tsx`: Fixed void DOM `<input>` element with children to self-closing `<input />`.
  * `src/App.tsx`: Added `[hash]` dependency to scroll-to-top effect.
  * `src/components/layout/Footer.tsx`: Extracted `CURRENT_YEAR` outside component render to avoid calling impure `Date` function.
  * `src/pages/public/BookingSystemPage.tsx`: Cleaned up dead code and unused imports.

---

## Verification Checklist

| Test Item | Command | Result |
|---|---|---|
| Dependency Vulnerabilities | `npm audit` | 0 vulnerabilities |
| TypeScript Type Check | `tsc -b` | 0 errors |
| Vite Production Build | `vite build` | 0 errors (4.52s) |
| Postbuild Verification | `node scripts/postbuild.mjs` | Verified (404.html, .nojekyll) |
| Code Linting | `npm run lint` | 0 errors |
| Git History Secrets | `git log -p -S ...` | 0 leaked secrets |
