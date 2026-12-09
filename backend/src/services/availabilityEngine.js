/**
 * Availability Engine for "A Seat To Study"
 * Lovely Professional University (LPU)
 * University Operating Hours: 9:00 AM to 5:00 PM
 */

export const OPERATING_START = "09:00";
export const OPERATING_END = "17:00";

// Helper: convert HH:MM to minutes from midnight
export function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + (minutes || 0);
}

// Helper: convert minutes from midnight to HH:MM (24-hour)
export function minutesToTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

// Helper: format 24h HH:MM to 12h readable "10:00 AM"
export function formatTo12Hour(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const displayHour = h % 12 === 0 ? 12 : h % 12;
  return `${displayHour}:${String(m).padStart(2, '0')} ${period}`;
}

// Helper: format duration in minutes to readable "1 hr 30 mins"
export function formatDuration(minutes) {
  if (minutes <= 0) return '0 mins';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs} hr ${mins} mins`;
  if (hrs > 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${mins} mins`;
}

/**
 * Check if a proposed time slot overlaps with existing slots for a room on the same date.
 * Returns { hasOverlap: boolean, conflictingEntry?: object }
 */
export function checkScheduleOverlap(existingSchedules, newSlot, excludeScheduleId = null) {
  const newStartMin = timeToMinutes(newSlot.start_time);
  const newEndMin = timeToMinutes(newSlot.end_time);

  if (newStartMin >= newEndMin) {
    return {
      hasOverlap: true,
      message: 'Start time must be strictly before End time.'
    };
  }

  for (const item of existingSchedules) {
    if (excludeScheduleId && item.schedule_id === Number(excludeScheduleId)) {
      continue;
    }
    const itemStartMin = timeToMinutes(item.start_time);
    const itemEndMin = timeToMinutes(item.end_time);

    // Overlap condition: NOT (newEnd <= itemStart || newStart >= itemEnd)
    if (newStartMin < itemEndMin && newEndMin > itemStartMin) {
      return {
        hasOverlap: true,
        conflictingEntry: item,
        message: `Schedule overlaps with existing slot: ${formatTo12Hour(item.start_time)} - ${formatTo12Hour(item.end_time)} (${item.status})`
      };
    }
  }

  return { hasOverlap: false };
}

/**
 * Compute availability for a classroom given its schedules and query parameters.
 * @param {Array} schedules - List of schedule records for the given date
 * @param {string} queryTime - HH:MM (e.g. "10:30") or null to use system time
 * @param {string} queryDate - YYYY-MM-DD
 */
