import '../config/env.js';
import db, { initDatabase } from '../config/db.js';
import { createNeonMigrationPool, getNeonConfiguredServices } from '../config/neon.js';

export const NEON_TABLES = [
  'users',
  'buildings',
  'floors',
  'classrooms',
  'classroom_schedules',
  'library_sections',
  'student_favorites',
  'system_settings',
  'seat_reservations',
  'otp_verifications',
];

const SEQUENCE_RESETS = [
  { table: 'users', col: 'user_id' },
  { table: 'buildings', col: 'building_id' },
  { table: 'floors', col: 'floor_id' },
  { table: 'classrooms', col: 'classroom_id' },
  { table: 'classroom_schedules', col: 'schedule_id' },
  { table: 'library_sections', col: 'section_id' },
  { table: 'student_favorites', col: 'favorite_id' },
  { table: 'seat_reservations', col: 'reservation_id' },
  { table: 'otp_verifications', col: 'verification_id' },
];

/**
 * Lakebase Postgres schema for A Seat To Study.
 * Uses DATABASE_URL_UNPOOLED (direct connection) for DDL migrations per neon-postgres skill.
 * Every table declares a primary key (stable replica identity for Neon Realtime).
 */
export const NEON_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  user_id BIGSERIAL PRIMARY KEY,
  registration_number TEXT UNIQUE,
  phone_number TEXT,
  username TEXT,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('student', 'admin')),
  department TEXT DEFAULT 'Computer Science & Engineering',
  firebase_uid TEXT UNIQUE,
  photo_url TEXT,
  auth_provider TEXT DEFAULT 'otp',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_pg_users_username_lower
  ON users (LOWER(username))
  WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS buildings (
  building_id BIGSERIAL PRIMARY KEY,
  building_number INTEGER UNIQUE NOT NULL,
  name TEXT NOT NULL,
  total_floors INTEGER NOT NULL DEFAULT 6,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS floors (
  floor_id BIGSERIAL PRIMARY KEY,
  building_id BIGINT NOT NULL REFERENCES buildings(building_id) ON DELETE CASCADE,
  floor_number INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (building_id, floor_number)
);

CREATE TABLE IF NOT EXISTS classrooms (
  classroom_id BIGSERIAL PRIMARY KEY,
  floor_id BIGINT NOT NULL REFERENCES floors(floor_id) ON DELETE CASCADE,
  room_number TEXT NOT NULL,
  display_name TEXT NOT NULL,
  seating_capacity INTEGER NOT NULL DEFAULT 60,
  room_type TEXT DEFAULT 'Lecture Hall',
  facilities TEXT DEFAULT 'Projector, AC, Power Plugs, Wi-Fi',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (floor_id, room_number)
);

CREATE TABLE IF NOT EXISTS classroom_schedules (
  schedule_id BIGSERIAL PRIMARY KEY,
  classroom_id BIGINT NOT NULL REFERENCES classrooms(classroom_id) ON DELETE CASCADE,
  schedule_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Vacant', 'Occupied')),
  title TEXT,
  course_code TEXT,
  faculty_name TEXT,
  updated_by BIGINT REFERENCES users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS otp_verifications (
  verification_id BIGSERIAL PRIMARY KEY,
  phone_number TEXT NOT NULL,
  registration_number TEXT,
  otp_code TEXT NOT NULL,
  expiry_time TIMESTAMPTZ NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'EXPIRED')),
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS library_sections (
  section_id BIGSERIAL PRIMARY KEY,
  building_name TEXT DEFAULT 'Central Library (Block 34-35 Complex)',
  name TEXT NOT NULL,
  floor_level TEXT NOT NULL,
  total_seats INTEGER NOT NULL DEFAULT 120,
  current_occupied INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  open_time TEXT DEFAULT '08:00 AM',
  close_time TEXT DEFAULT '11:00 PM',
  description TEXT,
  has_ac BOOLEAN NOT NULL DEFAULT TRUE,
  has_wifi BOOLEAN NOT NULL DEFAULT TRUE,
  has_quiet_zone BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_favorites (
  favorite_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  classroom_id BIGINT NOT NULL REFERENCES classrooms(classroom_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, classroom_id)
);

CREATE TABLE IF NOT EXISTS system_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seat_reservations (
  reservation_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  classroom_id BIGINT NOT NULL REFERENCES classrooms(classroom_id) ON DELETE CASCADE,
  reservation_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  purpose TEXT,
  seat_number TEXT DEFAULT 'Open Seat',
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED')),
  admin_remarks TEXT,
  reviewed_by BIGINT REFERENCES users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pg_schedules_class_date ON classroom_schedules(classroom_id, schedule_date);
CREATE INDEX IF NOT EXISTS idx_pg_classrooms_floor ON classrooms(floor_id);
CREATE INDEX IF NOT EXISTS idx_pg_floors_building ON floors(building_id);
CREATE INDEX IF NOT EXISTS idx_pg_reservations_user ON seat_reservations(user_id);
CREATE INDEX IF NOT EXISTS idx_pg_reservations_room_date ON seat_reservations(classroom_id, reservation_date);
`;

function toTimestamp(val) {
  if (!val) return new Date().toISOString();
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function getLocalTableCount(tableName) {
  if (!NEON_TABLES.includes(tableName)) {
    throw new Error(`Unsupported table name: ${tableName}`);
  }
  const row = db.prepare(`SELECT COUNT(*) AS count FROM ${tableName}`).get();
  return Number(row?.count || 0);
}

/**
 * Create all 10 relational tables and indexes in Neon PostgreSQL.
 */
export async function migrateNeonSchema() {
  const { pool, isDirect } = createNeonMigrationPool();
  if (!pool) {
    throw new Error(
      'Neon Postgres connection string is not configured. Add DATABASE_URL and DATABASE_URL_UNPOOLED in Settings → Secrets (or run `neon deploy`).'
    );
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(NEON_SCHEMA_SQL);
    await client.query(
      `INSERT INTO system_settings (setting_key, setting_value, description)
       VALUES ($1, $2, $3)
       ON CONFLICT (setting_key) DO NOTHING`,
      [
        'max_reservation_minutes',
        '120',
        'Maximum allowed duration for student study seat reservations (in minutes)',
      ]
    );
    await client.query('COMMIT');
    console.log(`[NEON MIGRATE] Schema migrated successfully (${isDirect ? 'direct' : 'pooled'} connection).`);
    return { isDirect };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

/**
 * Helper to execute batched parameterized upserts cleanly inside a Postgres transaction.
 */
async function batchUpsert(client, rows, columns, sqlBuilder, batchSize = 200) {
  if (!rows.length) return 0;

  let processed = 0;
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const chunk = rows.slice(offset, offset + batchSize);
    const values = [];
    const tuples = [];

    for (const row of chunk) {
      const placeholders = [];
      for (const col of columns) {
        values.push(row[col]);
        placeholders.push(`$${values.length}`);
      }
      tuples.push(`(${placeholders.join(', ')})`);
    }

    const queryText = sqlBuilder(tuples.join(', '));
    await client.query(queryText, values);
    processed += chunk.length;
  }
  return processed;
}

/**
 * Ensure all 10 tables exist in Neon PostgreSQL and store all application data
 * (buildings, floors, classrooms, timetables/schedules, library sections, settings,
 * users, favorites, and reservations) transactionally using parameterized SQL.
 */
export async function syncSqliteToNeon() {
  initDatabase();
  const { pool, isDirect } = createNeonMigrationPool();
  if (!pool) {
    throw new Error(
      'Neon Postgres connection string is not configured. Add DATABASE_URL and DATABASE_URL_UNPOOLED in Settings → Secrets (or run `neon deploy`).'
    );
  }

  // Read snapshot from local SQLite database
  const users = db.prepare('SELECT * FROM users ORDER BY user_id ASC').all().map((u) => ({
    user_id: u.user_id,
    registration_number: u.registration_number || null,
    phone_number: u.phone_number || null,
    username: u.username || null,
    name: u.name,
    email: u.email || null,
    password_hash: u.password_hash || null,
    role: u.role,
    department: u.department || 'Computer Science & Engineering',
    firebase_uid: u.firebase_uid || null,
    photo_url: u.photo_url || null,
    auth_provider: u.auth_provider || 'otp',
    is_active: Boolean(u.is_active),
    created_at: toTimestamp(u.created_at),
  }));

  const buildings = db.prepare('SELECT * FROM buildings ORDER BY building_id ASC').all().map((b) => ({
    building_id: b.building_id,
    building_number: b.building_number,
    name: b.name,
    total_floors: b.total_floors,
    description: b.description || null,
    is_active: Boolean(b.is_active),
    created_at: toTimestamp(b.created_at),
  }));

  const floors = db.prepare('SELECT * FROM floors ORDER BY floor_id ASC').all().map((f) => ({
    floor_id: f.floor_id,
    building_id: f.building_id,
    floor_number: f.floor_number,
    is_active: Boolean(f.is_active),
    created_at: toTimestamp(f.created_at),
  }));

  const classrooms = db.prepare('SELECT * FROM classrooms ORDER BY classroom_id ASC').all().map((c) => ({
    classroom_id: c.classroom_id,
    floor_id: c.floor_id,
    room_number: c.room_number,
    display_name: c.display_name,
    seating_capacity: c.seating_capacity,
    room_type: c.room_type || 'Lecture Hall',
    facilities: c.facilities || 'Projector, AC, Power Plugs, Wi-Fi',
    is_active: Boolean(c.is_active),
    created_at: toTimestamp(c.created_at),
  }));

  const schedules = db.prepare('SELECT * FROM classroom_schedules ORDER BY schedule_id ASC').all().map((s) => ({
    schedule_id: s.schedule_id,
    classroom_id: s.classroom_id,
    schedule_date: s.schedule_date,
    start_time: s.start_time,
    end_time: s.end_time,
    status: s.status,
    title: s.title || null,
    course_code: s.course_code || null,
    faculty_name: s.faculty_name || null,
    updated_by: s.updated_by || null,
    created_at: toTimestamp(s.created_at),
    updated_at: toTimestamp(s.updated_at),
  }));

  const librarySections = db.prepare('SELECT * FROM library_sections ORDER BY section_id ASC').all().map((l) => ({
    section_id: l.section_id,
    building_name: l.building_name || 'Central Library (Block 34-35 Complex)',
    name: l.name,
    floor_level: l.floor_level,
    total_seats: l.total_seats,
    current_occupied: l.current_occupied || 0,
    status: l.status || 'ACTIVE',
    open_time: l.open_time || '08:00 AM',
    close_time: l.close_time || '11:00 PM',
    description: l.description || null,
    has_ac: Boolean(l.has_ac),
    has_wifi: Boolean(l.has_wifi),
    has_quiet_zone: Boolean(l.has_quiet_zone),
    created_at: toTimestamp(l.created_at),
  }));

  const settings = db.prepare('SELECT * FROM system_settings').all().map((s) => ({
    setting_key: s.setting_key,
    setting_value: s.setting_value,
    description: s.description || null,
    updated_at: toTimestamp(s.updated_at),
  }));

  const favorites = db.prepare('SELECT * FROM student_favorites ORDER BY favorite_id ASC').all().map((f) => ({
    favorite_id: f.favorite_id,
    user_id: f.user_id,
    classroom_id: f.classroom_id,
    created_at: toTimestamp(f.created_at),
  }));

  const reservations = db.prepare('SELECT * FROM seat_reservations ORDER BY reservation_id ASC').all().map((r) => ({
    reservation_id: r.reservation_id,
    user_id: r.user_id,
    classroom_id: r.classroom_id,
    reservation_date: r.reservation_date,
    start_time: r.start_time,
    end_time: r.end_time,
    duration_minutes: r.duration_minutes,
    purpose: r.purpose || null,
    seat_number: r.seat_number || 'Open Seat',
    status: r.status || 'PENDING',
    admin_remarks: r.admin_remarks || null,
    reviewed_by: r.reviewed_by || null,
    created_at: toTimestamp(r.created_at),
    updated_at: toTimestamp(r.updated_at),
  }));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(NEON_SCHEMA_SQL);

    const syncedCounts = {};

    syncedCounts.users = await batchUpsert(
      client,
      users,
      [
        'user_id', 'registration_number', 'phone_number', 'username', 'name',
        'email', 'password_hash', 'role', 'department', 'firebase_uid',
        'photo_url', 'auth_provider', 'is_active', 'created_at',
      ],
      (tuples) => `
        INSERT INTO users (
          user_id, registration_number, phone_number, username, name,
          email, password_hash, role, department, firebase_uid,
          photo_url, auth_provider, is_active, created_at
        ) VALUES ${tuples}
        ON CONFLICT (user_id) DO UPDATE SET
          registration_number = EXCLUDED.registration_number,
          phone_number = EXCLUDED.phone_number,
          username = EXCLUDED.username,
          name = EXCLUDED.name,
          email = EXCLUDED.email,
          password_hash = COALESCE(EXCLUDED.password_hash, users.password_hash),
          role = EXCLUDED.role,
          department = EXCLUDED.department,
          firebase_uid = EXCLUDED.firebase_uid,
          photo_url = EXCLUDED.photo_url,
          auth_provider = EXCLUDED.auth_provider,
          is_active = EXCLUDED.is_active
      `
    );

    syncedCounts.buildings = await batchUpsert(
      client,
      buildings,
      ['building_id', 'building_number', 'name', 'total_floors', 'description', 'is_active', 'created_at'],
      (tuples) => `
        INSERT INTO buildings (
          building_id, building_number, name, total_floors, description, is_active, created_at
        ) VALUES ${tuples}
        ON CONFLICT (building_id) DO UPDATE SET
          building_number = EXCLUDED.building_number,
          name = EXCLUDED.name,
          total_floors = EXCLUDED.total_floors,
          description = EXCLUDED.description,
          is_active = EXCLUDED.is_active
      `
    );

    syncedCounts.floors = await batchUpsert(
      client,
      floors,
      ['floor_id', 'building_id', 'floor_number', 'is_active', 'created_at'],
      (tuples) => `
        INSERT INTO floors (floor_id, building_id, floor_number, is_active, created_at)
        VALUES ${tuples}
        ON CONFLICT (floor_id) DO UPDATE SET
          building_id = EXCLUDED.building_id,
          floor_number = EXCLUDED.floor_number,
          is_active = EXCLUDED.is_active
      `
    );

    syncedCounts.classrooms = await batchUpsert(
      client,
      classrooms,
      [
        'classroom_id', 'floor_id', 'room_number', 'display_name',
        'seating_capacity', 'room_type', 'facilities', 'is_active', 'created_at',
      ],
      (tuples) => `
        INSERT INTO classrooms (
          classroom_id, floor_id, room_number, display_name,
          seating_capacity, room_type, facilities, is_active, created_at
        ) VALUES ${tuples}
        ON CONFLICT (classroom_id) DO UPDATE SET
          floor_id = EXCLUDED.floor_id,
          room_number = EXCLUDED.room_number,
          display_name = EXCLUDED.display_name,
          seating_capacity = EXCLUDED.seating_capacity,
          room_type = EXCLUDED.room_type,
          facilities = EXCLUDED.facilities,
          is_active = EXCLUDED.is_active
      `
    );

    syncedCounts.classroom_schedules = await batchUpsert(
      client,
      schedules,
      [
        'schedule_id', 'classroom_id', 'schedule_date', 'start_time', 'end_time',
        'status', 'title', 'course_code', 'faculty_name', 'updated_by', 'created_at', 'updated_at',
      ],
      (tuples) => `
        INSERT INTO classroom_schedules (
          schedule_id, classroom_id, schedule_date, start_time, end_time,
          status, title, course_code, faculty_name, updated_by, created_at, updated_at
        ) VALUES ${tuples}
        ON CONFLICT (schedule_id) DO UPDATE SET
          classroom_id = EXCLUDED.classroom_id,
          schedule_date = EXCLUDED.schedule_date,
          start_time = EXCLUDED.start_time,
          end_time = EXCLUDED.end_time,
          status = EXCLUDED.status,
          title = EXCLUDED.title,
          course_code = EXCLUDED.course_code,
          faculty_name = EXCLUDED.faculty_name,
          updated_by = EXCLUDED.updated_by,
          updated_at = EXCLUDED.updated_at
      `
    );

    syncedCounts.library_sections = await batchUpsert(
      client,
      librarySections,
      [
        'section_id', 'building_name', 'name', 'floor_level', 'total_seats',
        'current_occupied', 'status', 'open_time', 'close_time', 'description',
        'has_ac', 'has_wifi', 'has_quiet_zone', 'created_at',
      ],
      (tuples) => `
        INSERT INTO library_sections (
          section_id, building_name, name, floor_level, total_seats,
          current_occupied, status, open_time, close_time, description,
          has_ac, has_wifi, has_quiet_zone, created_at
        ) VALUES ${tuples}
        ON CONFLICT (section_id) DO UPDATE SET
          building_name = EXCLUDED.building_name,
          name = EXCLUDED.name,
          floor_level = EXCLUDED.floor_level,
          total_seats = EXCLUDED.total_seats,
          current_occupied = EXCLUDED.current_occupied,
          status = EXCLUDED.status,
          open_time = EXCLUDED.open_time,
          close_time = EXCLUDED.close_time,
          description = EXCLUDED.description,
          has_ac = EXCLUDED.has_ac,
          has_wifi = EXCLUDED.has_wifi,
          has_quiet_zone = EXCLUDED.has_quiet_zone
      `
    );

    syncedCounts.system_settings = await batchUpsert(
      client,
      settings,
      ['setting_key', 'setting_value', 'description', 'updated_at'],
      (tuples) => `
        INSERT INTO system_settings (setting_key, setting_value, description, updated_at)
        VALUES ${tuples}
        ON CONFLICT (setting_key) DO UPDATE SET
          setting_value = EXCLUDED.setting_value,
          description = EXCLUDED.description,
          updated_at = EXCLUDED.updated_at
      `
    );

    syncedCounts.student_favorites = await batchUpsert(
      client,
      favorites,
      ['favorite_id', 'user_id', 'classroom_id', 'created_at'],
      (tuples) => `
        INSERT INTO student_favorites (favorite_id, user_id, classroom_id, created_at)
        VALUES ${tuples}
        ON CONFLICT (favorite_id) DO UPDATE SET
          user_id = EXCLUDED.user_id,
          classroom_id = EXCLUDED.classroom_id
      `
    );

    syncedCounts.seat_reservations = await batchUpsert(
      client,
      reservations,
      [
        'reservation_id', 'user_id', 'classroom_id', 'reservation_date',
        'start_time', 'end_time', 'duration_minutes', 'purpose', 'seat_number',
        'status', 'admin_remarks', 'reviewed_by', 'created_at', 'updated_at',
      ],
      (tuples) => `
        INSERT INTO seat_reservations (
          reservation_id, user_id, classroom_id, reservation_date,
          start_time, end_time, duration_minutes, purpose, seat_number,
          status, admin_remarks, reviewed_by, created_at, updated_at
        ) VALUES ${tuples}
        ON CONFLICT (reservation_id) DO UPDATE SET
          reservation_date = EXCLUDED.reservation_date,
          start_time = EXCLUDED.start_time,
          end_time = EXCLUDED.end_time,
          duration_minutes = EXCLUDED.duration_minutes,
          purpose = EXCLUDED.purpose,
          seat_number = EXCLUDED.seat_number,
          status = EXCLUDED.status,
          admin_remarks = EXCLUDED.admin_remarks,
          reviewed_by = EXCLUDED.reviewed_by,
          updated_at = EXCLUDED.updated_at
      `
    );

    // Keep PostgreSQL BIGSERIAL sequences in sync with imported IDs
    for (const seq of SEQUENCE_RESETS) {
      await client.query(
        `SELECT setval(pg_get_serial_sequence($1, $2), COALESCE((SELECT MAX(${seq.col}) FROM ${seq.table}), 1), (SELECT COUNT(*) > 0 FROM ${seq.table}))`,
        [seq.table, seq.col]
      );
    }

    await client.query('COMMIT');
    console.log(
      `[NEON SYNC] Stored all application tables and data into Neon Postgres (${isDirect ? 'direct' : 'pooled'}).`
    );
    return { isDirect, syncedCounts };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

/**
 * Inspect Neon PostgreSQL configuration, table existence, and row counts safely
 * (never exposes connection strings or credentials).
 */
export async function getNeonDatabaseStatus() {
  const services = getNeonConfiguredServices();
  const configured = services.postgresPooled || services.postgresUnpooled;

  const baseTables = NEON_TABLES.map((name) => ({
    name,
    existsInNeon: false,
    neonRows: null,
    localRows: getLocalTableCount(name),
  }));

  if (!configured) {
    return {
      configured: false,
      hasPooled: false,
      hasUnpooled: false,
      connected: false,
      tables: baseTables,
    };
  }

  const { pool } = createNeonMigrationPool();
  if (!pool) {
    return {
      configured: false,
      hasPooled: services.postgresPooled,
      hasUnpooled: services.postgresUnpooled,
      connected: false,
      tables: baseTables,
    };
  }

  try {
    const existingRes = await pool.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
    );
    const existingSet = new Set(existingRes.rows.map((r) => r.table_name));

    const tables = [];
    for (const entry of baseTables) {
      const existsInNeon = existingSet.has(entry.name);
      let neonRows = 0;
      if (existsInNeon) {
        const countRes = await pool.query(`SELECT COUNT(*)::int AS count FROM ${entry.name}`);
        neonRows = Number(countRes.rows[0]?.count || 0);
      }
      tables.push({
        ...entry,
        existsInNeon,
        neonRows: existsInNeon ? neonRows : null,
      });
    }

    return {
      configured: true,
      hasPooled: services.postgresPooled,
      hasUnpooled: services.postgresUnpooled,
      connected: true,
      tables,
    };
  } catch (err) {
    console.error('[NEON STATUS] Failed to inspect Neon database:', err.message);
    return {
      configured: true,
      hasPooled: services.postgresPooled,
      hasUnpooled: services.postgresUnpooled,
      connected: false,
      error: 'Unable to reach Neon Postgres. Verify DATABASE_URL / DATABASE_URL_UNPOOLED and check that your Neon compute is active.',
      tables: baseTables,
    };
  } finally {
    await pool.end();
  }
}

// Allow direct execution via `npm run db:neon:migrate` or `npm run db:neon:sync`
if (process.argv[1] && process.argv[1].endsWith('migrateNeon.js')) {
  const shouldSyncData = process.argv.includes('--sync');
  const task = shouldSyncData ? syncSqliteToNeon() : migrateNeonSchema();
  task
    .then((result) => {
      if (shouldSyncData) {
        console.log('[NEON SYNC] Row summary:', JSON.stringify(result.syncedCounts));
      }
      process.exit(0);
    })
    .catch((err) => {
      console.error('[NEON] Operation failed:', err.message);
      process.exit(1);
    });
}
