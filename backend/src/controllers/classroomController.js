import db from '../config/db.js';
import { computeClassroomAvailability } from '../services/availabilityEngine.js';

/**
 * Get classrooms by floor ID or building ID, with live computed availability
 */
export function getClassrooms(req, res) {
  try {
    const { building_id, floor_id, building_number, date, time, status, min_capacity, query } = req.query;

    const queryDate = date || new Date().toISOString().split('T')[0];
    const queryTime = time || null;

    let sql = `
      SELECT 
        c.classroom_id,
        c.floor_id,
        c.room_number,
        c.display_name,
        c.seating_capacity,
        c.room_type,
        c.facilities,
        c.is_active,
        f.floor_number,
        b.building_id,
        b.building_number,
        b.name as building_name
      FROM classrooms c
      JOIN floors f ON c.floor_id = f.floor_id
      JOIN buildings b ON f.building_id = b.building_id
      WHERE 1=1
    `;

    const params = [];

    if (building_id) {
      sql += ' AND b.building_id = ?';
      params.push(building_id);
    }
    if (building_number) {
      sql += ' AND b.building_number = ?';
      params.push(building_number);
    }
    if (floor_id) {
      sql += ' AND f.floor_id = ?';
      params.push(floor_id);
    }
    if (min_capacity) {
      sql += ' AND c.seating_capacity >= ?';
      params.push(Number(min_capacity));
    }
    if (query) {
      sql += ' AND (c.room_number LIKE ? OR c.display_name LIKE ? OR b.name LIKE ?)';
      const q = `%${query}%`;
      params.push(q, q, q);
    }

    // Default to active classrooms only unless admin specifies
    if (req.query.include_inactive !== 'true') {
      sql += ' AND c.is_active = 1 AND f.is_active = 1 AND b.is_active = 1';
    }

    sql += ' ORDER BY b.building_number ASC, f.floor_number ASC, CAST(c.room_number AS INTEGER) ASC';

    const classrooms = db.prepare(sql).all(...params);

    // Fetch schedules for these classrooms for the given date
    const classIds = classrooms.map(c => c.classroom_id);
    let schedulesMap = {};

    if (classIds.length > 0) {
      // Chunk or fetch in one query
      const placeholders = classIds.map(() => '?').join(',');
      const scheduleRows = db.prepare(`
        SELECT * FROM classroom_schedules
        WHERE schedule_date = ? AND classroom_id IN (${placeholders})
        ORDER BY start_time ASC
      `).all(queryDate, ...classIds);

      scheduleRows.forEach(row => {
        if (!schedulesMap[row.classroom_id]) {
          schedulesMap[row.classroom_id] = [];
        }
        schedulesMap[row.classroom_id].push(row);
      });
    }

    // Compute availability for each classroom
    const enrichedClassrooms = classrooms.map(c => {
      const roomSchedules = schedulesMap[c.classroom_id] || [];
      const availability = computeClassroomAvailability(roomSchedules, queryTime, queryDate);

      return {
        ...c,
        availability
      };
    });

    // Filter by status if requested (e.g. VACANT, OCCUPIED, UPCOMING, NOT_UPDATED)
    let filtered = enrichedClassrooms;
    if (status && status !== 'ALL') {
      filtered = enrichedClassrooms.filter(c => c.availability.status.toUpperCase() === status.toUpperCase());
    }

    return res.json({
      total: filtered.length,
      date: queryDate,
      time: queryTime,
      classrooms: filtered
    });
  } catch (err) {
    console.error('Error fetching classrooms:', err);
    return res.status(500).json({ error: 'Failed to retrieve classrooms' });
  }
}

/**
 * Get single classroom details with its full daily timetable and availability
 */
export function getClassroomById(req, res) {
  try {
    const { id } = req.params;
    const { date, time } = req.query;

    const queryDate = date || new Date().toISOString().split('T')[0];
    const queryTime = time || null;

    const classroom = db.prepare(`
      SELECT 
        c.classroom_id,
        c.floor_id,
        c.room_number,
        c.display_name,
        c.seating_capacity,
        c.room_type,
        c.facilities,
        c.is_active,
        f.floor_number,
        b.building_id,
        b.building_number,
        b.name as building_name
      FROM classrooms c
      JOIN floors f ON c.floor_id = f.floor_id
      JOIN buildings b ON f.building_id = b.building_id
      WHERE c.classroom_id = ?
    `).get(id);

    if (!classroom) {
      return res.status(404).json({ error: 'Classroom not found' });
    }

    // Fetch schedules for specified date
    const schedules = db.prepare(`
      SELECT 
        s.*,
        u.name as updated_by_name
      FROM classroom_schedules s
      LEFT JOIN users u ON s.updated_by = u.user_id
      WHERE s.classroom_id = ? AND s.schedule_date = ?
      ORDER BY s.start_time ASC
    `).all(id, queryDate);

    const availability = computeClassroomAvailability(schedules, queryTime, queryDate);

    return res.json({
      classroom,
      date: queryDate,
      availability,
      schedules: availability.schedules
    });
  } catch (err) {
    console.error('Error fetching classroom by id:', err);
    return res.status(500).json({ error: 'Failed to retrieve classroom details' });
  }
}

