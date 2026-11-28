# TRAVELONBUDDY — VERIFIED DATABASE SCHEMA SPECIFICATION

**Database Engine:** PostgreSQL 15 (Supabase Cloud Architecture)  
**Schema Definition Source:** `supabase/migrations/20261124_001_initial_schema.sql` & `20261129_002_security_hardening.sql`  
**Total Entities:** 15 Relational Tables  
**Row Level Security (RLS):** Enabled on 100% of tables

---

## 1. ENTITY-RELATIONSHIP DIAGRAM (MERMAID)

```mermaid
erDiagram
    PROFILES ||--o{ BOOKINGS : "places"
    PROFILES ||--o{ TRAVEL_BUDDIES : "profile of"
    PROFILES ||--o{ SUPPORT_TICKETS : "submits"
    PROFILES ||--o{ NOTIFICATIONS : "receives"
    PROFILES ||--o{ SAVED_ITEMS : "saves"
    TRAVEL_BUDDIES ||--o{ BOOKINGS : "assigned to"
    TRAVEL_BUDDIES ||--o{ BUDDY_SERVICES : "offers"
    TRAVEL_BUDDIES ||--o{ BUDDY_DOCUMENTS : "submits KYC"
    TRAVEL_BUDDIES ||--o{ REVIEWS : "reviewed in"
    BOOKINGS ||--o{ EMAIL_AUDIT_LOGS : "triggers audit"

    PROFILES {
        UUID id PK "auth.users FK"
        TEXT name
        TEXT email UK
        TEXT role "traveler | buddy | admin"
        TEXT title
        TEXT avatar_url
        TEXT phone
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    TRAVEL_BUDDIES {
        TEXT id PK
        UUID user_id FK "profiles(id)"
        TEXT name
        TEXT title
        TEXT avatar
        TEXT bio
        TEXT[] languages
        TEXT[] expertise
        INTEGER experience_years
        NUMERIC rating_demo
        INTEGER total_trips_demo
        TEXT status "Approved | Under Review | Rejected"
        TEXT gender "Male | Female | Other"
        NUMERIC hourly_rate
        NUMERIC half_day_rate
        NUMERIC full_day_rate
        NUMERIC multi_day_daily_rate
        INTEGER max_group_size
        TIMESTAMPTZ created_at
    }

    BOOKINGS {
        TEXT id PK
        TEXT booking_ref UK
        UUID user_id FK "profiles(id)"
        TEXT destination
        DATE start_date
        DATE end_date
        TEXT start_time
        BOOLEAN is_multi_day
        TEXT category "HOURLY | HALF_DAY | FULL_DAY"
        INTEGER traveler_count
        TEXT traveler_name
        TEXT traveler_email
        TEXT traveler_phone
        TEXT status
        TEXT payment_status "Pending | Successful | Failed"
        TEXT assigned_buddy_id FK "travel_buddies(id)"
        JSONB price_breakdown
        JSONB timeline
        TIMESTAMPTZ created_at
    }

    DESTINATIONS {
        TEXT id PK
        TEXT name
        TEXT hindi_name
        TEXT category
        TEXT description
        TEXT cover_image
        TEXT[] gallery
        TEXT location
        BOOLEAN is_featured
        TIMESTAMPTZ created_at
    }

    TRAVEL_PACKAGES {
        TEXT id PK
        TEXT title_en
        TEXT title_hi
        TEXT city "Varanasi | Jaipur"
        TEXT category
        TEXT duration
        NUMERIC price
        INTEGER max_party_size
        TEXT status "Published | Draft"
        TIMESTAMPTZ created_at
    }

    BUDDY_SERVICES {
        TEXT id PK
        TEXT buddy_id FK "travel_buddies(id)"
        TEXT name
        TEXT city
        TEXT description
        TEXT duration
        INTEGER capacity
        NUMERIC rate
        TEXT status "Active | Under Review | Inactive"
        TIMESTAMPTZ created_at
    }

    BUDDY_DOCUMENTS {
        TEXT id PK
        TEXT buddy_id FK "travel_buddies(id)"
        TEXT doc_type
        TEXT doc_number "Masked"
        TEXT status "Approved | Under Review | Rejected"
        TIMESTAMPTZ uploaded_at
        TEXT rejection_reason
    }

    REVIEWS {
        TEXT id PK
        TEXT booking_ref
        TEXT buddy_id FK "travel_buddies(id)"
        TEXT traveler_name
        TEXT city
        INTEGER rating "1 to 5"
        TEXT comment
        TEXT date
        TEXT status "Published | Flagged | Hidden"
        TIMESTAMPTZ created_at
    }

    ENQUIRIES {
        TEXT id PK
        TEXT name
        TEXT email
        TEXT phone
        TEXT subject
        TEXT message
        TEXT status "New | In Progress | Resolved"
        TIMESTAMPTZ created_at
    }

    SUPPORT_TICKETS {
        TEXT id PK
        TEXT ticket_ref UK
        UUID user_id FK "profiles(id)"
        TEXT user_email
        TEXT subject
        TEXT category
        TEXT message
        TEXT priority "Low | Normal | Urgent"
        TEXT status "Open | In Review | Resolved | Closed"
        TIMESTAMPTZ created_at
    }

    NOTIFICATIONS {
        TEXT id PK
        UUID user_id FK "profiles(id)"
        TEXT title_en
        TEXT message_en
        TEXT type
        BOOLEAN read
        TEXT link
        TIMESTAMPTZ created_at
    }

    SAVED_ITEMS {
        UUID id PK
        UUID user_id FK "profiles(id)"
        TEXT item_type "buddy | destination | experience | package"
        TEXT item_id
        TIMESTAMPTZ created_at
    }

    EVENTS {
        TEXT id PK
        TEXT slug UK
        TEXT title_en
        TEXT title_hi
        TEXT city "Varanasi | Jaipur"
        DATE start_date
        DATE end_date
        TEXT status "Published | Draft | Archived"
        TEXT lifecycle_status "UPCOMING | ONGOING | COMPLETED | CANCELLED"
        TEXT venue_en
        TEXT description_en
        TEXT cover_image
        DATE last_verified_at
        TIMESTAMPTZ created_at
    }

    EVENT_SYNC_LOGS {
        TEXT id PK
        TIMESTAMPTZ timestamp
        TEXT source_id
        TEXT source_name
        TEXT status "SUCCESS | FAILED | PARTIAL | SKIPPED"
        INTEGER events_analyzed
        INTEGER events_updated
        INTEGER events_added
        TEXT details
    }

    EMAIL_AUDIT_LOGS {
        TEXT id PK
        TEXT booking_id
        TEXT booking_ref
        TEXT recipient_email
        TEXT recipient_name
        TEXT assigned_buddy_id
        TEXT notification_type
        INTEGER delivery_attempt
        TEXT provider
        TEXT email_status
        TIMESTAMPTZ sent_timestamp
        TEXT subject
    }
```

