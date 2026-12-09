import db from '../config/db.js';
import { timeToMinutes, formatTo12Hour, formatDuration, OPERATING_START, OPERATING_END } from '../services/availabilityEngine.js';

/**
 * Get system reservation settings (Accessible by both students & admins)
 */
export function getReservationSettings(req, res) {
  try {
    const row = db.prepare('SELECT setting_value FROM system_settings WHERE setting_key = ?').get('max_reservation_minutes');
    const maxMinutes = row ? parseInt(row.setting_value, 10) : 120;

    return res.json({
      max_reservation_minutes: maxMinutes,
      max_duration_formatted: formatDuration(maxMinutes),
      operating_start: OPERATING_START,
      operating_end: OPERATING_END,
      operating_hours_formatted: '9:00 AM – 5:00 PM'
    });
  } catch (err) {
    console.error('Error fetching reservation settings:', err);
    return res.status(500).json({ error: 'Failed to retrieve reservation configuration' });
  }
}

/**
 * Update system reservation settings (Admin only)
 */
export function updateReservationSettings(req, res) {
  try {
    const { max_reservation_minutes } = req.body;

    const maxMinutes = parseInt(max_reservation_minutes, 10);
    if (!maxMinutes || maxMinutes <= 0 || maxMinutes > 480) {
      return res.status(400).json({ error: 'Please specify a valid maximum time between 15 and 480 minutes (8 hours).' });
    }

    db.prepare(`
      INSERT INTO system_settings (setting_key, setting_value, updated_at)
      VALUES ('max_reservation_minutes', ?, CURRENT_TIMESTAMP)
      ON CONFLICT(setting_key) DO UPDATE SET
        setting_value = excluded.setting_value,
        updated_at = CURRENT_TIMESTAMP
    `).run(String(maxMinutes));

    console.log(`[SETTINGS] Admin updated max reservation duration to ${maxMinutes} minutes.`);

    return res.json({
      message: `Maximum allowed reservation duration updated to ${formatDuration(maxMinutes)} (${maxMinutes} mins).`,
      max_reservation_minutes: maxMinutes,
      max_duration_formatted: formatDuration(maxMinutes)
    });
  } catch (err) {
    console.error('Error updating reservation settings:', err);
    return res.status(500).json({ error: 'Failed to update reservation settings' });
  }
}

/**
 * Student creates a seat reservation request
 */
