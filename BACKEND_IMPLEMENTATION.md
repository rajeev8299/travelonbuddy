# TRAVELONBUDDY — BACKEND IMPLEMENTATION STATUS & ARCHITECTURE REPORT

**Backend Types Supported:**
1. **Cloud Architecture:** Supabase Cloud PostgreSQL 15 + PostgREST + Supabase Auth
2. **Local / Containerized Node.js Architecture:** Express 5 + SQLite WAL (`server/data/travel.db`)

---

## 1. BACKEND MODULE IMPLEMENTATION STATUS

| Module | Express API Endpoint | Supabase Table / Service | Status | Description |
|---|---|---|---|---|
| **Authentication** | `/api/auth/register`, `/api/auth/login`, `/api/auth/me` | `auth.users`, `public.profiles` | **Completed** | JWT authentication, role restriction, password hashing. |
| **User Management** | `/api/users` | `public.profiles` | **Completed** | Admin role management, profile updates. |
| **Buddy Management** | `/api/buddies`, `/api/buddies/:id` | `public.travel_buddies` | **Completed** | Cultural companion catalog, rates, approval workflow. |
| **Buddy Applications** | `/api/applications` | `public.buddy_documents` | **Completed** | KYC verification with masked document numbers. |
| **Plan Requests / Bookings** | `/api/bookings` | `public.bookings` | **Completed** | Companion booking flow, timeline tracking, escrow state. |
| **Destinations Catalog**| `/api/destinations` | `public.destinations` | **Completed** | Strict Two-City enforcement (Varanasi & Jaipur). |
| **Travel Packages** | `/api/packages` | `public.travel_packages` | **Completed** | Published packages with pricing and group limits. |
| **Cultural Events** | `/api/events` | `public.events` | **Completed** | Asia/Kolkata timezone event lifecycle synchronization. |
| **Website Analytics** | `/api/analytics/track`, `/api/admin/analytics/*` | `public.visitor_events` | **Completed** | Live SPA telemetry, unique visitors, hourly/daily/weekly/monthly charts. |

---

## 2. DUAL DATABASE ENGINE ARCHITECTURE

### Engine A: SQLite (`server/data/travel.db`)
* **Location:** `server/data/travel.db`
* **Driver:** Native `node:sqlite` (Node.js 24 Built-in)
* **Journal Mode:** Write-Ahead Logging (`WAL`)
* **Foreign Keys:** Enabled (`PRAGMA foreign_keys = ON;`)
* **Tables Created:** `users`, `buddies`, `stories`, `buddy_applications`, `plan_requests`, `hero_slides`, `food_categories`, `food_localities`, `food_shops`, `food_menu_items`, `visitor_events`.

### Engine B: Supabase PostgreSQL 15
* **Migrations:**
  * `20261124_001_initial_schema.sql` (15 tables + RLS)
  * `20261129_002_security_hardening.sql` (Role escalation prevention trigger)
  * `20261129_003_visitor_analytics.sql` (`visitor_events` + admin RLS)
* **Seed Data:** `supabase/seed.sql` (Varanasi & Jaipur production dataset).

---

## 3. HOW TO RUN THE SERVERS

### Running the Node.js Express Backend:
```bash
cd server
npm start
# Server listens on http://localhost:5000
# Health check: http://localhost:5000/api/health
```

### Running the Vite Frontend:
```bash
npm run dev
# Frontend runs on http://localhost:5173
```

### Running the Automated Database Audit:
```bash
npm run audit:db
```