---

## 2. DETAILED TABLE DEFINITIONS

### 1. `public.profiles`
* **Purpose:** User profile registry linked directly to Supabase Authentication (`auth.users`).
* **Columns:**
  * `id` (`UUID`, Primary Key, `REFERENCES auth.users(id) ON DELETE CASCADE`)
  * `name` (`TEXT`, NOT NULL)
  * `email` (`TEXT`, NOT NULL, UNIQUE)
  * `role` (`TEXT`, NOT NULL, CHECK `role IN ('traveler', 'buddy', 'admin')`, DEFAULT `'traveler'`)
  * `title` (`TEXT`, DEFAULT `'Explorer'`)
  * `avatar_url` (`TEXT`, NULL)
  * `phone` (`TEXT`, NULL)
  * `created_at` (`TIMESTAMPTZ`, DEFAULT `now()`)
  * `updated_at` (`TIMESTAMPTZ`, DEFAULT `now()`)
* **Indexes:** `idx_profiles_role`, `idx_profiles_email`
* **Trigger:** `trg_check_profile_role_security` (prevents self-escalation to `admin`).

### 2. `public.travel_buddies`
* **Purpose:** Certified local travel companions and heritage guide directory.
* **Columns:**
  * `id` (`TEXT`, Primary Key)
  * `user_id` (`UUID`, NULL, `REFERENCES public.profiles(id) ON DELETE SET NULL`)
  * `name` (`TEXT`, NOT NULL)
  * `title` (`TEXT`, NOT NULL)
  * `avatar` (`TEXT`, NOT NULL)
  * `bio` (`TEXT`, NOT NULL)
  * `languages` (`TEXT[]`, NOT NULL, DEFAULT `'{}'`)
  * `expertise` (`TEXT[]`, NOT NULL, DEFAULT `'{}'`)
  * `experience_years` (`INTEGER`, NOT NULL, DEFAULT 1)
  * `rating_demo` (`NUMERIC(3,2)`, NOT NULL, DEFAULT 5.0)
  * `total_trips_demo` (`INTEGER`, NOT NULL, DEFAULT 0)
  * `status` (`TEXT`, NOT NULL, CHECK `status IN ('Application Submitted', 'Under Review', 'Additional Details Required', 'Approved', 'Rejected', 'Suspended')`)
  * `gender` (`TEXT`, NOT NULL, CHECK `gender IN ('Male', 'Female', 'Other')`)
  * `hourly_rate` (`NUMERIC(10,2)`, NOT NULL, DEFAULT 500)
  * `half_day_rate` (`NUMERIC(10,2)`, NOT NULL, DEFAULT 1800)
  * `full_day_rate` (`NUMERIC(10,2)`, NOT NULL, DEFAULT 3200)
  * `multi_day_daily_rate` (`NUMERIC(10,2)`, NOT NULL, DEFAULT 2900)
  * `max_group_size` (`INTEGER`, NOT NULL, DEFAULT 6)
  * `allow_whatsapp_contact` (`BOOLEAN`, NOT NULL, DEFAULT true)
  * `allow_email_share` (`BOOLEAN`, NOT NULL, DEFAULT true)
  * `created_at` (`TIMESTAMPTZ`, DEFAULT `now()`)
