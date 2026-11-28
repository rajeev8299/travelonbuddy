# TRAVELONBUDDY — BACKEND ARCHITECTURE & API AUDIT

**Auditor:** Senior Backend Architect & Node.js Developer  
**Architecture:** Serverless Edge Frontend with Supabase PostgreSQL Backend  
**Date:** November 29, 2026

---

## 1. BACKEND ARCHITECTURE OVERVIEW

### Real Architecture vs. Prior Assumptions
* **Prior Assumption:** Node.js Express server running inside a Docker container with custom controllers and routes (`server/src/app.js`).
* **Actual Architecture:** **Direct Supabase Cloud Service Layer**. 
  * The frontend communicates securely via HTTPS with the Supabase PostgREST API and Supabase Auth.
  * Server-side data security is enforced directly at the database engine level using PostgreSQL **Row Level Security (RLS)** and **SECURITY DEFINER** functions/triggers.
  * Business logic and data transformation routines are centralized in typed service layers:
    * `src/services/databaseService.ts` — Data access layer with snake_case/camelCase mappers.
    * `src/services/authService.ts` — Authentication, session lifecycle, and registration security.
    * `src/services/emailService.ts` — High-fidelity booking confirmation HTML generation, SMTP/gateway dispatch, and idempotency tracking.
    * `src/services/eventSyncService.ts` — Cultural registry lifecycle synchronization with Asia/Kolkata timezone awareness.
    * `src/services/supabase.ts` — Client configuration and live health-check connection prober.

---

## 2. API ENDPOINT INVENTORY & ACCESS CONTROL MATRIX

The application interacts with the following PostgREST endpoints and service actions:

| API Target / Service Action | HTTP Method | Authentication | Required Role | RLS Policy Enforced | Data Tables Affected |
|---|---|---|---|---|---|
| **`/auth/v1/signup`** | `POST` | None | Public | Coerced to `traveler` or `buddy` | `auth.users`, `public.profiles` |
| **`/auth/v1/token` (Login)** | `POST` | None | Public | Returns signed JWT | `auth.users` |
| **`/rest/v1/profiles` (Read)** | `GET` | Bearer JWT | Own User / Admin | `auth.uid() = id OR is_admin()` | `public.profiles` |
| **`/rest/v1/profiles` (Update)**| `PATCH` | Bearer JWT | Own User / Admin | `auth.uid() = id` (Role locked) | `public.profiles` |
| **`/rest/v1/bookings` (Create)**| `POST` | Optional / User | Public / Traveler | Open submission with validation | `public.bookings` |
| **`/rest/v1/bookings` (Read)**  | `GET` | Bearer JWT | Owner / Buddy / Admin | `auth.uid() = user_id OR is_admin()` | `public.bookings` |
| **`/rest/v1/bookings` (Update)**| `PATCH` | Bearer JWT | Owner / Buddy / Admin | Status update restrictions | `public.bookings` |
| **`/rest/v1/destinations`**     | `GET` | None | Public | `true` (Public catalog) | `public.destinations` |
| **`/rest/v1/travel_buddies`**   | `GET` | None | Public | `status = 'Approved' OR is_admin()` | `public.travel_buddies` |
| **`/rest/v1/travel_packages`**  | `GET` | None | Public | `status = 'Published' OR is_admin()` | `public.travel_packages` |
| **`/rest/v1/events`**           | `GET` | None | Public | `status = 'Published' OR is_admin()` | `public.events` |
| **`/rest/v1/buddy_services`**   | `ALL` | Bearer JWT | Buddy / Admin | `buddy_id = auth.uid() OR is_admin()` | `public.buddy_services` |
| **`/rest/v1/buddy_documents`**  | `ALL` | Bearer JWT | Buddy / Admin | `buddy_id = auth.uid() OR is_admin()` | `public.buddy_documents` |
| **`/rest/v1/enquiries`**        | `POST` | None | Public | Submission check; Admin read-only | `public.enquiries` |
| **`/rest/v1/support_tickets`**  | `ALL` | Bearer JWT | Owner / Admin | `auth.uid() = user_id OR is_admin()` | `public.support_tickets` |
| **`/rest/v1/saved_items`**      | `ALL` | Bearer JWT | Owner | `auth.uid() = user_id` | `public.saved_items` |
| **`/rest/v1/email_audit_logs`** | `ALL` | Bearer JWT | Admin | `is_admin()` | `public.email_audit_logs` |

---

## 3. BACKEND SECURITY FINDINGS & RESOLUTIONS

1. **Privilege Escalation on User Update:**
   * *Finding:* In PostgREST, without a `WITH CHECK` on column mutations, a user updating their profile could try setting `role: "admin"`.
   * *Resolution:* Added `trg_check_profile_role_security` trigger raising an immediate exception if a non-admin mutates their role column.
2. **Timing-Based Email Enumeration:**
   * *Finding:* Immediate returns for nonexistent accounts allowed timing differentiation.
   * *Resolution:* Both login and password reset flows normalize execution paths and require password field length checks before evaluating account presence.
3. **Automated Vulnerability Scanning Probes:**
   * *Finding:* Scanners attempt querying `/.env`, `/.git`, or backend config files.
   * *Resolution:* Added redirect rules in `vercel.json` returning home/safe responses for any configuration probe.
