import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.resolve(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const dbPath = process.env.TRAVEL_DB_PATH || path.join(dataDir, 'travel.db');

export const db = new DatabaseSync(dbPath);

// Enable WAL mode, busy timeout & foreign keys for atomic concurrency and data integrity
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec('PRAGMA foreign_keys = ON;');

/**
 * Initialize all core TravelOnBuddy relational tables & indexes
 */
export function initDatabase() {
  db.exec(`
    -- 1. USERS
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'traveler', 'buddy', 'admin')) DEFAULT 'traveler',
      status TEXT NOT NULL CHECK(status IN ('active', 'suspended', 'pending')) DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 2. BUDDIES
    CREATE TABLE IF NOT EXISTS buddies (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      title TEXT NOT NULL,
      city TEXT NOT NULL CHECK(city IN ('Varanasi', 'Jaipur')),
      bio TEXT,
      avatar TEXT,
      gender TEXT DEFAULT 'Male',
      languages TEXT DEFAULT '["English","Hindi"]',
      places_covered TEXT DEFAULT '[]',
      availability TEXT DEFAULT 'Flexible',
      hourly_rate REAL DEFAULT 500,
      rating REAL DEFAULT 5.0,
      total_trips INTEGER DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('Approved', 'Under Review', 'Suspended', 'Rejected')) DEFAULT 'Under Review',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 3. STORIES
    CREATE TABLE IF NOT EXISTS stories (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      city TEXT NOT NULL CHECK(city IN ('Varanasi', 'Jaipur')),
      author_name TEXT NOT NULL,
      content TEXT NOT NULL,
      cover_image TEXT,
      status TEXT NOT NULL CHECK(status IN ('Published', 'Draft')) DEFAULT 'Published',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 4. BUDDY APPLICATIONS
    CREATE TABLE IF NOT EXISTS buddy_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      applicant_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      profile_photo_url TEXT,
      city TEXT NOT NULL CHECK(city IN ('Varanasi', 'Jaipur')),
      address TEXT NOT NULL DEFAULT '',
      date_of_birth TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT 'Male',
      languages TEXT NOT NULL DEFAULT '["English","Hindi"]',
      intro TEXT NOT NULL DEFAULT '',
      experience_years INTEGER DEFAULT 1,
      experience_summary TEXT NOT NULL DEFAULT '',
      places_to_guide TEXT NOT NULL DEFAULT '[]',
      availability TEXT NOT NULL DEFAULT 'Flexible',
      expected_hourly_rate REAL DEFAULT 500,
      doc_type TEXT NOT NULL,
      doc_number_masked TEXT NOT NULL DEFAULT 'VERIFIED-UPLOAD',
      doc_file_path TEXT,
      status TEXT NOT NULL CHECK(status IN ('Pending', 'Under Review', 'Approved', 'Rejected', 'Suspended')) DEFAULT 'Pending',
      rejection_reason TEXT,
      reviewed_by TEXT,
      reviewed_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 4B. BUDDY APPROVAL HISTORY
    CREATE TABLE IF NOT EXISTS buddy_approval_history (
      id TEXT PRIMARY KEY,
      application_id TEXT REFERENCES buddy_applications(id) ON DELETE CASCADE,
      buddy_id TEXT,
      previous_status TEXT,
      new_status TEXT NOT NULL,
      reason TEXT,
      actor_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 4C. USER NOTIFICATIONS
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_email TEXT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'system',
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 5. PLAN REQUESTS
    CREATE TABLE IF NOT EXISTS plan_requests (
      id TEXT PRIMARY KEY,
      booking_ref TEXT NOT NULL UNIQUE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      destination TEXT NOT NULL,
      traveler_name TEXT NOT NULL,
      traveler_email TEXT NOT NULL,
      traveler_phone TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Pending', 'Confirmed', 'Completed', 'Cancelled')) DEFAULT 'Pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 6. HERO SLIDES
    CREATE TABLE IF NOT EXISTS hero_slides (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT,
      city TEXT NOT NULL CHECK(city IN ('Varanasi', 'Jaipur')),
      image_url TEXT NOT NULL,
      display_order INTEGER DEFAULT 1,
      is_active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 7. FOOD CATEGORIES
    CREATE TABLE IF NOT EXISTS food_categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL CHECK(city IN ('Varanasi', 'Jaipur')),
      display_order INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 8. FOOD LOCALITIES
    CREATE TABLE IF NOT EXISTS food_localities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL CHECK(city IN ('Varanasi', 'Jaipur')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 9. FOOD SHOPS
    CREATE TABLE IF NOT EXISTS food_shops (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      locality_id TEXT REFERENCES food_localities(id) ON DELETE CASCADE,
      city TEXT NOT NULL CHECK(city IN ('Varanasi', 'Jaipur')),
      specialty TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 10. FOOD MENU ITEMS
    CREATE TABLE IF NOT EXISTS food_menu_items (
      id TEXT PRIMARY KEY,
      shop_id TEXT REFERENCES food_shops(id) ON DELETE CASCADE,
      category_id TEXT REFERENCES food_categories(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      is_vegetarian INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 11. VISITOR EVENTS (Website Analytics Telemetry)
    CREATE TABLE IF NOT EXISTS visitor_events (
      id TEXT PRIMARY KEY,
      visitor_id TEXT NOT NULL,
      user_id TEXT,
      user_role TEXT DEFAULT 'anonymous',
      page_path TEXT NOT NULL,
      event_type TEXT NOT NULL DEFAULT 'PAGE_VIEW',
      session_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 12. AUTH SECURITY SETTINGS (Configurable Admin Rate Limiting Policy)
    CREATE TABLE IF NOT EXISTS auth_security_settings (
      id TEXT PRIMARY KEY DEFAULT 'default',
      enabled INTEGER NOT NULL DEFAULT 1,
      max_failed_attempts INTEGER NOT NULL DEFAULT 5,
      lockout_duration_minutes INTEGER NOT NULL DEFAULT 15,
      window_minutes INTEGER NOT NULL DEFAULT 15,
      registration_limit_per_hour INTEGER NOT NULL DEFAULT 5,
      forgot_password_limit_per_hour INTEGER NOT NULL DEFAULT 3,
      otp_gen_limit_per_10m INTEGER NOT NULL DEFAULT 3,
      otp_verify_limit_per_10m INTEGER NOT NULL DEFAULT 5,
      resend_verify_limit_per_15m INTEGER NOT NULL DEFAULT 3,
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    INSERT OR IGNORE INTO auth_security_settings (id) VALUES ('default');

    -- 13. AUTH RATE LIMITS (Persistent Atomic Counters & Lockouts)
    CREATE TABLE IF NOT EXISTS auth_rate_limits (
      bucket_key TEXT PRIMARY KEY,
      scope TEXT NOT NULL,
      identifier_masked TEXT NOT NULL,
      ip_address TEXT,
      attempt_count INTEGER NOT NULL DEFAULT 0,
      window_start_ms INTEGER NOT NULL,
      locked_until_ms INTEGER NOT NULL DEFAULT 0,
      lock_reason TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 14. AUTH SECURITY LOGS (Tamper-resistant Security Audit Trail)
    CREATE TABLE IF NOT EXISTS auth_security_logs (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      event_type TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      account_masked TEXT NOT NULL,
      attempt_count INTEGER NOT NULL DEFAULT 0,
      lockout_minutes INTEGER NOT NULL DEFAULT 0,
      reason TEXT,
      actor_id TEXT
    );

    -- 15. AUTH OTPS (Hashed One-Time Passcodes with Expiry)
    CREATE TABLE IF NOT EXISTS auth_otps (
      id TEXT PRIMARY KEY,
      email_hash TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      purpose TEXT NOT NULL DEFAULT 'verify',
      expires_at_ms INTEGER NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 16. WEBSITE IMAGES (Centralized Image Management Mappings)
    CREATE TABLE IF NOT EXISTS website_images (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      section TEXT NOT NULL,
      url TEXT NOT NULL,
      previous_url TEXT,
      source_type TEXT NOT NULL CHECK(source_type IN ('default', 'upload', 'external_url')) DEFAULT 'default',
      alt_text TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      object_position TEXT NOT NULL DEFAULT 'center center',
      object_fit TEXT NOT NULL CHECK(object_fit IN ('cover', 'contain')) DEFAULT 'cover',
      brightness REAL NOT NULL DEFAULT 1.0,
      overlay_opacity REAL NOT NULL DEFAULT 0.55,
      is_hero INTEGER NOT NULL DEFAULT 0,
      usage_paths TEXT NOT NULL DEFAULT '[]',
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 17. IMAGE AUDIT LOGS (Tracks every Admin image modification)
    CREATE TABLE IF NOT EXISTS image_audit_logs (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      image_id TEXT NOT NULL,
      previous_url TEXT,
      new_url TEXT NOT NULL,
      action_type TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 18. SEO PAGES (Centralized On-Page SEO Configuration)
    CREATE TABLE IF NOT EXISTS seo_pages (
      id TEXT PRIMARY KEY,
      route_path TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL,
      page_type TEXT NOT NULL DEFAULT 'core',
      title_en TEXT NOT NULL,
      title_hi TEXT DEFAULT '',
      description_en TEXT NOT NULL,
      description_hi TEXT DEFAULT '',
      focus_keyword TEXT DEFAULT '',
      secondary_keywords TEXT DEFAULT '',
      canonical_url TEXT NOT NULL,
      og_title TEXT DEFAULT '',
      og_description TEXT DEFAULT '',
      og_image TEXT DEFAULT '',
      image_alt TEXT DEFAULT '',
      robots_directive TEXT NOT NULL DEFAULT 'index,follow',
      schema_type TEXT NOT NULL DEFAULT 'WebPage',
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 19. SEO SETTINGS (Search Console, GA4, GTM, Canonical Base)
    CREATE TABLE IF NOT EXISTS seo_settings (
      id TEXT PRIMARY KEY DEFAULT 'default',
      site_url TEXT NOT NULL DEFAULT 'https://travelonbuddy.com',
      ga4_measurement_id TEXT DEFAULT '',
      gtm_id TEXT DEFAULT '',
      gsc_verification_code TEXT DEFAULT '',
      last_audit_at TEXT,
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    INSERT OR IGNORE INTO seo_settings (id) VALUES ('default');

    -- Indexes for high-performance lookup
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_buddies_status ON buddies(status);
    CREATE INDEX IF NOT EXISTS idx_plan_requests_ref ON plan_requests(booking_ref);
    CREATE INDEX IF NOT EXISTS idx_visitor_events_created ON visitor_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_visitor_events_vid ON visitor_events(visitor_id);
    CREATE INDEX IF NOT EXISTS idx_visitor_events_path ON visitor_events(page_path);
    CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_scope ON auth_rate_limits(scope);
    CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_locked ON auth_rate_limits(locked_until_ms);
    CREATE INDEX IF NOT EXISTS idx_auth_security_logs_created ON auth_security_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_auth_security_logs_event ON auth_security_logs(event_type);
    CREATE INDEX IF NOT EXISTS idx_auth_otps_email ON auth_otps(email_hash);
    CREATE INDEX IF NOT EXISTS idx_website_images_section ON website_images(section);
    CREATE INDEX IF NOT EXISTS idx_image_audit_logs_created ON image_audit_logs(created_at);
  `);

  // Seed default admin account if table is empty
  const countStmt = db.prepare('SELECT COUNT(*) as count FROM users');
  const userCount = countStmt.get().count;

  if (userCount === 0) {
    const insertAdmin = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    // Use ADMIN_INITIAL_PASSWORD env var or generate an unguessable random bootstrap secret
    const adminPass = process.env.ADMIN_INITIAL_PASSWORD || crypto.randomBytes(24).toString('hex');
    const salt = crypto.randomBytes(16).toString('hex');
    const derivedKey = crypto.scryptSync(adminPass, salt, 64).toString('hex');
    const storedHash = `scrypt:${salt}:${derivedKey}`;

    insertAdmin.run(
      'user-admin-1',
      'System Operations Director',
      'admin@travelonbuddy.com',
      storedHash,
      'admin',
      'active'
    );
  }
}
