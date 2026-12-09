import db from '../config/db.js';

/**
 * Library Controller - Future-Ready Architecture
 * Keeps database and backend endpoints ready for upcoming real-time seat availability integration
 */

export function getLibraryOverview(req, res) {
  try {
    const sections = db.prepare(`
      SELECT * FROM library_sections 
      ORDER BY section_id ASC
    `).all();

    const totalSeats = sections.reduce((sum, s) => sum + s.total_seats, 0);

    return res.json({
      building: 'Central Library (Block 34-35 Complex)',
      announcement: 'Library Real-Time Occupancy Integration is currently undergoing calibration. Central Circulation Desk is operational 8:00 AM – 11:00 PM.',
      totalSections: sections.length,
      totalSeats,
      operatingHours: '08:00 AM – 11:00 PM (Monday – Sunday)',
      rules: [
        'ID Card Mandatory for Library Turnstile entry',
        'Silence to be strictly maintained in Silent Study Pods',
        'Discussion permitted only in Ground Floor Collaborative Zone',
        'Reservation slots will be activated in the upcoming phase'
      ],
      sections
    });
  } catch (err) {
    console.error('Error fetching library info:', err);
    return res.status(500).json({ error: 'Failed to retrieve library data' });
  }
}
