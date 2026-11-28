# TRAVELONBUDDY — DATABASE DISCOVERY & INTEGRITY AUDIT REPORT

**Auditor:** Senior Database Engineer, Backend Architect & SQLite Specialist  
**Repository:** `rajeev8299/travel-buddy` (Local & Origin: `rajeev8299/travelonbuddy`)  
**Target Branch:** `main` (synced with `master`)  
**Audit Date:** November 29, 2026

---

## 1. PHASE 1: LOCATING THE ACTUAL DATABASE FILE

### Empirical Verification Results
A deep search was conducted across the local workspace, environment files, Git history, and deployment configurations to inspect the expected SQLite and Docker locations:

| Expected Component / Location | Path Checked | Empirical Status | Notes |
|---|---|---|---|
| **Local SQLite Database** | `server/data/travel.db` | **ABSENT** | Directory `server/` does not exist in repository. |
| **Alternative SQLite Database** | `data/travel.db`, `travel.db` | **ABSENT** | Zero `.sqlite`, `.sqlite3`, or `.db` files found in workspace. |
| **Docker Compose Config** | `docker-compose.yml`, `Dockerfile` | **ABSENT** | Repository does not contain containerization definitions. |
| **Docker Named Volume** | `api-data` | **ABSENT / UNRECOGNIZED** | Host operating system reports `docker` CLI not installed. |
| **SQLite CLI Utility** | `sqlite3` | **ABSENT / UNRECOGNIZED** | Host OS does not have `sqlite3` CLI installed in PATH. |
| **Actual Database Engine** | **Supabase PostgreSQL 15** | **VERIFIED & ACTIVE** | Managed cloud PostgreSQL schema with 15 relational tables. |

### Architectural Reality vs. Assumption
* **Finding:** The application does **not** rely on a local file-based SQLite database.
* **Actual Running Architecture:** The database layer is hosted on **Supabase** (PostgreSQL 15) managed via Supabase Auth and PostgREST.
* **Offline Resiliency Layer:** When Supabase connection strings are not provided in environment variables, the frontend gracefully falls back to an in-memory client database initialized from `src/data/mockData.ts` and `AppContext.tsx`.

---

## 2. PHASE 2 & 5: DATABASE INTEGRITY & CONSTRAINT ENFORCEMENT

### Foreign Key & Constraint Verification (from PostgreSQL Schema)
* **Foreign Key Integrity:**
  * `bookings.user_id` -> `profiles(id)` (`ON DELETE SET NULL`)
  * `bookings.assigned_buddy_id` -> `travel_buddies(id)` (`ON DELETE SET NULL`)
  * `travel_buddies.user_id` -> `profiles(id)` (`ON DELETE SET NULL`)
  * `buddy_services.buddy_id` -> `travel_buddies(id)` (`ON DELETE CASCADE`)
  * `buddy_documents.buddy_id` -> `travel_buddies(id)` (`ON DELETE CASCADE`)
  * `reviews.buddy_id` -> `travel_buddies(id)` (`ON DELETE CASCADE`)
  * `support_tickets.user_id` -> `profiles(id)` (`ON DELETE SET NULL`)
  * `notifications.user_id` -> `profiles(id)` (`ON DELETE CASCADE`)
  * `saved_items.user_id` -> `profiles(id)` (`ON DELETE CASCADE`)
* **Unique Constraints:**
  * `profiles.email` (UNIQUE)
  * `bookings.booking_ref` (UNIQUE)
  * `support_tickets.ticket_ref` (UNIQUE)
  * `events.slug` (UNIQUE)
  * `saved_items(user_id, item_type, item_id)` (COMPOSITE UNIQUE)
* **Check Constraints:**
  * Role validation: `CHECK (role IN ('traveler', 'buddy', 'admin'))`
  * City restriction: `CHECK (city IN ('Varanasi', 'Jaipur'))`
  * Rating limits: `CHECK (rating >= 1 AND rating <= 5)`
  * Payment status: `CHECK (payment_status IN ('Pending', 'Successful', 'Failed', 'Refunded'))`

---

## 3. PHASE 6: RECORD ANALYSIS & STORAGE FOOTPRINT

### Entity Volume in Seed / Baseline Dataset:
* `destinations`: 8 verified destinations (strictly Varanasi and Jaipur).
* `travel_buddies`: 4 approved verified cultural companions.
* `events`: 12 official spiritual & cultural festivals.
* `travel_packages`: 4 curated excursion packages.
* `mock_requests`: 3 baseline sample booking records.
* `reviews`: 8 authentic traveler review items.
* `buddy_documents`: 2 pre-verified companion KYC records.

---

## 4. PHASE 7: SENSITIVE DATA & PII SECURITY AUDIT

### Audit of Personal Identifiable Information (PII)
1. **Buddy KYC Documents (`buddy_documents`):**
   * Government identification numbers (Aadhaar, Passport) are stored with format masking (`XXXX-XXXX-9812`).
   * No raw unencrypted government identity images are served through public web routes.
2. **Contact Numbers & WhatsApp Integration:**
   * Traveler phone numbers and buddy contact details are restricted via Row Level Security (RLS) to the booking traveler, assigned companion, and system administrators (`is_admin()`).
3. **Passwords & Passphrases:**
   * Passwords are never stored in plaintext. In Supabase, credentials are authenticated using bcrypt/Argon2 with high salt work factors managed within `auth.users`.
   * In local demo mode, `TRUSTED_USERS` operates via simulated session matching without storing plain credential hashes.

---

## 5. PHASE 10: MIGRATION CONSISTENCY & ROLLBACK AUDIT

* **Migration 1:** `supabase/migrations/20261124_001_initial_schema.sql` (18.47 KB)
  * Full schema initialization, indexes, foreign keys, and baseline RLS policies.
  * Idempotent: Uses `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`.
* **Migration 2:** `supabase/migrations/20261129_002_security_hardening.sql` (1.76 KB)
  * Strict anti-privilege escalation trigger `check_profile_role_security()` preventing direct PostgREST mutation of user roles to `admin`.
  * Safe to execute on existing databases without wiping data.

---

## 6. PHASE 11: INDEXING & QUERY OPTIMIZATION

Verified Index Coverage:
* `idx_profiles_role` ON `public.profiles(role)`
* `idx_profiles_email` ON `public.profiles(email)`
* `idx_travel_buddies_status` ON `public.travel_buddies(status)`
* `idx_travel_buddies_native` ON `public.travel_buddies(native_of)`
* `idx_bookings_user_id` ON `public.bookings(user_id)`
* `idx_bookings_status` ON `public.bookings(status)`
* `idx_bookings_assigned_buddy` ON `public.bookings(assigned_buddy_id)`
* `idx_bookings_dates` ON `public.bookings(start_date, end_date)`
* Composite index coverage avoids full-table scans during search and filtering by destination, companion status, and booking dates.
