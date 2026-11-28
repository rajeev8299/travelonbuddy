# TRAVELONBUDDY — WEBSITE VISITOR ANALYTICS DOCUMENTATION

**Feature Name:** Website Visitor Analytics  
**Admin Route:** `/admin/analytics`  
**Access Tier:** Super Admin Only (`is_admin()`)  
**Timezone Baseline:** `Asia/Kolkata` (Indian Standard Time)

---

## 1. FEATURE OVERVIEW

The Website Visitor Analytics system provides administrators with verified, real-time telemetry on how travelers interact with the TravelOnBuddy platform. It operates under privacy-first design principles, strictly separating unique visitors from total page views without harvesting intrusive browser fingerprinting or raw IP addresses.

```mermaid
flowchart TD
    Browser[Browser / PWA Client] -->|SPA Route Transition| Tracker[useVisitorTracking Hook]
    Tracker --> Service[src/services/analyticsService.ts]
    Service -->|Insert Event| LocalCache[Client Telemetry Cache (5,000 max)]
    Service -->|PostgREST Insert| Supabase[(public.visitor_events)]
    Service -->|REST API POST| Express[(server/data/travel.db)]
    Admin[Admin User] -->|Opens /admin/analytics| Dashboard[AdminAnalyticsPage.tsx]
    Dashboard --> Service
```

---

## 2. METRIC DEFINITIONS & CALCULATION RULES

1. **Unique Visitors:** Distinct first-party anonymous tokens (`tob_visitor_id`) active within the selected calendar window.
2. **Page Views:** Total count of valid route change events recorded.
3. **Registered Users Who Visited:** Distinct authenticated traveler accounts (`user_id`) who performed actions during the period.
4. **Today's Visitors:** Count of unique visitors whose event timestamps fall within the current day (00:00:00 to 23:59:59 IST).
5. **This Week's Visitors:** Unique visitors across the rolling 7-day calendar window.
6. **This Month's Visitors:** Unique visitors across the rolling 30-day window.

---

## 3. ADMIN DASHBOARD SPECIFICATION (`/admin/analytics`)

The dashboard is structured into three responsive visual tiers:

### Tier 1: Main Metric Cards
* **Today's Visitors:** Real-time count with daily delta comparison (% vs. yesterday).
* **Today's Page Views:** Total views with views-per-visitor ratio.
* **This Week's Visitors:** 7-day rolling unique count with week-over-week delta.
* **This Month's Visitors:** 30-day rolling unique count with month-over-month delta.
* **Total Unique Visitors:** All-time distinct visitor footprint.
* **Registered Users:** Total authenticated travelers active.

### Tier 2: Interactive Periodic Charts
* **Daily Report:** 24-hour bar chart displaying activity hour by hour (00:00 to 23:00) with date picker.
* **Weekly Report:** 7-day comparison bar chart (Monday through Sunday).
* **Monthly Report:** 30-day trend chart with tooltips.

### Tier 3: Top Routes & Telemetry Hygiene
* Real-time ranking of the most visited pages (e.g., `/`, `/destinations`, `/buddies`, `/events`, `/booking`).
* Privacy compliance indicator (GDPR / DPDP alignment).

---

## 4. DATABASE INTEGRATION

### PostgreSQL Table (`public.visitor_events`)
```sql
CREATE TABLE public.visitor_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  visitor_id TEXT NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  user_role TEXT DEFAULT 'anonymous',
  page_path TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'PAGE_VIEW',
  session_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

### SQLite Table (`visitor_events` in `server/data/travel.db`)
```sql
CREATE TABLE visitor_events (
  id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  user_id TEXT,
  user_role TEXT DEFAULT 'anonymous',
  page_path TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'PAGE_VIEW',
  session_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

---

## 5. ACCESS CONTROL & PRIVACY SAFEGUARDS

* **RLS Protection:** The `visitor_events` table permits public `INSERT` but strictly restricts `SELECT` to verified administrators (`is_admin()`).
* **Route Guard:** Frontend access to `/admin/analytics` requires active admin authentication and identity verification.
* **No IP Tracking:** Zero raw IP addresses or sensitive browser device fingerprints are stored.