export function createReservationRequest(req, res) {
  try {
    const userId = req.user.user_id;
    const { classroom_id, reservation_date, start_time, end_time, purpose, seat_number } = req.body;

    if (!classroom_id || !reservation_date || !start_time || !end_time) {
      return res.status(400).json({ error: 'Classroom, date, start time, and end time are required.' });
    }

    const startMin = timeToMinutes(start_time);
    const endMin = timeToMinutes(end_time);

    if (startMin >= endMin) {
      return res.status(400).json({ error: 'Start time must be strictly before End time.' });
    }

    // Check university operating hours (9:00 AM – 5:00 PM)
    const opStartMin = timeToMinutes(OPERATING_START);
    const opEndMin = timeToMinutes(OPERATING_END);

    if (startMin < opStartMin || endMin > opEndMin) {
      return res.status(400).json({
        error: `Seat reservations are only permitted during university operating hours (${formatTo12Hour(OPERATING_START)} – ${formatTo12Hour(OPERATING_END)}).`
      });
    }

    const durationMinutes = endMin - startMin;

    // Check Maximum Allowed Time set by Administrator!
    const row = db.prepare('SELECT setting_value FROM system_settings WHERE setting_key = ?').get('max_reservation_minutes');
    const maxAllowedMinutes = row ? parseInt(row.setting_value, 10) : 120;

    if (durationMinutes > maxAllowedMinutes) {
      return res.status(400).json({
        error: `Requested duration (${formatDuration(durationMinutes)}) exceeds the maximum allowed limit of ${formatDuration(maxAllowedMinutes)} set by the university administrator.`
      });
    }

    // Check classroom exists and is active
    const classroom = db.prepare(`
      SELECT c.*, f.floor_number, b.building_number, b.name as building_name
      FROM classrooms c
      JOIN floors f ON c.floor_id = f.floor_id
      JOIN buildings b ON f.building_id = b.building_id
      WHERE c.classroom_id = ? AND c.is_active = 1
    `).get(classroom_id);

    if (!classroom) {
      return res.status(404).json({ error: 'Classroom not found or is currently inactive.' });
    }

    // Check if classroom is occupied by a scheduled lecture during this requested time
    const conflictingSchedules = db.prepare(`
      SELECT * FROM classroom_schedules
      WHERE classroom_id = ? AND schedule_date = ? AND status = 'Occupied'
    `).all(classroom_id, reservation_date);

    for (const slot of conflictingSchedules) {
      const sStart = timeToMinutes(slot.start_time);
      const sEnd = timeToMinutes(slot.end_time);
      if (startMin < sEnd && endMin > sStart) {
        return res.status(400).json({
          error: `Cannot reserve: Room is occupied for a scheduled lecture (${slot.title || 'Class'}) between ${formatTo12Hour(slot.start_time)} – ${formatTo12Hour(slot.end_time)}.`
        });
      }
    }

    // Check if student already has a pending or approved reservation during this time
    const existingUserReservation = db.prepare(`
      SELECT * FROM seat_reservations
      WHERE user_id = ? AND reservation_date = ? AND status IN ('PENDING', 'APPROVED')
    `).all(userId, reservation_date);

    for (const r of existingUserReservation) {
      const rStart = timeToMinutes(r.start_time);
      const rEnd = timeToMinutes(r.end_time);
      if (startMin < rEnd && endMin > rStart) {
        return res.status(400).json({
          error: `You already have an active/pending reservation on ${reservation_date} between ${formatTo12Hour(r.start_time)} – ${formatTo12Hour(r.end_time)}.`
        });
      }
    }

    // Insert Reservation
    const result = db.prepare(`
      INSERT INTO seat_reservations (
        user_id, classroom_id, reservation_date, start_time, end_time, 
        duration_minutes, purpose, seat_number, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
    `).run(
      userId,
      classroom_id,
      reservation_date,
      start_time,
      end_time,
      durationMinutes,
      purpose || 'Individual Self-Study',
      seat_number || 'Standard Study Desk'
    );

    const createdReservation = db.prepare(`
      SELECT r.*, c.room_number, c.display_name, f.floor_number, b.building_number
      FROM seat_reservations r
      JOIN classrooms c ON r.classroom_id = c.classroom_id
      JOIN floors f ON c.floor_id = f.floor_id
      JOIN buildings b ON f.building_id = b.building_id
      WHERE r.reservation_id = ?
    `).get(result.lastInsertRowid);

    console.log(`[RESERVATION] Student ${req.user.name} submitted reservation request #${result.lastInsertRowid} for Room ${classroom.display_name}.`);

    return res.status(201).json({
      message: 'Seat reservation request submitted successfully! Pending administrator approval.',
      reservation: {
        ...createdReservation,
        formatted_start: formatTo12Hour(createdReservation.start_time),
        formatted_end: formatTo12Hour(createdReservation.end_time),
        formatted_duration: formatDuration(createdReservation.duration_minutes)
      }
    });
  } catch (err) {
    console.error('Error creating reservation:', err);
    return res.status(500).json({ error: 'Failed to submit seat reservation request' });
  }
}

/**
 * Get reservations for the current student
 */
export function getStudentReservations(req, res) {
  try {
    const userId = req.user.user_id;

    const rows = db.prepare(`
      SELECT 
        r.*, 
        c.room_number, 
        c.display_name, 
        c.seating_capacity, 
        f.floor_number, 
        b.building_number, 
        b.name as building_name,
        u_rev.name as reviewer_name
      FROM seat_reservations r
      JOIN classrooms c ON r.classroom_id = c.classroom_id
      JOIN floors f ON c.floor_id = f.floor_id
      JOIN buildings b ON f.building_id = b.building_id
      LEFT JOIN users u_rev ON r.reviewed_by = u_rev.user_id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
    `).all(userId);

    const formatted = rows.map(r => ({
      ...r,
      formatted_start: formatTo12Hour(r.start_time),
      formatted_end: formatTo12Hour(r.end_time),
      formatted_duration: formatDuration(r.duration_minutes)
    }));

    return res.json({ reservations: formatted });
  } catch (err) {
    console.error('Error fetching student reservations:', err);
    return res.status(500).json({ error: 'Failed to retrieve your reservations' });
  }
}

/**
 * Student cancels their reservation request
 */
export function cancelStudentReservation(req, res) {
  try {
    const userId = req.user.user_id;
    const { id } = req.params;

    const reservation = db.prepare('SELECT * FROM seat_reservations WHERE reservation_id = ? AND user_id = ?').get(id, userId);

    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found or unauthorized.' });
    }

    if (reservation.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Reservation is already cancelled.' });
    }

    db.prepare(`
      UPDATE seat_reservations
      SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP
      WHERE reservation_id = ?
    `).run(id);

    return res.json({ message: 'Reservation cancelled successfully.' });
  } catch (err) {
    console.error('Error cancelling reservation:', err);
    return res.status(500).json({ error: 'Failed to cancel reservation' });
  }
}