export function computeClassroomAvailability(schedules = [], queryTime = null, queryDate = null) {
  const now = new Date();
  
  // Format current time if not provided
  const currentTime = queryTime || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const currentMinutes = timeToMinutes(currentTime);
  const opStartMin = timeToMinutes(OPERATING_START);
  const opEndMin = timeToMinutes(OPERATING_END);

  const isOperatingHours = currentMinutes >= opStartMin && currentMinutes < opEndMin;

  // Rule: If the administrator has not updated a classroom schedule, display "Schedule Not Updated" instead of assuming it is vacant.
  if (!schedules || schedules.length === 0) {
    return {
      status: 'NOT_UPDATED',
      statusLabel: 'Schedule Not Updated',
      statusColor: 'grey', // Grey indicator
      isAvailable: false,
      currentSlot: null,
      availableTime: null,
      nextOccupiedTime: null,
      nextVacantTime: null,
      remainingMinutes: 0,
      remainingDuration: 'N/A',
      currentTimeFormatted: formatTo12Hour(currentTime),
      isOperatingHours,
      schedules: []
    };
  }

  // Sort schedules chronologically
  const sortedSchedules = [...schedules].sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

  // Find slot that contains queryTime
  const activeSlot = sortedSchedules.find(slot => {
    const sMin = timeToMinutes(slot.start_time);
    const eMin = timeToMinutes(slot.end_time);
    return currentMinutes >= sMin && currentMinutes < eMin;
  });

  // Find future slots after queryTime
  const futureSlots = sortedSchedules.filter(slot => timeToMinutes(slot.start_time) >= currentMinutes);
  const nextOccupiedSlot = futureSlots.find(s => s.status.toLowerCase() === 'occupied');
  const nextVacantSlot = futureSlots.find(s => s.status.toLowerCase() === 'vacant');

  // If outside operating hours
  if (!isOperatingHours) {
    return {
      status: 'CLOSED',
      statusLabel: 'Campus Closed (Hours: 9 AM - 5 PM)',
      statusColor: 'grey',
      isAvailable: false,
      currentSlot: null,
      availableTime: null,
      nextOccupiedTime: nextOccupiedSlot ? formatTo12Hour(nextOccupiedSlot.start_time) : null,
      nextVacantTime: nextVacantSlot ? formatTo12Hour(nextVacantSlot.start_time) : null,
      remainingMinutes: 0,
      remainingDuration: 'Outside Operating Hours',
      currentTimeFormatted: formatTo12Hour(currentTime),
      isOperatingHours: false,
      schedules: sortedSchedules.map(s => ({
        ...s,
        formattedStart: formatTo12Hour(s.start_time),
        formattedEnd: formatTo12Hour(s.end_time)
      }))
    };
  }

  // If no entry exists for this specific interval in the schedule
  if (!activeSlot) {
    return {
      status: 'NOT_UPDATED',
      statusLabel: 'Schedule Not Updated for Current Time',
      statusColor: 'grey',
      isAvailable: false,
      currentSlot: null,
      availableTime: null,
      nextOccupiedTime: nextOccupiedSlot ? formatTo12Hour(nextOccupiedSlot.start_time) : null,
      nextVacantTime: nextVacantSlot ? formatTo12Hour(nextVacantSlot.start_time) : null,
      remainingMinutes: 0,
      remainingDuration: 'N/A',
      currentTimeFormatted: formatTo12Hour(currentTime),
      isOperatingHours: true,
      schedules: sortedSchedules.map(s => ({
        ...s,
        formattedStart: formatTo12Hour(s.start_time),
        formattedEnd: formatTo12Hour(s.end_time)
      }))
    };
  }

  // Active slot exists!
  const slotStartMin = timeToMinutes(activeSlot.start_time);
  const slotEndMin = timeToMinutes(activeSlot.end_time);
  const remainingMinutes = Math.max(0, slotEndMin - currentMinutes);
  const remainingDuration = formatDuration(remainingMinutes);

  const availableTimeStr = `${formatTo12Hour(activeSlot.start_time)} – ${formatTo12Hour(activeSlot.end_time)}`;
  const nextOccupiedTimeStr = nextOccupiedSlot ? formatTo12Hour(nextOccupiedSlot.start_time) : (activeSlot.status.toLowerCase() === 'vacant' && slotEndMin <= opEndMin ? formatTo12Hour(activeSlot.end_time) : null);
  const nextVacantTimeStr = nextVacantSlot ? formatTo12Hour(nextVacantSlot.start_time) : null;

  if (activeSlot.status.toLowerCase() === 'occupied') {
    return {
      status: 'OCCUPIED',
      statusLabel: 'Occupied',
      statusColor: 'red', // Red indicator
      isAvailable: false,
      currentSlot: activeSlot,
      availableTime: null,
      nextOccupiedTime: null,
      nextVacantTime: nextVacantTimeStr,
      remainingMinutes,
      remainingDuration: `Class ends in ${remainingDuration}`,
      currentTimeFormatted: formatTo12Hour(currentTime),
      isOperatingHours: true,
      schedules: sortedSchedules.map(s => ({
        ...s,
        formattedStart: formatTo12Hour(s.start_time),
        formattedEnd: formatTo12Hour(s.end_time)
      }))
    };
  }

  // Active slot is Vacant
  // Check if upcoming class begins soon (within 25-30 minutes)
  const isEndingSoon = remainingMinutes <= 25;

  if (isEndingSoon) {
    return {
      status: 'UPCOMING',
      statusLabel: 'Upcoming Class / Ending Soon',
      statusColor: 'yellow', // Yellow indicator
      isAvailable: true,
      currentSlot: activeSlot,
      availableTime: availableTimeStr,
      nextOccupiedTime: nextOccupiedTimeStr || formatTo12Hour(activeSlot.end_time),
      nextVacantTime: null,
      remainingMinutes,
      remainingDuration: `${remainingDuration} remaining`,
      currentTimeFormatted: formatTo12Hour(currentTime),
      isOperatingHours: true,
      schedules: sortedSchedules.map(s => ({
        ...s,
        formattedStart: formatTo12Hour(s.start_time),
        formattedEnd: formatTo12Hour(s.end_time)
      }))
    };
  }

  // Normal Vacant
  return {
    status: 'VACANT',
    statusLabel: 'Vacant',
    statusColor: 'green', // Green indicator
    isAvailable: true,
    currentSlot: activeSlot,
    availableTime: availableTimeStr,
    nextOccupiedTime: nextOccupiedTimeStr,
    nextVacantTime: null,
    remainingMinutes,
    remainingDuration: `${remainingDuration} remaining`,
    currentTimeFormatted: formatTo12Hour(currentTime),
    isOperatingHours: true,
    schedules: sortedSchedules.map(s => ({
      ...s,
      formattedStart: formatTo12Hour(s.start_time),
      formattedEnd: formatTo12Hour(s.end_time)
    }))
  };
}
