import readXlsxFile from 'read-excel-file/node';
import db from '../config/db.js';
import {
  OPERATING_START,
  OPERATING_END,
  timeToMinutes,
  minutesToTime,
  formatTo12Hour,
} from './availabilityEngine.js';

const MAX_ROWS = 5000;
const DATE_ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const HEADER_ALIASES = {
  building: ['building', 'buildingno', 'buildingnumber', 'block', 'blockno', 'blocknumber', 'bldg'],
  floor: ['floor', 'floorno', 'floornumber', 'level'],
  room: ['room', 'roomno', 'roomnumber', 'classroom', 'displayname', 'hall', 'venue', 'location', 'roomid', 'roomcode'],
  date: ['date', 'scheduledate', 'classdate', 'timetabledate'],
  day: ['day', 'weekday', 'dayofweek'],
  timeSlot: ['time', 'timeslot', 'timing', 'timings', 'slot', 'period', 'hours', 'interval', 'schedule'],
  startTime: ['starttime', 'start', 'from', 'fromtime', 'begin', 'begintime'],
  endTime: ['endtime', 'end', 'to', 'totime', 'finish', 'finishtime'],
  status: ['status', 'availability', 'state', 'slottype', 'occupancy'],
  title: ['title', 'subject', 'subjectname', 'coursename', 'session', 'description', 'activity', 'class', 'topic'],
  courseCode: ['coursecode', 'subjectcode', 'course', 'code', 'paper', 'papercode'],
  faculty: ['faculty', 'facultyname', 'instructor', 'teacher', 'professor', 'lecturer', 'staff'],
};

const WEEKDAY_MAP = {
  mon: 0, monday: 0,
  tue: 1, tues: 1, tuesday: 1,
  wed: 2, weds: 2, wednesday: 2,
  thu: 3, thur: 3, thurs: 3, thursday: 3,
  fri: 4, friday: 4,
  sat: 5, saturday: 5,
  sun: 6, sunday: 6,
};

function normalizeHeader(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function sanitizeText(value, maxLen = 140) {
  if (value === null || value === undefined) return '';
  let str = String(value)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // Neutralize spreadsheet formula prefixes if present in uploaded cells
  if (/^[=+@]/.test(str)) {
    str = str.replace(/^[=+@]+/, '').trim();
  }
  return str.slice(0, maxLen);
}

/**
 * Clean RFC-4180 CSV/TSV parser supporting quoted commas, escaped quotes, BOM, and CRLF/LF.
 */
function parseDelimitedText(text) {
  const cleaned = text.replace(/^\uFEFF/, '');
  const firstLine = cleaned.split(/\r?\n/).find((line) => line.trim().length > 0) || '';
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;

  let delimiter = ',';
  if (tabCount > commaCount && tabCount >= semiCount) {
    delimiter = '\t';
  } else if (semiCount > commaCount && semiCount > tabCount) {
    delimiter = ';';
  }

  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell !== '')) {
    rows.push(row);
  }

  return rows;
}

/**
 * Convert an Excel file buffer or CSV/TSV buffer into an array of { sheetName, rows }.
 */
async function readUploadedSheets(buffer, originalName) {
  const ext = String(originalName || '').toLowerCase().split('.').pop();
  if (ext === 'xlsx') {
    const sheets = await readXlsxFile(buffer);
    return sheets.map((s) => ({
      sheetName: s.sheet || 'Sheet1',
      rows: Array.isArray(s.data) ? s.data : [],
    }));
  }

  if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
    const text = buffer.toString('utf8');
    return [{ sheetName: originalName || 'Timetable', rows: parseDelimitedText(text) }];
  }

  throw new Error('Unsupported file format. Please upload an Excel (.xlsx) or CSV (.csv) timetable sheet.');
}

function detectHeaderRow(rows) {
  const maxScan = Math.min(rows.length, 12);
  let best = null;

  for (let r = 0; r < maxScan; r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    const map = {};
    for (let c = 0; c < row.length; c++) {
      const key = normalizeHeader(row[c]);
      if (!key) continue;
      for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
        if (map[field] === undefined && aliases.includes(key)) {
          map[field] = c;
          break;
        }
      }
    }

    const hasLocation = map.room !== undefined || map.building !== undefined;
    const hasTime = map.timeSlot !== undefined || (map.startTime !== undefined && map.endTime !== undefined);
    const matchCount = Object.keys(map).length;

    if (hasLocation && hasTime && (!best || matchCount > best.matchCount)) {
      best = { headerRowIndex: r, columnMap: map, matchCount };
    }
  }

  return best;
}