/**
 * Add a new classroom (Admin only)
 */
export function createClassroom(req, res) {
  try {
    const { floor_id, room_number, seating_capacity = 60, room_type = 'Lecture Hall', facilities } = req.body;

    if (!floor_id || !room_number) {
      return res.status(400).json({ error: 'Floor ID and room number are required' });
    }

    const floor = db.prepare(`
      SELECT f.*, b.building_number 
      FROM floors f 
      JOIN buildings b ON f.building_id = b.building_id 
      WHERE f.floor_id = ?
    `).get(floor_id);

    if (!floor) {
      return res.status(404).json({ error: 'Selected floor not found' });
    }

    const existing = db.prepare('SELECT * FROM classrooms WHERE floor_id = ? AND room_number = ?').get(floor_id, room_number);
    if (existing) {
      return res.status(400).json({ error: `Room ${room_number} already exists on this floor.` });
    }

    const displayName = `${floor.building_number}-${room_number}`;
    const result = db.prepare(`
      INSERT INTO classrooms (floor_id, room_number, display_name, seating_capacity, room_type, facilities, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).run(floor_id, room_number, displayName, Number(seating_capacity), room_type, facilities || 'Projector, AC, Power Plugs, Wi-Fi');

    const created = db.prepare('SELECT * FROM classrooms WHERE classroom_id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ message: `Room ${displayName} created successfully`, classroom: created });
  } catch (err) {
    console.error('Error creating classroom:', err);
    return res.status(500).json({ error: 'Failed to create classroom' });
  }
}

/**
 * Update classroom details (Admin only)
 */
export function updateClassroom(req, res) {
  try {
    const { id } = req.params;
    const { room_number, seating_capacity, room_type, facilities, is_active } = req.body;

    const classroom = db.prepare('SELECT * FROM classrooms WHERE classroom_id = ?').get(id);
    if (!classroom) {
      return res.status(404).json({ error: 'Classroom not found' });
    }

    let displayName = classroom.display_name;
    if (room_number && room_number !== classroom.room_number) {
      const floor = db.prepare('SELECT b.building_number FROM floors f JOIN buildings b ON f.building_id = b.building_id WHERE f.floor_id = ?').get(classroom.floor_id);
      displayName = `${floor.building_number}-${room_number}`;
    }

    db.prepare(`
      UPDATE classrooms
      SET room_number = COALESCE(?, room_number),
          display_name = ?,
          seating_capacity = COALESCE(?, seating_capacity),
          room_type = COALESCE(?, room_type),
          facilities = COALESCE(?, facilities),
          is_active = COALESCE(?, is_active)
      WHERE classroom_id = ?
    `).run(room_number, displayName, seating_capacity, room_type, facilities, is_active, id);

    const updated = db.prepare('SELECT * FROM classrooms WHERE classroom_id = ?').get(id);
    return res.json({ message: 'Classroom updated successfully', classroom: updated });
  } catch (err) {
    console.error('Error updating classroom:', err);
    return res.status(500).json({ error: 'Failed to update classroom' });
  }
}

/**
 * Toggle classroom active state (Admin only)
 */
export function toggleClassroomStatus(req, res) {
  try {
    const { id } = req.params;
    const classroom = db.prepare('SELECT * FROM classrooms WHERE classroom_id = ?').get(id);
    if (!classroom) {
      return res.status(404).json({ error: 'Classroom not found' });
    }

    const newStatus = classroom.is_active ? 0 : 1;
    db.prepare('UPDATE classrooms SET is_active = ? WHERE classroom_id = ?').run(newStatus, id);

    return res.json({
      message: `Classroom ${newStatus ? 'activated' : 'deactivated'} successfully`,
      is_active: newStatus
    });
  } catch (err) {
    console.error('Error toggling classroom status:', err);
    return res.status(500).json({ error: 'Failed to change classroom status' });
  }
}