* **Indexes:** `idx_travel_buddies_status`, `idx_travel_buddies_native`

### 3. `public.bookings`
* **Purpose:** Traveler companion booking requests, scheduling, and escrow state.
* **Columns:**
  * `id` (`TEXT`, Primary Key)
  * `booking_ref` (`TEXT`, NOT NULL, UNIQUE)
  * `user_id` (`UUID`, NULL, `REFERENCES public.profiles(id) ON DELETE SET NULL`)
  * `destination` (`TEXT`, NOT NULL)
  * `start_date` (`DATE`, NOT NULL)
  * `end_date` (`DATE`, NOT NULL)
  * `start_time` (`TEXT`, NULL)
  * `is_multi_day` (`BOOLEAN`, NOT NULL, DEFAULT false)
  * `category` (`TEXT`, NOT NULL, CHECK `category IN ('HOURLY', 'HALF_DAY', 'FULL_DAY')`)
  * `duration_text` (`TEXT`, NOT NULL)
  * `traveler_count` (`INTEGER`, NOT NULL, DEFAULT 1)
  * `traveler_name` (`TEXT`, NOT NULL)
  * `traveler_email` (`TEXT`, NOT NULL)
  * `traveler_phone` (`TEXT`, NOT NULL)
  * `pickup_location` (`TEXT`, NOT NULL)
  * `preferred_language` (`TEXT`, NOT NULL)
  * `status` (`TEXT`, NOT NULL, CHECK `status IN ('Request Submitted', 'Under Review', 'Buddy Assignment Proposed', 'Buddy Accepted', 'Booking Confirmed', 'Trip In Progress', 'Trip Completed', 'Cancelled', 'Assignment Declined')`)
  * `payment_status` (`TEXT`, NOT NULL, CHECK `payment_status IN ('Pending', 'Successful', 'Failed', 'Refunded')`)
  * `assigned_buddy_id` (`TEXT`, NULL, `REFERENCES public.travel_buddies(id) ON DELETE SET NULL`)
  * `price_breakdown` (`JSONB`, NULL)
  * `timeline` (`JSONB`, NOT NULL, DEFAULT `'[]'`)
  * `created_at` (`TIMESTAMPTZ`, DEFAULT `now()`)
* **Indexes:** `idx_bookings_user_id`, `idx_bookings_status`, `idx_bookings_assigned_buddy`, `idx_bookings_dates`