function parseSingleTime(raw) {
  if (raw === null || raw === undefined || raw === '') return null;

  // Excel Date instance for time cells
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const h = raw.getUTCHours();
    const m = raw.getUTCMinutes();
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }

  // Excel fractional day number (e.g. 0.375 -> 09:00)
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw < 1) {
    const totalMins = Math.round(raw * 24 * 60);
    if (totalMins >= 0 && totalMins < 24 * 60) {
      return minutesToTime(totalMins);
    }
  }

  const str = String(raw).trim().toUpperCase().replace(/\./g, ':');
  // Match 12-hour or 24-hour time e.g. "9:00 AM", "09:30", "14:00:00", "2 PM"
  const match = str.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*(AM|PM)?$/);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = match[2] !== undefined ? Number(match[2]) : 0;
  const period = match[3] || null;

  if (minutes < 0 || minutes > 59) return null;

  if (period) {
    if (hours < 1 || hours > 12) return null;
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
  } else if (hours < 0 || hours > 23) {
    return null;
  }

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function parseTimeRange(rawSlot, rawStart, rawEnd) {
  let start = parseSingleTime(rawStart);
  let end = parseSingleTime(rawEnd);

  if ((!start || !end) && rawSlot !== null && rawSlot !== undefined && String(rawSlot).trim() !== '') {
    const text = String(rawSlot).trim();
    const parts = text.split(/\s*(?:-|–|—|\bto\b)\s*/i).filter(Boolean);
    if (parts.length === 2) {
      start = parseSingleTime(parts[0]);
      end = parseSingleTime(parts[1]);

      // Infer PM on afternoon university slots like "1:00 - 2:00" or "9:00 - 1:00"
      if (start && end && timeToMinutes(start) >= timeToMinutes(end)) {
        const endHour = Number(end.split(':')[0]);
        if (endHour >= 1 && endHour <= 7) {
          const endMin = end.split(':')[1];
          end = `${String(endHour + 12).padStart(2, '0')}:${endMin}`;
        }
      }
    }
  }

  if (!start || !end) {
    return { error: 'Invalid or missing time range (use e.g. 09:00 - 10:00 or 9:00 AM - 10:00 AM)' };
  }

  if (timeToMinutes(start) >= timeToMinutes(end)) {
    return { error: `Start time (${start}) must be before End time (${end})` };
  }

  return { startTime: start, endTime: end };
}

function formatUtcDate(dateObj) {
  const y = dateObj.getUTCFullYear();
  const m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function resolveDateForWeekday(weekdayIndex, anchorIsoDate) {
  const [y, m, d] = anchorIsoDate.split('-').map(Number);
  const anchor = new Date(Date.UTC(y, m - 1, d));
  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const anchorMondayOffset = (anchor.getUTCDay() + 6) % 7;
  const monday = new Date(anchor.getTime() - anchorMondayOffset * 86400000);
  const target = new Date(monday.getTime() + weekdayIndex * 86400000);
  return formatUtcDate(target);
}

function parseScheduleDate(rawDate, rawDay, sheetName, defaultDate) {
  if (rawDate !== null && rawDate !== undefined && String(rawDate).trim() !== '') {
    if (rawDate instanceof Date && !Number.isNaN(rawDate.getTime())) {
      return { date: formatUtcDate(rawDate) };
    }
    if (typeof rawDate === 'number' && rawDate > 25000 && rawDate < 90000) {
      // Excel serial date (epoch 1899-12-30)
      const ms = Math.round((rawDate - 25569) * 86400000);
      return { date: formatUtcDate(new Date(ms)) };
    }

    const str = String(rawDate).trim();
    if (DATE_ISO_REGEX.test(str)) {
      return { date: str };
    }

    // DD/MM/YYYY or DD-MM-YYYY
    const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmy) {
      let part1 = Number(dmy[1]);
      let part2 = Number(dmy[2]);
      const year = Number(dmy[3]);
      let day = part1;
      let month = part2;
      if (part2 > 12 && part1 <= 12) {
        month = part1;
        day = part2;
      }
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return { date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
      }
    }

    // Weekday string placed in Date column
    const maybeDay = WEEKDAY_MAP[str.toLowerCase()];
    if (maybeDay !== undefined) {
      return { date: resolveDateForWeekday(maybeDay, defaultDate) };
    }

    return { error: `Unrecognized date "${str}" (use YYYY-MM-DD, DD/MM/YYYY, or weekday name)` };
  }

  if (rawDay !== null && rawDay !== undefined && String(rawDay).trim() !== '') {
    const key = String(rawDay).trim().toLowerCase();
    if (WEEKDAY_MAP[key] !== undefined) {
      return { date: resolveDateForWeekday(WEEKDAY_MAP[key], defaultDate) };
    }
    if (DATE_ISO_REGEX.test(key)) {
      return { date: key };
    }
    return { error: `Unrecognized weekday "${rawDay}"` };
  }

  // Fallback to sheet tab name if it is a weekday (e.g. "Monday")
  const sheetDayKey = String(sheetName || '').trim().toLowerCase();
  if (WEEKDAY_MAP[sheetDayKey] !== undefined) {
    return { date: resolveDateForWeekday(WEEKDAY_MAP[sheetDayKey], defaultDate) };
  }

  return { date: defaultDate };
}