/**
 * Admin: Get all student reservation requests across campus
 */
export function getAllReservations(req, res) {
  try {
    const { status, date, building_number } = req.query;

    let sql = `
      SELECT 
        r.*,
        u.name as student_name,
        u.registration_number,
        u.phone_number,
        u.department as student_department,
        c.room_number,
        c.display_name,
        c.seating_capacity,
        f.floor_number,
        b.building_number,
        b.name as building_name,
        u_rev.name as reviewer_name
      FROM seat_reservations r
      JOIN users u ON r.user_id = u.user_id
      JOIN classrooms c ON r.classroom_id = c.classroom_id
      JOIN floors f ON c.floor_id = f.floor_id
      JOIN buildings b ON f.building_id = b.building_id
      LEFT JOIN users u_rev ON r.reviewed_by = u_rev.user_id
      WHERE 1=1
    `;

    const params = [];

    if (status && status !== 'ALL') {
      sql += ' AND r.status = ?';
      params.push(status);
    }
    if (date) {
      sql += ' AND r.reservation_date = ?';
      params.push(date);
    }
    if (building_number) {
      sql += ' AND b.building_number = ?';
      params.push(building_number);
    }

    sql += ' ORDER BY r.created_at DESC';

    const rows = db.prepare(sql).all(...params);

    const formatted = rows.map(r => ({
      ...r,
      formatted_start: formatTo12Hour(r.start_time),
      formatted_end: formatTo12Hour(r.end_time),
      formatted_duration: formatDuration(r.duration_minutes)
    }));

    // Summary counts
    const pendingCount = rows.filter(r => r.status === 'PENDING').length;
    const approvedCount = rows.filter(r => r.status === 'APPROVED').length;
    const rejectedCount = rows.filter(r => r.status === 'REJECTED').length;

    // Get current max minutes setting
    const settingRow = db.prepare('SELECT setting_value FROM system_settings WHERE setting_key = ?').get('max_reservation_minutes');
    const maxMinutes = settingRow ? parseInt(settingRow.setting_value, 10) : 120;

    return res.json({
      reservations: formatted,
      counts: {
        total: rows.length,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount
      },
      settings: {
        max_reservation_minutes: maxMinutes,
        max_duration_formatted: formatDuration(maxMinutes)
      }
    });
  } catch (err) {
    console.error('Error fetching all reservations:', err);
    return res.status(500).json({ error: 'Failed to retrieve reservation requests' });
  }
}

/**
 * Admin: Review (Approve or Reject) a student seat reservation
 */
export function reviewReservation(req, res) {
  try {
    const adminId = req.user.user_id;
    const { id } = req.params;
    const { action, admin_remarks, assigned_seat } = req.body;

    if (!['APPROVE', 'REJECT'].includes(action)) {
      return res.status(400).json({ error: 'Action must be either APPROVE or REJECT.' });
    }

    const reservation = db.prepare(`
      SELECT r.*, u.name as student_name, c.display_name
      FROM seat_reservations r
      JOIN users u ON r.user_id = u.user_id
      JOIN classrooms c ON r.classroom_id = c.classroom_id
      WHERE r.reservation_id = ?
    `).get(id);

    if (!reservation) {
      return res.status(404).json({ error: 'Reservation request not found.' });
    }

    const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const defaultRemark = action === 'APPROVE' 
      ? 'Seat reservation approved. Please maintain quiet study atmosphere.'
      : 'Reservation request declined by space allocation administrator.';

    db.prepare(`
      UPDATE seat_reservations
      SET status = ?,
          admin_remarks = ?,
          seat_number = COALESCE(?, seat_number),
          reviewed_by = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE reservation_id = ?
    `).run(newStatus, admin_remarks || defaultRemark, assigned_seat || null, adminId, id);

    console.log(`[RESERVATION] Admin ${req.user.name} ${newStatus} reservation #${id} for ${reservation.student_name}.`);

    return res.json({
      message: `Reservation request #${id} has been ${newStatus.toLowerCase()} successfully.`,
      status: newStatus
    });
  } catch (err) {
    console.error('Error reviewing reservation:', err);
    return res.status(500).json({ error: 'Failed to review reservation request' });
  }
}