### 4. `public.destinations`
* **Purpose:** Verified cultural destination catalog strictly filtered to Varanasi and Jaipur.
* **Columns:**
  * `id` (`TEXT`, Primary Key)
  * `name` (`TEXT`, NOT NULL)
  * `hindi_name` (`TEXT`, NULL)
  * `category` (`TEXT`, NOT NULL)
  * `description` (`TEXT`, NOT NULL)
  * `cover_image` (`TEXT`, NOT NULL)
  * `location` (`TEXT`, NOT NULL)
  * `is_featured` (`BOOLEAN`, NOT NULL, DEFAULT false)
  * `created_at` (`TIMESTAMPTZ`, DEFAULT `now()`)

### 5. `public.travel_packages`
* **Purpose:** Curated spiritual and heritage excursion packages.
* **Columns:**
  * `id` (`TEXT`, Primary Key)
  * `title_en` (`TEXT`, NOT NULL)
  * `title_hi` (`TEXT`, NULL)
  * `city` (`TEXT`, NOT NULL, CHECK `city IN ('Varanasi', 'Jaipur')`)
  * `category` (`TEXT`, NOT NULL)
  * `duration` (`TEXT`, NOT NULL)
  * `price` (`NUMERIC(10,2)`, NOT NULL)
  * `max_party_size` (`INTEGER`, NOT NULL, DEFAULT 6)
  * `status` (`TEXT`, NOT NULL, CHECK `status IN ('Published', 'Draft')`)
  * `created_at` (`TIMESTAMPTZ`, DEFAULT `now()`)

### 6. `public.buddy_services`
* **Purpose:** Individual customized companion offerings and specialized walking tour rates.
* **Columns:** `id`, `buddy_id` (FK), `name`, `city`, `description`, `duration`, `capacity`, `rate`, `status`.

### 7. `public.buddy_documents`
* **Purpose:** Companion KYC verification records (Aadhaar, Passport, Police Clearance).
* **Columns:** `id`, `buddy_id` (FK), `doc_type`, `doc_number` (Masked), `status`, `uploaded_at`, `rejection_reason`.

### 8. `public.reviews`
* **Purpose:** Verified traveler feedback and 1-to-5 star ratings.
* **Columns:** `id`, `booking_ref`, `buddy_id` (FK), `traveler_name`, `city`, `rating`, `comment`, `date`, `status`.

### 9. `public.enquiries`
* **Purpose:** Public contact inquiries and customized senior-citizen trip requests.
* **Columns:** `id`, `name`, `email`, `phone`, `subject`, `message`, `status`, `created_at`.

### 10. `public.support_tickets`
* **Purpose:** In-app authenticated customer support ticket tracking.
* **Columns:** `id`, `ticket_ref` (UK), `user_id` (FK), `user_email`, `subject`, `category`, `message`, `priority`, `status`, `created_at`.

### 11. `public.notifications`
* **Purpose:** Real-time push and in-app traveler/buddy notifications.
* **Columns:** `id`, `user_id` (FK), `title_en`, `title_hi`, `message_en`, `message_hi`, `type`, `read`, `link`, `created_at`.

### 12. `public.saved_items`
* **Purpose:** User wishlist and bookmarks for buddies, destinations, and packages.
* **Columns:** `id` (UUID PK), `user_id` (FK), `item_type`, `item_id`, `created_at`. Constraint: `UNIQUE(user_id, item_type, item_id)`.

### 13. `public.events`
* **Purpose:** Official Varanasi & Jaipur cultural, spiritual, and festival registry.
* **Columns:** `id`, `slug` (UK), `title_en`, `title_hi`, `city`, `category`, `start_date`, `end_date`, `status`, `lifecycle_status`, `venue_en`, `description_en`, `cover_image`, `organizer`, `last_verified_at`.

### 14. `public.event_sync_logs`
* **Purpose:** Audit logs for external tourism board and cultural calendar sync tasks.
* **Columns:** `id`, `timestamp`, `source_id`, `source_name`, `status`, `events_analyzed`, `events_updated`, `events_added`, `details`.

### 15. `public.email_audit_logs`
* **Purpose:** Immutable audit trail for automated companion contact email dispatches with idempotency tracking.
* **Columns:** `id`, `booking_id`, `booking_ref`, `recipient_email`, `recipient_name`, `assigned_buddy_id`, `notification_type`, `delivery_attempt`, `provider`, `email_status`, `sent_timestamp`, `subject`, `error`.