function parseLocation(rawBuilding, rawFloor, rawRoom, sheetName) {
  let buildingNumber = null;
  let roomNumber = '';
  let floorNumber = null;

  if (rawBuilding !== null && rawBuilding !== undefined && String(rawBuilding).trim() !== '') {
    const bMatch = String(rawBuilding).match(/(\d+)/);
    if (bMatch) buildingNumber = Number(bMatch[1]);
  }

  if (rawFloor !== null && rawFloor !== undefined && String(rawFloor).trim() !== '') {
    const fMatch = String(rawFloor).match(/(\d+)/);
    if (fMatch) floorNumber = Number(fMatch[1]);
  }

  const roomText = sanitizeText(rawRoom, 40);
  if (roomText) {
    // Pattern: "25-205", "B25-205", "Block 25 - 205", "34/301"
    const combined = roomText.match(/(?:block|building|bldg|b)?\s*(\d{1,3})\s*[-/]\s*(?:room\s*)?([a-zA-Z0-9]+)/i);
    if (combined) {
      if (!buildingNumber) buildingNumber = Number(combined[1]);
      roomNumber = combined[2].toUpperCase();
    } else {
      roomNumber = roomText.replace(/^(?:room|rm|hall)\s*/i, '').trim().toUpperCase();
    }
  }

  // Fallback building number from sheet tab name like "Block 25" or "Building 34"
  if (!buildingNumber && sheetName) {
    const tabMatch = String(sheetName).match(/(?:block|building|bldg)\s*(\d{1,3})/i);
    if (tabMatch) buildingNumber = Number(tabMatch[1]);
  }

  if (!floorNumber && roomNumber) {
    const firstDigit = roomNumber.match(/^(\d)/);
    if (firstDigit) {
      floorNumber = Number(firstDigit[1]);
    }
  }

  if (!buildingNumber || !roomNumber) {
    return {
      error: `Missing building or room number (use e.g. "25-205" in Room or separate Building & Room columns)`,
    };
  }

  return {
    buildingNumber,
    floorNumber: floorNumber || 1,
    roomNumber,
    displayName: `${buildingNumber}-${roomNumber}`,
  };
}

function parseStatus(rawStatus, title, courseCode) {
  const statusStr = String(rawStatus ?? '').trim().toLowerCase();
  if (['vacant', 'free', 'available', 'open', 'empty', 'study', 'self-study', 'open study', 'gap', 'break'].includes(statusStr)) {
    return 'Vacant';
  }
  if (['occupied', 'busy', 'class', 'lecture', 'lab', 'booked', 'scheduled', 'reserved', 'exam', 'tutorial'].includes(statusStr)) {
    return 'Occupied';
  }

  const combinedText = `${title} ${courseCode}`.trim().toLowerCase();
  if (!combinedText || /\b(vacant|free|open\s*study|available|self[- ]?study)\b/.test(combinedText)) {
    return 'Vacant';
  }
  return 'Occupied';
}

