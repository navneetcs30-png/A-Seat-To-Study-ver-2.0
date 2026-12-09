import db from '../config/db.js';

/**
 * Get all buildings with their floor count and classroom count
 */
export function getAllBuildings(req, res) {
  try {
    const buildings = db.prepare(`
      SELECT 
        b.building_id,
        b.building_number,
        b.name,
        b.total_floors,
        b.description,
        b.is_active,
        COUNT(DISTINCT f.floor_id) as actual_floors_count,
        COUNT(DISTINCT c.classroom_id) as total_classrooms_count
      FROM buildings b
      LEFT JOIN floors f ON b.building_id = f.building_id AND f.is_active = 1
      LEFT JOIN classrooms c ON f.floor_id = c.floor_id AND c.is_active = 1
      WHERE b.is_active = 1
      GROUP BY b.building_id
      ORDER BY b.building_number ASC
    `).all();

    return res.json({ buildings });
  } catch (err) {
    console.error('Error fetching buildings:', err);
    return res.status(500).json({ error: 'Failed to retrieve university buildings' });
  }
}

/**
 * Get single building details with its floors and classrooms
 */
export function getBuildingById(req, res) {
  try {
    const { id } = req.params;
    const building = db.prepare('SELECT * FROM buildings WHERE building_id = ? OR building_number = ?').get(id, id);

    if (!building) {
      return res.status(404).json({ error: 'Building not found' });
    }

    const floors = db.prepare(`
      SELECT 
        f.floor_id, 
        f.floor_number, 
        f.is_active,
        COUNT(c.classroom_id) as total_classrooms
      FROM floors f
      LEFT JOIN classrooms c ON f.floor_id = c.floor_id AND c.is_active = 1
      WHERE f.building_id = ? AND f.is_active = 1
      GROUP BY f.floor_id
      ORDER BY f.floor_number ASC
    `).all(building.building_id);

    return res.json({ building, floors });
  } catch (err) {
    console.error('Error fetching building details:', err);
    return res.status(500).json({ error: 'Failed to retrieve building details' });
  }
}

/**
 * Add a new building (Admin only)
 */
export function createBuilding(req, res) {
  try {
    const { building_number, name, total_floors, description, default_rooms_per_floor, default_capacity } = req.body;

    if (!building_number) {
      return res.status(400).json({ error: 'Building number is required (e.g. 39)' });
    }

    const existing = db.prepare('SELECT * FROM buildings WHERE building_number = ?').get(building_number);
    if (existing) {
      return res.status(400).json({ error: `Building ${building_number} already exists in the system.` });
    }

    const buildingName = name || `Block ${building_number} - Academic Complex`;
    const floorsCount = parseInt(total_floors, 10) || 6;
    const roomsPerFloor = parseInt(default_rooms_per_floor, 10) || 9;
    const roomCapacity = parseInt(default_capacity, 10) || 60;

    const result = db.prepare(`
      INSERT INTO buildings (building_number, name, total_floors, description, is_active)
      VALUES (?, ?, ?, ?, 1)
    `).run(building_number, buildingName, floorsCount, description || '');

    const newBuildingId = result.lastInsertRowid;

    // Automatically create floors and default classrooms if requested
    for (let f = 1; f <= floorsCount; f++) {
      const floorResult = db.prepare(`
        INSERT INTO floors (building_id, floor_number, is_active)
        VALUES (?, ?, 1)
      `).run(newBuildingId, f);
      const floorId = floorResult.lastInsertRowid;

      for (let r = 1; r <= roomsPerFloor; r++) {
        const roomNum = `${f}${String(r).padStart(2, '0')}`; // e.g. 101, 205
        const displayName = `${building_number}-${roomNum}`;
        db.prepare(`
          INSERT INTO classrooms (floor_id, room_number, display_name, seating_capacity, room_type, is_active)
          VALUES (?, ?, ?, ?, 'Lecture Hall', 1)
        `).run(floorId, roomNum, displayName, roomCapacity);
      }
    }

    const createdBuilding = db.prepare('SELECT * FROM buildings WHERE building_id = ?').get(newBuildingId);

    return res.status(201).json({
      message: `Building ${building_number} successfully created with ${floorsCount} floors and ${floorsCount * roomsPerFloor} classrooms.`,
      building: createdBuilding
    });
  } catch (err) {
    console.error('Error creating building:', err);
    return res.status(500).json({ error: 'Failed to create building' });
  }
}

/**
 * Update building details (Admin only)
 */
export function updateBuilding(req, res) {
  try {
    const { id } = req.params;
    const { name, total_floors, description, is_active } = req.body;

    const building = db.prepare('SELECT * FROM buildings WHERE building_id = ?').get(id);
    if (!building) {
      return res.status(404).json({ error: 'Building not found' });
    }

    db.prepare(`
      UPDATE buildings
      SET name = COALESCE(?, name),
          total_floors = COALESCE(?, total_floors),
          description = COALESCE(?, description),
          is_active = COALESCE(?, is_active)
      WHERE building_id = ?
    `).run(name, total_floors, description, is_active, id);

    const updated = db.prepare('SELECT * FROM buildings WHERE building_id = ?').get(id);
    return res.json({ message: 'Building updated successfully', building: updated });
  } catch (err) {
    console.error('Error updating building:', err);
    return res.status(500).json({ error: 'Failed to update building' });
  }
}

/**
 * Delete / Deactivate Building (Admin only)
 */
export function deleteBuilding(req, res) {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM buildings WHERE building_id = ?').run(id);
    return res.json({ message: 'Building deleted successfully' });
  } catch (err) {
    console.error('Error deleting building:', err);
    return res.status(500).json({ error: 'Failed to delete building' });
  }
}
