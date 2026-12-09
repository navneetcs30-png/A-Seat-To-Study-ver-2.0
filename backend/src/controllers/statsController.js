import db from '../config/db.js';
import { computeClassroomAvailability } from '../services/availabilityEngine.js';

/**
 * Get comprehensive university analytics and real-time status counts
 */
export function getAdminOverviewStats(req, res) {
  try {
    const { date, time } = req.query;
    const queryDate = date || new Date().toISOString().split('T')[0];
    const queryTime = time || null;

    // Infrastructure totals
    const totalBuildings = db.prepare('SELECT COUNT(*) as count FROM buildings WHERE is_active = 1').get().count;
    const totalFloors = db.prepare('SELECT COUNT(*) as count FROM floors WHERE is_active = 1').get().count;
    const totalClassrooms = db.prepare('SELECT COUNT(*) as count FROM classrooms WHERE is_active = 1').get().count;
    const totalStudents = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get('student').count;

    // Get all classrooms to calculate current live status distribution
    const allRooms = db.prepare(`
      SELECT 
        c.classroom_id, 
        c.room_number, 
        c.display_name, 
        c.seating_capacity, 
        b.building_number, 
        f.floor_number
      FROM classrooms c
      JOIN floors f ON c.floor_id = f.floor_id
      JOIN buildings b ON f.building_id = b.building_id
      WHERE c.is_active = 1 AND f.is_active = 1 AND b.is_active = 1
    `).all();

    // Fetch schedules for all rooms on queryDate
    const schedules = db.prepare(`
      SELECT * FROM classroom_schedules
      WHERE schedule_date = ?
    `).all(queryDate);

    const roomSchedulesMap = {};
    schedules.forEach(s => {
      if (!roomSchedulesMap[s.classroom_id]) {
        roomSchedulesMap[s.classroom_id] = [];
      }
      roomSchedulesMap[s.classroom_id].push(s);
    });

    let vacantCount = 0;
    let occupiedCount = 0;
    let upcomingCount = 0;
    let notUpdatedCount = 0;
    let totalCapacity = 0;
    let vacantCapacity = 0;

    // Distribution by building
    const buildingBreakdown = {};

    allRooms.forEach(room => {
      totalCapacity += room.seating_capacity;
      const rSchedules = roomSchedulesMap[room.classroom_id] || [];
      const availability = computeClassroomAvailability(rSchedules, queryTime, queryDate);

      const bNum = `Building ${room.building_number}`;
      if (!buildingBreakdown[bNum]) {
        buildingBreakdown[bNum] = {
          buildingNumber: room.building_number,
          total: 0,
          vacant: 0,
          occupied: 0,
          upcoming: 0,
          notUpdated: 0
        };
      }
      buildingBreakdown[bNum].total++;

      if (availability.status === 'VACANT') {
        vacantCount++;
        vacantCapacity += room.seating_capacity;
        buildingBreakdown[bNum].vacant++;
      } else if (availability.status === 'OCCUPIED') {
        occupiedCount++;
        buildingBreakdown[bNum].occupied++;
      } else if (availability.status === 'UPCOMING') {
        upcomingCount++;
        vacantCapacity += room.seating_capacity;
        buildingBreakdown[bNum].upcoming++;
      } else {
        notUpdatedCount++;
        buildingBreakdown[bNum].notUpdated++;
      }
    });

    // Recent activity log
    const recentSchedules = db.prepare(`
      SELECT 
        s.schedule_id,
        s.schedule_date,
        s.start_time,
        s.end_time,
        s.status,
        s.title,
        s.updated_at,
        c.room_number,
        c.display_name,
        b.building_number,
        u.name as updated_by_name
      FROM classroom_schedules s
      JOIN classrooms c ON s.classroom_id = c.classroom_id
      JOIN floors f ON c.floor_id = f.floor_id
      JOIN buildings b ON f.building_id = b.building_id
      LEFT JOIN users u ON s.updated_by = u.user_id
      ORDER BY s.updated_at DESC
      LIMIT 6
    `).all();

    return res.json({
      summary: {
        totalBuildings,
        totalFloors,
        totalClassrooms,
        totalStudents,
        currentlyVacant: vacantCount,
        currentlyOccupied: occupiedCount,
        upcomingClasses: upcomingCount,
        schedulesNotUpdated: notUpdatedCount,
        totalCapacity,
        vacantCapacity,
        date: queryDate,
        time: queryTime
      },
      buildingBreakdown: Object.values(buildingBreakdown),
      recentActivities: recentSchedules
    });
  } catch (err) {
    console.error('Error in getAdminOverviewStats:', err);
    return res.status(500).json({ error: 'Failed to retrieve overview statistics' });
  }
}

/**
 * Get Student Management listing (Admin only)
 */
export function getStudentsList(req, res) {
  try {
    const students = db.prepare(`
      SELECT user_id, registration_number, phone_number, email, auth_provider, name, department, is_active, created_at
      FROM users
      WHERE role = 'student'
      ORDER BY created_at DESC
    `).all();

    return res.json({ students });
  } catch (err) {
    console.error('Error fetching students:', err);
    return res.status(500).json({ error: 'Failed to fetch student directory' });
  }
}