function computeVacantGaps(slots) {
  const opStart = timeToMinutes(OPERATING_START);
  const opEnd = timeToMinutes(OPERATING_END);
  const sorted = [...slots].sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

  const gaps = [];
  let cursor = opStart;

  for (const slot of sorted) {
    const sMin = timeToMinutes(slot.start_time);
    const eMin = timeToMinutes(slot.end_time);
    if (eMin <= opStart || sMin >= opEnd) continue;

    const clampedStart = Math.max(opStart, sMin);
    const clampedEnd = Math.min(opEnd, eMin);

    if (clampedStart - cursor >= 15) {
      gaps.push({
        start_time: minutesToTime(cursor),
        end_time: minutesToTime(clampedStart),
        status: 'Vacant',
        title: 'Open Self-Study Period',
        course_code: null,
        faculty_name: null,
        auto_filled: true,
      });
    }
    cursor = Math.max(cursor, clampedEnd);
  }

  if (opEnd - cursor >= 15) {
    gaps.push({
      start_time: minutesToTime(cursor),
      end_time: minutesToTime(opEnd),
      status: 'Vacant',
      title: 'Open Self-Study Period',
      course_code: null,
      faculty_name: null,
      auto_filled: true,
    });
  }

  return gaps;
}

/**
 * Parse, validate, and optionally commit a university timetable sheet (Excel .xlsx or CSV).
 */
