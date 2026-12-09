import db, { initDatabase } from '../config/db.js';

export function runSeed() {
  console.log('[SEED] Starting database initialization & seeding...');
  initDatabase();

  // 1. Ensure no demo user accounts remain in the database
  const demoUsers = db.prepare(`
    SELECT user_id FROM users
    WHERE LOWER(email) = 'admin@lpu.co.in'
       OR registration_number = '12015432'
  `).all();

  if (demoUsers.length > 0) {
    const cleanupTx = db.transaction(() => {
      for (const u of demoUsers) {
        db.prepare('UPDATE classroom_schedules SET updated_by = NULL WHERE updated_by = ?').run(u.user_id);
        db.prepare('UPDATE seat_reservations SET reviewed_by = NULL WHERE reviewed_by = ?').run(u.user_id);
        db.prepare('DELETE FROM users WHERE user_id = ?').run(u.user_id);
      }
    });
    cleanupTx();
    console.log(`[SEED] Removed ${demoUsers.length} legacy demo user account(s).`);
  }

  const adminId = null;

  // 3. Seed Buildings 25 to 38
  const buildingNumbers = [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38];
  const buildingNames = {
    25: 'School of Computer Science & Engineering (Block 25)',
    26: 'School of Electronics & Communication (Block 26)',
    27: 'School of Mechanical & Civil Engineering (Block 27)',
    28: 'School of Bio-Engineering & Biosciences (Block 28)',
    29: 'School of Pharmaceutical Sciences (Block 29)',
    30: 'Mittal School of Business - North Wing (Block 30)',
    31: 'Mittal School of Business - South Wing (Block 31)',
    32: 'School of Computer Applications (Block 32)',
    33: 'School of Law & Legal Studies (Block 33)',
    34: 'University Central Academic Hub (Block 34)',
    35: 'Central Knowledge Repository & Research (Block 35)',
    36: 'School of Architecture & Design (Block 36)',
    37: 'School of Polytechnic & Vocational Studies (Block 37)',
    38: 'Department of Humanities & Social Sciences (Block 38)'
  };

  const seedBuildingsTx = db.transaction(() => {
    for (const bNum of buildingNumbers) {
      let bRow = db.prepare('SELECT building_id FROM buildings WHERE building_number = ?').get(bNum);
      let bId = null;

      if (!bRow) {
        const totalFloors = 6;
        const bName = buildingNames[bNum] || `Academic Block ${bNum}`;
        const desc = `Modern academic block equipped with high-speed Wi-Fi, lecture theatres, and smart classrooms.`;
        const res = db.prepare(`
          INSERT INTO buildings (building_number, name, total_floors, description, is_active)
          VALUES (?, ?, ?, ?, 1)
        `).run(bNum, bName, totalFloors, desc);
        bId = res.lastInsertRowid;
      } else {
        bId = bRow.building_id;
      }

      // Check floors
      const existingFloors = db.prepare('SELECT COUNT(*) as count FROM floors WHERE building_id = ?').get(bId).count;
      if (existingFloors === 0) {
        // Create 6 floors
        for (let f = 1; f <= 6; f++) {
          const fRes = db.prepare(`
            INSERT INTO floors (building_id, floor_number, is_active)
            VALUES (?, ?, 1)
          `).run(bId, f);
          const floorId = fRes.lastInsertRowid;

          // Create 9 classrooms per floor (e.g. 101-109, 201-209, etc.)
          for (let r = 1; r <= 9; r++) {
            const roomNum = `${f}${String(r).padStart(2, '0')}`;
            const displayName = `${bNum}-${roomNum}`;
            const roomType = r % 4 === 0 ? 'Smart Seminar Hall' : (r % 3 === 0 ? 'Advanced Computer Lab' : 'Lecture Hall');
            const facilities = r % 2 === 0 ? 'Projector, AC, Power Outlets, Smart Board' : 'Projector, AC, Power Outlets, Wi-Fi';

            db.prepare(`
              INSERT INTO classrooms (floor_id, room_number, display_name, seating_capacity, room_type, facilities, is_active)
              VALUES (?, ?, ?, 60, ?, ?, 1)
            `).run(floorId, roomNum, displayName, roomType, facilities);
          }
        }
      }
    }
  });

  seedBuildingsTx();
  console.log('[SEED] University Buildings 25-38, floors, and classrooms confirmed.');

  // 4. Seed Classroom Schedules for Demonstration
  // We'll seed today's date and the next 2 days
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const dayAfter = new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0];

  const datesToSeed = [today, tomorrow, dayAfter];

  // Specific Room: Building 25, Floor 2, Room 205 (from prompt specification!)
  const room205 = db.prepare(`
    SELECT c.classroom_id 
    FROM classrooms c 
    JOIN floors f ON c.floor_id = f.floor_id 
    JOIN buildings b ON f.building_id = b.building_id 
    WHERE b.building_number = 25 AND f.floor_number = 2 AND c.room_number = '205'
  `).get();

  if (room205) {
    const seed205Tx = db.transaction(() => {
      for (const sDate of datesToSeed) {
        db.prepare('DELETE FROM classroom_schedules WHERE classroom_id = ? AND schedule_date = ?').run(room205.classroom_id, sDate);

        // Prompt schedule:
        // 9:00 AM - 10:00 AM: Occupied
        // 10:00 AM - 12:00 PM: Vacant
        // 12:00 PM - 1:00 PM: Occupied
        // 1:00 PM - 3:00 PM: Vacant
        // 3:00 PM - 5:00 PM: Occupied
        const slots = [
          { start: '09:00', end: '10:00', status: 'Occupied', title: 'CSE320: Operating Systems Lecture', code: 'CSE320' },
          { start: '10:00', end: '12:00', status: 'Vacant', title: 'Open Self-Study Period', code: null },
          { start: '12:00', end: '13:00', status: 'Occupied', title: 'INT219: Full Stack Web Development', code: 'INT219' },
          { start: '13:00', end: '15:00', status: 'Vacant', title: 'Quiet Study & Review Hours', code: null },
          { start: '15:00', end: '17:00', status: 'Occupied', title: 'MTH401: Discrete Mathematical Structures', code: 'MTH401' }
        ];

        for (const slot of slots) {
          db.prepare(`
            INSERT INTO classroom_schedules (classroom_id, schedule_date, start_time, end_time, status, title, course_code, updated_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(room205.classroom_id, sDate, slot.start, slot.end, slot.status, slot.title, slot.code, adminId);
        }
      }
    });
    seed205Tx();
    console.log('[SEED] Populated official demo schedule for Room 25-205.');
  }

  // Populate schedules for a selection of other classrooms across Building 25 and other buildings
  // to ensure variety (some Vacant, some Occupied, some Upcoming, some Schedule Not Updated)
  const otherRooms = db.prepare(`
    SELECT c.classroom_id, c.room_number, b.building_number, f.floor_number
    FROM classrooms c
    JOIN floors f ON c.floor_id = f.floor_id
    JOIN buildings b ON f.building_id = b.building_id
    WHERE (b.building_number = 25 AND c.room_number != '205') OR b.building_number IN (26, 27, 30, 34)
    LIMIT 60
  `).all();

  const seedOthersTx = db.transaction(() => {
    otherRooms.forEach((r, idx) => {
      // Intentionally leave some rooms with NO schedule (idx % 4 === 0)
      // to test "Schedule Not Updated" indicator!
      if (idx % 4 === 0) {
        return;
      }

      for (const sDate of datesToSeed) {
        db.prepare('DELETE FROM classroom_schedules WHERE classroom_id = ? AND schedule_date = ?').run(r.classroom_id, sDate);

        let slots = [];
        if (idx % 3 === 0) {
          // Mostly vacant room
          slots = [
            { start: '09:00', end: '11:00', status: 'Vacant', title: 'Open Study Space', code: null },
            { start: '11:00', end: '12:30', status: 'Occupied', title: 'CSE408: Cloud Computing', code: 'CSE408' },
            { start: '12:30', end: '15:30', status: 'Vacant', title: 'Open Study Space', code: null },
            { start: '15:30', end: '17:00', status: 'Occupied', title: 'PEV106: Aptitude & Reasoning', code: 'PEV106' }
          ];
        } else if (idx % 3 === 1) {
          // Mostly occupied
          slots = [
            { start: '09:00', end: '11:30', status: 'Occupied', title: 'MGT101: Principles of Management', code: 'MGT101' },
            { start: '11:30', end: '13:00', status: 'Vacant', title: 'Lunch Study Interval', code: null },
            { start: '13:00', end: '17:00', status: 'Occupied', title: 'CSE316: System Software Lab', code: 'CSE316' }
          ];
        } else {
          // Balanced pattern
          slots = [
            { start: '09:00', end: '10:30', status: 'Vacant', title: 'Morning Revision Block', code: null },
            { start: '10:30', end: '12:30', status: 'Occupied', title: 'INT306: Database Management Systems', code: 'INT306' },
            { start: '12:30', end: '14:00', status: 'Vacant', title: 'Open Study Session', code: null },
            { start: '14:00', end: '15:30', status: 'Occupied', title: 'ENG112: Technical Communication', code: 'ENG112' },
            { start: '15:30', end: '17:00', status: 'Vacant', title: 'Evening Study Hours', code: null }
          ];
        }

        for (const slot of slots) {
          db.prepare(`
            INSERT INTO classroom_schedules (classroom_id, schedule_date, start_time, end_time, status, title, course_code, updated_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(r.classroom_id, sDate, slot.start, slot.end, slot.status, slot.title, slot.code, adminId);
        }
      }
    });
  });

  seedOthersTx();
  console.log('[SEED] Populated diverse schedules and unupdated rooms for testing.');

  // 5. Seed Library Sections (Future-ready structure)
  const existingLibrary = db.prepare('SELECT COUNT(*) as count FROM library_sections').get().count;
  if (existingLibrary === 0) {
    const libSections = [
      {
        name: 'Ground Floor – Collaborative Study & Circulation Desk',
        floor: 'Ground Floor',
        seats: 140,
        desc: 'Spacious area with group discussion round tables, newspaper stands, and central lending counter.'
      },
      {
        name: '1st Floor – Digital Resource Lab & E-Library',
        floor: '1st Floor',
        seats: 110,
        desc: 'Equipped with 80 high-end desktop terminals, IEEE Xplore access, and high-speed LAN.'
      },
      {
        name: '2nd Floor – Silent Study Zone & Research Pods',
        floor: '2nd Floor',
        seats: 160,
        desc: 'Strict silence zone with individual partitioned carrels, power plugs, and reading lights.'
      },
      {
        name: '3rd Floor – Reference Archives & Periodical Section',
        floor: '3rd Floor',
        seats: 90,
        desc: 'Comprehensive collection of standard textbooks, international journals, and PhD theses.'
      }
    ];

    libSections.forEach(s => {
      db.prepare(`
        INSERT INTO library_sections (name, floor_level, total_seats, current_occupied, status, description)
        VALUES (?, ?, ?, 0, 'ACTIVE', ?)
      `).run(s.name, s.floor, s.seats, s.desc);
    });
    console.log('[SEED] Library sections populated.');
  }

  console.log('[SEED] Seeding completed successfully!');
}

// Allow direct CLI execution: node backend/src/seeders/seed.js
if (process.argv[1].endsWith('seed.js')) {
  runSeed();
}
