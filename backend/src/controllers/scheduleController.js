import db from '../config/db.js';
import { checkScheduleOverlap, formatTo12Hour, timeToMinutes } from '../services/availabilityEngine.js';
import { processTimetableSheet, generateSampleTimetableCsv } from '../services/timetableSheetService.js';

/**
 * Get schedules for a classroom on a specific date
 */
export function getRoomSchedules(req, res) {
  try {
    const { classroomId } = req.params;
    const { date } = req.query;

    const queryDate = date || new Date().toISOString().split('T')[0];

    const schedules = db.prepare(`
      SELECT 
        s.*,
        u.name as updated_by_name
      FROM classroom_schedules s
      LEFT JOIN users u ON s.updated_by = u.user_id
      WHERE s.classroom_id = ? AND s.schedule_date = ?
      ORDER BY s.start_time ASC
    `).all(classroomId, queryDate);

    const formatted = schedules.map(item => ({
      ...item,
      formatted_start: formatTo12Hour(item.start_time),
      formatted_end: formatTo12Hour(item.end_time)
    }));

    return res.json({
      classroom_id: Number(classroomId),
      date: queryDate,
      schedules: formatted
    });
  } catch (err) {
    console.error('Error fetching schedules:', err);
    return res.status(500).json({ error: 'Failed to retrieve classroom schedules' });
  }
}

/**
 * Add or create a single schedule slot (Admin only)
 */