export async function processTimetableSheet({
  buffer,
  originalName,
  defaultDate,
  mode = 'replace',
  autoFillVacant = true,
  autoCreateRooms = false,
  dryRun = true,
  adminId,
}) {
  const safeDefaultDate = DATE_ISO_REGEX.test(String(defaultDate || ''))
    ? String(defaultDate)
    : new Date().toISOString().split('T')[0];

  const safeMode = mode === 'merge' ? 'merge' : 'replace';

  const sheets = await readUploadedSheets(buffer, originalName);
  if (!sheets.length) {
    throw new Error('The uploaded spreadsheet contains no sheets.');
  }

  // Load campus topology once for fast matching
  const allBuildings = db.prepare('SELECT building_id, building_number, name FROM buildings').all();
  const buildingByNum = new Map(allBuildings.map((b) => [Number(b.building_number), b]));

  const allClassrooms = db.prepare(`
    SELECT
      c.classroom_id,
      c.room_number,
      c.display_name,
      c.floor_id,
      f.floor_number,
      b.building_id,
      b.building_number
    FROM classrooms c
    JOIN floors f ON c.floor_id = f.floor_id
    JOIN buildings b ON f.building_id = b.building_id
  `).all();

  const classroomByKey = new Map();
  for (const c of allClassrooms) {
    classroomByKey.set(`${c.building_number}-${String(c.room_number).toUpperCase()}`, c);
    classroomByKey.set(String(c.display_name).toUpperCase(), c);
  }

  const parsedEntries = [];
  const rowErrors = [];
  let totalDataRows = 0;
  let sheetsMatched = 0;

  for (const { sheetName, rows } of sheets) {
    if (!rows || rows.length < 2) continue;

    const header = detectHeaderRow(rows);
    if (!header) continue;
    sheetsMatched++;

    const { headerRowIndex, columnMap } = header;

    for (let r = headerRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      if (!Array.isArray(row) || row.every((cell) => cell === null || cell === undefined || String(cell).trim() === '')) {
        continue;
      }

      totalDataRows++;
      if (totalDataRows > MAX_ROWS) {
        throw new Error(`Spreadsheet exceeds the maximum limit of ${MAX_ROWS} rows per upload.`);
      }

      const rowNumber = r + 1;
      const getVal = (field) => (columnMap[field] !== undefined ? row[columnMap[field]] : undefined);

      const loc = parseLocation(getVal('building'), getVal('floor'), getVal('room'), sheetName);
      if (loc.error) {
        rowErrors.push({ sheet: sheetName, rowNumber, message: loc.error });
        continue;
      }

      const dateRes = parseScheduleDate(getVal('date'), getVal('day'), sheetName, safeDefaultDate);
      if (dateRes.error) {
        rowErrors.push({ sheet: sheetName, rowNumber, room: loc.displayName, message: dateRes.error });
        continue;
      }

      const timeRes = parseTimeRange(getVal('timeSlot'), getVal('startTime'), getVal('endTime'));
      if (timeRes.error) {
        rowErrors.push({ sheet: sheetName, rowNumber, room: loc.displayName, date: dateRes.date, message: timeRes.error });
        continue;
      }

      const rawTitle = sanitizeText(getVal('title'), 140);
      const courseCode = sanitizeText(getVal('courseCode'), 32).toUpperCase() || null;
      const facultyName = sanitizeText(getVal('faculty'), 100) || null;
      const status = parseStatus(getVal('status'), rawTitle, courseCode || '');
      const title =
        rawTitle ||
        (courseCode ? `${courseCode} Lecture` : status === 'Vacant' ? 'Open Self-Study Period' : 'Scheduled University Class');

      const roomKey = `${loc.buildingNumber}-${loc.roomNumber}`;
      const matchedRoom = classroomByKey.get(roomKey) || classroomByKey.get(loc.displayName.toUpperCase()) || null;

      if (!matchedRoom) {
        const bldg = buildingByNum.get(loc.buildingNumber);
        if (!autoCreateRooms) {
          rowErrors.push({
            sheet: sheetName,
            rowNumber,
            room: loc.displayName,
            date: dateRes.date,
            message: bldg
              ? `Classroom ${loc.displayName} does not exist yet (enable "Auto-create missing classrooms" to add it automatically).`
              : `Building ${loc.buildingNumber} does not exist in campus records.`,
          });
          continue;
        }
        if (!bldg) {
          rowErrors.push({
            sheet: sheetName,
            rowNumber,
            room: loc.displayName,
            date: dateRes.date,
            message: `Building ${loc.buildingNumber} does not exist in campus records.`,
          });
          continue;
        }
      }

      parsedEntries.push({
        sheet: sheetName,
        rowNumber,
        classroom_id: matchedRoom ? matchedRoom.classroom_id : null,
        willCreateRoom: !matchedRoom,
        building_number: loc.buildingNumber,
        floor_number: matchedRoom ? matchedRoom.floor_number : loc.floorNumber,
        room_number: loc.roomNumber,
        display_name: matchedRoom ? matchedRoom.display_name : loc.displayName,
        schedule_date: dateRes.date,
        start_time: timeRes.startTime,
        end_time: timeRes.endTime,
        formatted_start: formatTo12Hour(timeRes.startTime),
        formatted_end: formatTo12Hour(timeRes.endTime),
        status,
        title,
        course_code: courseCode,
        faculty_name: facultyName,
        auto_filled: false,
      });
    }
  }

  if (sheetsMatched === 0) {
    throw new Error(
      'Could not detect timetable columns. Include columns for Room (e.g. "Room" or "Building" + "Room") and Time (e.g. "Time Slot" or "Start Time" + "End Time").'
    );
  }

  // Group by (roomKey, date) to validate overlaps and optionally compute vacant gaps
  const groups = new Map();
  for (const entry of parsedEntries) {
    const gKey = `${entry.building_number}-${entry.room_number}__${entry.schedule_date}`;
    if (!groups.has(gKey)) {
      groups.set(gKey, {
        meta: {
          classroom_id: entry.classroom_id,
          willCreateRoom: entry.willCreateRoom,
          building_number: entry.building_number,
          floor_number: entry.floor_number,
          room_number: entry.room_number,
          display_name: entry.display_name,
          schedule_date: entry.schedule_date,
        },
        slots: [],
      });
    }
    groups.get(gKey).slots.push(entry);
  }

  const finalGroups = [];
  const previewRows = [];
  let totalValidFromSheet = 0;
  let totalAutoFilledVacant = 0;
  const roomsTouched = new Set();
  const newRoomsToCreate = new Set();
  const datesTouched = new Set();

  const existingSlotQuery = db.prepare(`
    SELECT schedule_id, start_time, end_time, status
    FROM classroom_schedules
    WHERE classroom_id = ? AND schedule_date = ?
  `);

  for (const group of groups.values()) {
    const sorted = [...group.slots].sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));
    const accepted = [];

    const existingSlots =
      safeMode === 'merge' && group.meta.classroom_id
        ? existingSlotQuery.all(group.meta.classroom_id, group.meta.schedule_date)
        : [];

    for (const slot of sorted) {
      const sMin = timeToMinutes(slot.start_time);
      const eMin = timeToMinutes(slot.end_time);

      // Intra-sheet overlap check
      const sheetConflict = accepted.find(
        (prev) => sMin < timeToMinutes(prev.end_time) && eMin > timeToMinutes(prev.start_time)
      );
      if (sheetConflict) {
        rowErrors.push({
          sheet: slot.sheet,
          rowNumber: slot.rowNumber,
          room: slot.display_name,
          date: slot.schedule_date,
          message: `Overlaps with Row ${sheetConflict.rowNumber} (${sheetConflict.formatted_start} – ${sheetConflict.formatted_end})`,
        });
        continue;
      }

      // Merge-mode overlap check against existing DB slots
      if (safeMode === 'merge' && existingSlots.length > 0) {
        const dbConflict = existingSlots.find(
          (ex) => sMin < timeToMinutes(ex.end_time) && eMin > timeToMinutes(ex.start_time)
        );
        if (dbConflict) {
          rowErrors.push({
            sheet: slot.sheet,
            rowNumber: slot.rowNumber,
            room: slot.display_name,
            date: slot.schedule_date,
            message: `Overlaps with existing schedule (${formatTo12Hour(dbConflict.start_time)} – ${formatTo12Hour(dbConflict.end_time)} ${dbConflict.status})`,
          });
          continue;
        }
      }

      accepted.push(slot);
      totalValidFromSheet++;
    }

    if (accepted.length === 0) continue;

    let combinedSlots = [...accepted];
    if (autoFillVacant && safeMode === 'replace') {
      const gaps = computeVacantGaps(accepted).map((g) => ({
        ...g,
        sheet: group.meta.display_name,
        rowNumber: null,
        classroom_id: group.meta.classroom_id,
        willCreateRoom: group.meta.willCreateRoom,
        building_number: group.meta.building_number,
        floor_number: group.meta.floor_number,
        room_number: group.meta.room_number,
        display_name: group.meta.display_name,
        schedule_date: group.meta.schedule_date,
        formatted_start: formatTo12Hour(g.start_time),
        formatted_end: formatTo12Hour(g.end_time),
      }));
      totalAutoFilledVacant += gaps.length;
      combinedSlots = [...accepted, ...gaps].sort(
        (a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time)
      );
    }

    roomsTouched.add(group.meta.display_name);
    if (group.meta.willCreateRoom) {
      newRoomsToCreate.add(group.meta.display_name);
    }
    datesTouched.add(group.meta.schedule_date);
    finalGroups.push({ meta: group.meta, slots: combinedSlots });

    for (const s of combinedSlots) {
      if (previewRows.length < 300) {
        previewRows.push(s);
      }
    }
  }

  let committedSlots = 0;
  let createdRoomsCount = 0;
  let firstImportedRoom = null;

  if (!dryRun) {
    if (finalGroups.length === 0) {
      throw new Error('No valid timetable slots found to publish. Fix the flagged rows and try again.');
    }

    const commitTx = db.transaction(() => {
      const findFloorStmt = db.prepare('SELECT floor_id FROM floors WHERE building_id = ? AND floor_number = ?');
      const insertFloorStmt = db.prepare('INSERT INTO floors (building_id, floor_number, is_active) VALUES (?, ?, 1)');
      const findRoomStmt = db.prepare('SELECT classroom_id FROM classrooms WHERE floor_id = ? AND room_number = ?');
      const insertRoomStmt = db.prepare(`
        INSERT INTO classrooms (floor_id, room_number, display_name, seating_capacity, room_type, facilities, is_active)
        VALUES (?, ?, ?, 60, 'Lecture Hall', 'Projector, AC, Power Plugs, Wi-Fi', 1)
      `);
      const deleteDayStmt = db.prepare('DELETE FROM classroom_schedules WHERE classroom_id = ? AND schedule_date = ?');
      const insertSlotStmt = db.prepare(`
        INSERT INTO classroom_schedules (
          classroom_id, schedule_date, start_time, end_time, status, title, course_code, faculty_name, updated_by, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `);

      for (const group of finalGroups) {
        let classroomId = group.meta.classroom_id;

        if (!classroomId) {
          const bldg = buildingByNum.get(group.meta.building_number);
          let floor = findFloorStmt.get(bldg.building_id, group.meta.floor_number);
          if (!floor) {
            const fRes = insertFloorStmt.run(bldg.building_id, group.meta.floor_number);
            floor = { floor_id: fRes.lastInsertRowid };
          }
          let room = findRoomStmt.get(floor.floor_id, group.meta.room_number);
          if (!room) {
            const rRes = insertRoomStmt.run(floor.floor_id, group.meta.room_number, group.meta.display_name);
            classroomId = Number(rRes.lastInsertRowid);
            createdRoomsCount++;
          } else {
            classroomId = room.classroom_id;
          }
        }

        if (!firstImportedRoom) {
          firstImportedRoom = {
            building_number: group.meta.building_number,
            floor_number: group.meta.floor_number,
            classroom_id: classroomId,
            display_name: group.meta.display_name,
            schedule_date: group.meta.schedule_date,
          };
        }

        if (safeMode === 'replace') {
          deleteDayStmt.run(classroomId, group.meta.schedule_date);
        }

        for (const slot of group.slots) {
          insertSlotStmt.run(
            classroomId,
            group.meta.schedule_date,
            slot.start_time,
            slot.end_time,
            slot.status,
            slot.title,
            slot.course_code,
            slot.faculty_name,
            adminId
          );
          committedSlots++;
        }
      }
    });

    commitTx();
  }

  return {
    dryRun,
    mode: safeMode,
    autoFillVacant: Boolean(autoFillVacant && safeMode === 'replace'),
    summary: {
      totalRowsParsed: totalDataRows,
      validSheetSlots: totalValidFromSheet,
      autoFilledVacantSlots: totalAutoFilledVacant,
      totalSlotsReady: totalValidFromSheet + totalAutoFilledVacant,
      committedSlots,
      roomsAffected: roomsTouched.size,
      newRoomsToCreate: Array.from(newRoomsToCreate),
      createdRoomsCount,
      datesAffected: Array.from(datesTouched).sort(),
      errorCount: rowErrors.length,
    },
    preview: previewRows,
    previewTruncated: totalValidFromSheet + totalAutoFilledVacant > previewRows.length,
    errors: rowErrors.slice(0, 150),
    firstImportedRoom,
  };
}

