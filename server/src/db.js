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

export const dbPath = path.join(dataDir, 'travel.db');

export const db = new DatabaseSync(dbPath);

// Enable WAL mode & foreign keys for high-performance and data integrity
db.exec('PRAGMA journal_mode = WAL;');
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
      title TEXT NOT NULL,
      city TEXT NOT NULL CHECK(city IN ('Varanasi', 'Jaipur')),
      bio TEXT,
      hourly_rate REAL DEFAULT 500,
      rating REAL DEFAULT 5.0,
      total_trips INTEGER DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('Approved', 'Under Review', 'Suspended')) DEFAULT 'Under Review',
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
      applicant_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      city TEXT NOT NULL,
      experience_years INTEGER DEFAULT 1,
      doc_type TEXT NOT NULL,
      doc_number_masked TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Pending', 'Approved', 'Rejected')) DEFAULT 'Pending',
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

    -- Indexes for high-performance lookup
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_buddies_status ON buddies(status);
    CREATE INDEX IF NOT EXISTS idx_plan_requests_ref ON plan_requests(booking_ref);
    CREATE INDEX IF NOT EXISTS idx_visitor_events_created ON visitor_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_visitor_events_vid ON visitor_events(visitor_id);
    CREATE INDEX IF NOT EXISTS idx_visitor_events_path ON visitor_events(page_path);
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
