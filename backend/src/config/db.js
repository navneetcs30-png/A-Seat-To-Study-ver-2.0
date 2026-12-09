import Database from 'better-sqlite3';
import path from 'path';

// Store database inside workspace
const dbPath = path.resolve(process.cwd(), 'database.sqlite');
console.log('[DB] Connecting to database at:', dbPath);

const db = new Database(dbPath);

// Enable foreign keys and WAL mode for high performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  const schema = `
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      registration_number TEXT UNIQUE,
      phone_number TEXT,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      password_hash TEXT,
      role TEXT NOT NULL CHECK(role IN ('student', 'admin')),
      department TEXT DEFAULT 'Computer Science & Engineering',
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS buildings (
      building_id INTEGER PRIMARY KEY AUTOINCREMENT,
      building_number INTEGER UNIQUE NOT NULL,
      name TEXT NOT NULL,
      total_floors INTEGER NOT NULL DEFAULT 6,
      description TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS floors (
      floor_id INTEGER PRIMARY KEY AUTOINCREMENT,
      building_id INTEGER NOT NULL REFERENCES buildings(building_id) ON DELETE CASCADE,
      floor_number INTEGER NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(building_id, floor_number)
    );

    CREATE TABLE IF NOT EXISTS classrooms (
      classroom_id INTEGER PRIMARY KEY AUTOINCREMENT,
      floor_id INTEGER NOT NULL REFERENCES floors(floor_id) ON DELETE CASCADE,
      room_number TEXT NOT NULL,
      display_name TEXT NOT NULL,
      seating_capacity INTEGER NOT NULL DEFAULT 60,
      room_type TEXT DEFAULT 'Lecture Hall',
      facilities TEXT DEFAULT 'Projector, AC, Power Plugs, Wi-Fi',
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(floor_id, room_number)
    );

    CREATE TABLE IF NOT EXISTS classroom_schedules (
      schedule_id INTEGER PRIMARY KEY AUTOINCREMENT,
      classroom_id INTEGER NOT NULL REFERENCES classrooms(classroom_id) ON DELETE CASCADE,
      schedule_date TEXT NOT NULL, -- YYYY-MM-DD
      start_time TEXT NOT NULL,    -- HH:MM (24-hour)
      end_time TEXT NOT NULL,      -- HH:MM (24-hour)
      status TEXT NOT NULL CHECK(status IN ('Vacant', 'Occupied')),
      title TEXT,                  -- e.g. "CSE320 - Operating Systems" or "Open Study Period"
      course_code TEXT,
      faculty_name TEXT,
      updated_by INTEGER REFERENCES users(user_id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS otp_verifications (
      verification_id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone_number TEXT NOT NULL,
      registration_number TEXT,
      otp_code TEXT NOT NULL,
      expiry_time DATETIME NOT NULL,
      verification_status TEXT DEFAULT 'PENDING' CHECK(verification_status IN ('PENDING', 'VERIFIED', 'EXPIRED')),
      attempts INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS library_sections (
      section_id INTEGER PRIMARY KEY AUTOINCREMENT,
      building_name TEXT DEFAULT 'Central Library (Block 34-35 Complex)',
      name TEXT NOT NULL,
      floor_level TEXT NOT NULL,
      total_seats INTEGER NOT NULL DEFAULT 120,
      current_occupied INTEGER DEFAULT 0,
      status TEXT DEFAULT 'ACTIVE',
      open_time TEXT DEFAULT '08:00 AM',
      close_time TEXT DEFAULT '11:00 PM',
      description TEXT,
      has_ac INTEGER DEFAULT 1,
      has_wifi INTEGER DEFAULT 1,
      has_quiet_zone INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS student_favorites (
      favorite_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      classroom_id INTEGER NOT NULL REFERENCES classrooms(classroom_id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, classroom_id)
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      setting_key TEXT PRIMARY KEY,
      setting_value TEXT NOT NULL,
      description TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS seat_reservations (
      reservation_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      classroom_id INTEGER NOT NULL REFERENCES classrooms(classroom_id) ON DELETE CASCADE,
      reservation_date TEXT NOT NULL, -- YYYY-MM-DD
      start_time TEXT NOT NULL,        -- HH:MM
      end_time TEXT NOT NULL,          -- HH:MM
      duration_minutes INTEGER NOT NULL,
      purpose TEXT,
      seat_number TEXT DEFAULT 'Open Seat',
      status TEXT DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED')),
      admin_remarks TEXT,
      reviewed_by INTEGER REFERENCES users(user_id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_schedules_class_date ON classroom_schedules(classroom_id, schedule_date);
    CREATE INDEX IF NOT EXISTS idx_classrooms_floor ON classrooms(floor_id);
    CREATE INDEX IF NOT EXISTS idx_floors_building ON floors(building_id);
    CREATE INDEX IF NOT EXISTS idx_reservations_user ON seat_reservations(user_id);
    CREATE INDEX IF NOT EXISTS idx_reservations_room_date ON seat_reservations(classroom_id, reservation_date);
  `;

  db.exec(schema);

  // Safely migrate existing users table to support Firebase Google Authentication
  const userCols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
  if (!userCols.includes('firebase_uid')) {
    db.exec('ALTER TABLE users ADD COLUMN firebase_uid TEXT');
  }
  if (!userCols.includes('photo_url')) {
    db.exec('ALTER TABLE users ADD COLUMN photo_url TEXT');
  }
  if (!userCols.includes('auth_provider')) {
    db.exec("ALTER TABLE users ADD COLUMN auth_provider TEXT DEFAULT 'otp'");
  }
  if (!userCols.includes('username')) {
    db.exec('ALTER TABLE users ADD COLUMN username TEXT');
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_firebase_uid ON users(firebase_uid) WHERE firebase_uid IS NOT NULL');
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users(LOWER(username)) WHERE username IS NOT NULL');

  // Seed default settings if not already present
  const defaultMaxMinutes = db.prepare('SELECT setting_value FROM system_settings WHERE setting_key = ?').get('max_reservation_minutes');
  if (!defaultMaxMinutes) {
    db.prepare(`
      INSERT INTO system_settings (setting_key, setting_value, description)
      VALUES (?, ?, ?)
    `).run('max_reservation_minutes', '120', 'Maximum allowed duration for student study seat reservations (in minutes)');
  }

  console.log('[DB] Database tables initialized successfully.');
}

export default db;