export function createScheduleSlot(req, res) {
  try {
    const { classroom_id, schedule_date, start_time, end_time, status, title, course_code, faculty_name } = req.body;
    const adminId = req.user.user_id;

    if (!classroom_id || !schedule_date || !start_time || !end_time || !status) {
      return res.status(400).json({ error: 'Classroom ID, date, start time, end time, and status (Vacant/Occupied) are required.' });
    }

    if (!['Vacant', 'Occupied'].includes(status)) {
      return res.status(400).json({ error: 'Status must be either "Vacant" or "Occupied".' });
    }

    // Fetch existing schedules for overlap check
    const existingSchedules = db.prepare(`
      SELECT * FROM classroom_schedules 
      WHERE classroom_id = ? AND schedule_date = ?
    `).all(classroom_id, schedule_date);

    // Overlap validation
    const overlapCheck = checkScheduleOverlap(existingSchedules, { start_time, end_time });
    if (overlapCheck.hasOverlap) {
      return res.status(400).json({ error: overlapCheck.message });
    }

    const result = db.prepare(`
      INSERT INTO classroom_schedules (classroom_id, schedule_date, start_time, end_time, status, title, course_code, faculty_name, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).run(classroom_id, schedule_date, start_time, end_time, status, title || (status === 'Vacant' ? 'Available Study Period' : 'Class / Lecture Session'), course_code || null, faculty_name || null, adminId);

    const created = db.prepare('SELECT * FROM classroom_schedules WHERE schedule_id = ?').get(result.lastInsertRowid);

    return res.status(201).json({
      message: 'Schedule slot added successfully.',
      schedule: {
        ...created,
        formatted_start: formatTo12Hour(created.start_time),
        formatted_end: formatTo12Hour(created.end_time)
      }
    });
  } catch (err) {
    console.error('Error creating schedule slot:', err);
    return res.status(500).json({ error: 'Failed to add schedule slot' });
  }
}

/**
 * Update an existing schedule slot (Admin only)
 */
export function updateScheduleSlot(req, res) {
  try {
    const { id } = req.params;
    const { start_time, end_time, status, title, course_code, faculty_name } = req.body;
    const adminId = req.user.user_id;

    const existing = db.prepare('SELECT * FROM classroom_schedules WHERE schedule_id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Schedule slot not found' });
    }

    const newStart = start_time || existing.start_time;
    const newEnd = end_time || existing.end_time;
    const newStatus = status || existing.status;

    // Check overlap with other slots for the same room and date
    const otherSchedules = db.prepare(`
      SELECT * FROM classroom_schedules 
      WHERE classroom_id = ? AND schedule_date = ? AND schedule_id != ?
    `).all(existing.classroom_id, existing.schedule_date, id);

    const overlapCheck = checkScheduleOverlap(otherSchedules, { start_time: newStart, end_time: newEnd });
    if (overlapCheck.hasOverlap) {
      return res.status(400).json({ error: overlapCheck.message });
    }

    db.prepare(`
      UPDATE classroom_schedules
      SET start_time = ?,
          end_time = ?,
          status = ?,
          title = COALESCE(?, title),
          course_code = COALESCE(?, course_code),
          faculty_name = COALESCE(?, faculty_name),
          updated_by = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE schedule_id = ?
    `).run(newStart, newEnd, newStatus, title, course_code, faculty_name, adminId, id);

    const updated = db.prepare('SELECT * FROM classroom_schedules WHERE schedule_id = ?').get(id);

    return res.json({
      message: 'Schedule slot updated successfully.',
      schedule: {
        ...updated,
        formatted_start: formatTo12Hour(updated.start_time),
        formatted_end: formatTo12Hour(updated.end_time)
      }
    });
  } catch (err) {
    console.error('Error updating schedule slot:', err);
    return res.status(500).json({ error: 'Failed to update schedule slot' });
  }
}

/**
 * Delete a schedule slot (Admin only)
 */
export function deleteScheduleSlot(req, res) {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM classroom_schedules WHERE schedule_id = ?').run(id);
    return res.json({ message: 'Schedule slot removed successfully' });
  } catch (err) {
    console.error('Error deleting schedule slot:', err);
    return res.status(500).json({ error: 'Failed to delete schedule slot' });
  }
}

/**
 * Bulk Publish / Replace Complete Daily Timetable for a Classroom (Admin only)
 * Receives an array of slots: [{ start_time, end_time, status, title, course_code }]
 */
export function bulkSetRoomSchedule(req, res) {
  const transaction = db.transaction((classroomId, scheduleDate, slots, adminId) => {
    // Validate each slot and check for intra-slot overlaps
    for (let i = 0; i < slots.length; i++) {
      const s1 = slots[i];
      if (timeToMinutes(s1.start_time) >= timeToMinutes(s1.end_time)) {
        throw new Error(`Slot ${s1.start_time} - ${s1.end_time}: Start time must be before End time`);
      }
      for (let j = i + 1; j < slots.length; j++) {
        const s2 = slots[j];
        if (timeToMinutes(s1.start_time) < timeToMinutes(s2.end_time) && timeToMinutes(s1.end_time) > timeToMinutes(s2.start_time)) {
          throw new Error(`Conflict detected between slot ${formatTo12Hour(s1.start_time)}-${formatTo12Hour(s1.end_time)} and slot ${formatTo12Hour(s2.start_time)}-${formatTo12Hour(s2.end_time)}`);
        }
      }
    }

    // Delete existing schedules for this date
    db.prepare('DELETE FROM classroom_schedules WHERE classroom_id = ? AND schedule_date = ?').run(classroomId, scheduleDate);

    // Insert new slots
    const insertStmt = db.prepare(`
      INSERT INTO classroom_schedules (classroom_id, schedule_date, start_time, end_time, status, title, course_code, faculty_name, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    for (const slot of slots) {
      insertStmt.run(
        classroomId,
        scheduleDate,
        slot.start_time,
        slot.end_time,
        slot.status,
        slot.title || (slot.status === 'Vacant' ? 'Available Study Period' : 'Class / Lecture Session'),
        slot.course_code || null,
        slot.faculty_name || null,
        adminId
      );
    }
  });

  try {
    const { classroom_id, schedule_date, slots } = req.body;
    const adminId = req.user.user_id;

    if (!classroom_id || !schedule_date || !Array.isArray(slots)) {
      return res.status(400).json({ error: 'Classroom ID, date, and array of slots are required.' });
    }

    transaction(classroom_id, schedule_date, slots, adminId);

    const updatedSchedules = db.prepare(`
      SELECT * FROM classroom_schedules 
      WHERE classroom_id = ? AND schedule_date = ?
      ORDER BY start_time ASC
    `).all(classroom_id, schedule_date);

    return res.json({
      message: `Daily schedule for ${schedule_date} saved and published immediately!`,
      schedules: updatedSchedules.map(s => ({
        ...s,
        formatted_start: formatTo12Hour(s.start_time),
        formatted_end: formatTo12Hour(s.end_time)
      }))
    });
  } catch (err) {
    console.error('Error in bulkSetRoomSchedule:', err);
    return res.status(400).json({ error: err.message || 'Failed to update daily schedule.' });
  }
}

/**
 * Copy schedule from one date to one or more target dates (Admin only)
 */
export function copySchedule(req, res) {
  try {
    const { classroom_id, source_date, target_dates } = req.body;
    const adminId = req.user.user_id;

    if (!classroom_id || !source_date || !Array.isArray(target_dates) || target_dates.length === 0) {
      return res.status(400).json({ error: 'Classroom ID, source date, and array of target dates are required.' });
    }

    const sourceSlots = db.prepare(`
      SELECT * FROM classroom_schedules 
      WHERE classroom_id = ? AND schedule_date = ?
    `).all(classroom_id, source_date);

    if (sourceSlots.length === 0) {
      return res.status(400).json({ error: `No schedule entries found on source date ${source_date} to copy.` });
    }

    const copyTx = db.transaction(() => {
      const deleteStmt = db.prepare('DELETE FROM classroom_schedules WHERE classroom_id = ? AND schedule_date = ?');
      const insertStmt = db.prepare(`
        INSERT INTO classroom_schedules (classroom_id, schedule_date, start_time, end_time, status, title, course_code, faculty_name, updated_by, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `);

      for (const targetDate of target_dates) {
        deleteStmt.run(classroom_id, targetDate);
        for (const slot of sourceSlots) {
          insertStmt.run(
            classroom_id,
            targetDate,
            slot.start_time,
            slot.end_time,
            slot.status,
            slot.title,
            slot.course_code,
            slot.faculty_name,
            adminId
          );
        }
      }
    });

    copyTx();

    return res.json({
      message: `Schedule copied successfully from ${source_date} to ${target_dates.length} date(s).`
    });
  } catch (err) {
    console.error('Error copying schedule:', err);
    return res.status(500).json({ error: 'Failed to copy schedule' });
  }
}

/**
 * Copy schedule across multiple classrooms on the same floor or building (Admin only)
 */
export function copyScheduleToRooms(req, res) {
  try {
    const { source_classroom_id, target_classroom_ids, date } = req.body;
    const adminId = req.user.user_id;

    if (!source_classroom_id || !Array.isArray(target_classroom_ids) || target_classroom_ids.length === 0 || !date) {
      return res.status(400).json({ error: 'Source room ID, target room IDs, and date are required.' });
    }

    const sourceSlots = db.prepare(`
      SELECT * FROM classroom_schedules 
      WHERE classroom_id = ? AND schedule_date = ?
    `).all(source_classroom_id, date);

    if (sourceSlots.length === 0) {
      return res.status(400).json({ error: `Source classroom has no schedule for ${date}.` });
    }

    const copyTx = db.transaction(() => {
      const deleteStmt = db.prepare('DELETE FROM classroom_schedules WHERE classroom_id = ? AND schedule_date = ?');
      const insertStmt = db.prepare(`
        INSERT INTO classroom_schedules (classroom_id, schedule_date, start_time, end_time, status, title, course_code, faculty_name, updated_by, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `);

      for (const targetRoomId of target_classroom_ids) {
        deleteStmt.run(targetRoomId, date);
        for (const slot of sourceSlots) {
          insertStmt.run(
            targetRoomId,
            date,
            slot.start_time,
            slot.end_time,
            slot.status,
            slot.title,
            slot.course_code,
            slot.faculty_name,
            adminId
          );
        }
      }
    });

    copyTx();

    return res.json({
      message: `Schedule replicated to ${target_classroom_ids.length} classroom(s) successfully.`
    });
  } catch (err) {
    console.error('Error replicating schedule across rooms:', err);
    return res.status(500).json({ error: 'Failed to replicate schedule to target rooms.' });
  }
}

/**
 * Download an official sample CSV template for university timetable uploads (Admin only)
 */
export function downloadTimetableTemplate(req, res) {
  try {
    const { date } = req.query;
    const csv = generateSampleTimetableCsv(date);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="lpu-timetable-template.csv"');
    return res.send(csv);
  } catch (err) {
    console.error('Error generating timetable template:', err);
    return res.status(500).json({ error: 'Failed to generate timetable template.' });
  }
}

/**
 * Preview or Publish a University Timetable Spreadsheet (.xlsx / .csv / .tsv) (Admin only)
 */
export async function importTimetableSheet(req, res) {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Please upload a timetable spreadsheet (.xlsx or .csv).' });
    }

    const dryRun = String(req.body?.dry_run ?? 'true').toLowerCase() !== 'false';
    const mode = req.body?.mode === 'merge' ? 'merge' : 'replace';
    const autoFillVacant = String(req.body?.auto_fill_vacant ?? 'true').toLowerCase() === 'true';
    const autoCreateRooms = String(req.body?.auto_create_rooms ?? 'false').toLowerCase() === 'true';
    const defaultDate = req.body?.default_date || new Date().toISOString().split('T')[0];

    const result = await processTimetableSheet({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      defaultDate,
      mode,
      autoFillVacant,
      autoCreateRooms,
      dryRun,
      adminId: req.user.user_id,
    });

    const msg = dryRun
      ? `Preview ready: ${result.summary.totalSlotsReady} slot(s) across ${result.summary.roomsAffected} classroom(s).`
      : `Timetable updated! Published ${result.summary.committedSlots} slot(s) across ${result.summary.roomsAffected} classroom(s).`;

    return res.json({
      message: msg,
      ...result,
    });
  } catch (err) {
    console.error('Error importing timetable sheet:', err);
    return res.status(400).json({ error: err.message || 'Failed to process timetable spreadsheet.' });
  }
}

