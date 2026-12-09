import db from '../config/db.js';

/**
 * Get all floors for a specific building with classroom counts
 */
export function getFloorsByBuilding(req, res) {
  try {
    const { buildingId } = req.params;

    const floors = db.prepare(`
      SELECT 
        f.floor_id, 
        f.building_id, 
        f.floor_number, 
        f.is_active,
        b.building_number,
        b.name as building_name,
        COUNT(c.classroom_id) as total_classrooms
      FROM floors f
      JOIN buildings b ON f.building_id = b.building_id
      LEFT JOIN classrooms c ON f.floor_id = c.floor_id AND c.is_active = 1
      WHERE f.building_id = ?
      GROUP BY f.floor_id
      ORDER BY f.floor_number ASC
    `).all(buildingId);

    return res.json({ floors });
  } catch (err) {
    console.error('Error fetching floors:', err);
    return res.status(500).json({ error: 'Failed to retrieve floors' });
  }
}

/**
 * Add a floor to a building (Admin only)
 */
export function addFloor(req, res) {
  try {
    const { buildingId } = req.params;
    const { floor_number, default_rooms = 9, default_capacity = 60 } = req.body;

    if (!floor_number) {
      return res.status(400).json({ error: 'Floor number is required' });
    }

    const building = db.prepare('SELECT * FROM buildings WHERE building_id = ?').get(buildingId);
    if (!building) {
      return res.status(404).json({ error: 'Building not found' });
    }

    const existing = db.prepare('SELECT * FROM floors WHERE building_id = ? AND floor_number = ?').get(buildingId, floor_number);
    if (existing) {
      return res.status(400).json({ error: `Floor ${floor_number} already exists in Building ${building.building_number}.` });
    }

    const floorRes = db.prepare('INSERT INTO floors (building_id, floor_number, is_active) VALUES (?, ?, 1)').run(buildingId, floor_number);
    const floorId = floorRes.lastInsertRowid;

    // Create default classrooms on this floor
    for (let r = 1; r <= default_rooms; r++) {
      const roomNum = `${floor_number}${String(r).padStart(2, '0')}`;
      const displayName = `${building.building_number}-${roomNum}`;
      db.prepare(`
        INSERT INTO classrooms (floor_id, room_number, display_name, seating_capacity, room_type, is_active)
        VALUES (?, ?, ?, ?, 'Lecture Hall', 1)
      `).run(floorId, roomNum, displayName, default_capacity);
    }

    // Update total_floors count on building if higher
    const maxFloor = db.prepare('SELECT MAX(floor_number) as max_f FROM floors WHERE building_id = ?').get(buildingId);
    if (maxFloor && maxFloor.max_f > building.total_floors) {
      db.prepare('UPDATE buildings SET total_floors = ? WHERE building_id = ?').run(maxFloor.max_f, buildingId);
    }

    const newFloor = db.prepare('SELECT * FROM floors WHERE floor_id = ?').get(floorId);
    return res.status(201).json({ message: `Floor ${floor_number} created with ${default_rooms} classrooms`, floor: newFloor });
  } catch (err) {
    console.error('Error adding floor:', err);
    return res.status(500).json({ error: 'Failed to add floor' });
  }
}

/**
 * Remove a floor (Admin only)
 */
export function deleteFloor(req, res) {
  try {
    const { floorId } = req.params;
    db.prepare('DELETE FROM floors WHERE floor_id = ?').run(floorId);
    return res.json({ message: 'Floor and its classrooms deleted successfully' });
  } catch (err) {
    console.error('Error deleting floor:', err);
    return res.status(500).json({ error: 'Failed to delete floor' });
  }
}