/**
 * Generate a ready-to-edit official LPU timetable CSV template.
 */
export function generateSampleTimetableCsv(defaultDate) {
  const targetDate = DATE_ISO_REGEX.test(String(defaultDate || ''))
    ? String(defaultDate)
    : new Date().toISOString().split('T')[0];

  const headers = [
    'Building',
    'Room',
    'Date',
    'Start Time',
    'End Time',
    'Status',
    'Course Code',
    'Title',
    'Faculty',
  ];

  const sampleRows = [
    ['25', '205', targetDate, '09:00', '10:00', 'Occupied', 'CSE320', 'Operating Systems Lecture', 'Dr. R. Sharma'],
    ['25', '205', targetDate, '12:00', '13:00', 'Occupied', 'INT219', 'Front End Web Development', 'Prof. A. Verma'],
    ['25', '205', targetDate, '15:00', '17:00', 'Occupied', 'MTH401', 'Discrete Mathematics', 'Dr. S. Kapoor'],
    ['25', '206', targetDate, '10:00', '12:00', 'Occupied', 'CSE310', 'Java Programming Lab', 'Prof. N. Kaur'],
    ['25', '206', targetDate, '14:00', '16:00', 'Occupied', 'CSE408', 'Design & Analysis of Algorithms', 'Dr. M. Singh'],
    ['26', '101', targetDate, '09:00', '11:00', 'Occupied', 'ECE249', 'Basic Electrical Engineering', 'Dr. P. Gupta'],
    ['26', '101', targetDate, '13:00', '15:00', 'Occupied', 'MEC107', 'Engineering Mechanics', 'Prof. V. Kumar'],
  ];

  return [headers, ...sampleRows]
    .map((cols) =>
      cols
        .map((cell) => {
          const val = String(cell ?? '');
          return /[",\n\r]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val;
        })
        .join(',')
    )
    .join('\n');
}
