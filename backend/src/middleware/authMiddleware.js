import jwt from 'jsonwebtoken';
import db from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'lpu_study_seat_jwt_secret_key_2026_super_secure';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired session token' });
    }

    // Verify user exists and is active in database
    const user = db.prepare(
      'SELECT user_id, registration_number, phone_number, username, name, email, role, department, firebase_uid, photo_url, auth_provider, is_active FROM users WHERE user_id = ?'
    ).get(decoded.user_id);
    
    if (!user || !user.is_active) {
      return res.status(403).json({ error: 'User account not found or deactivated' });
    }

    req.user = user;
    next();
  });
}

export function requireAdmin(req, res, next) {
  authenticateToken(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied: Administrator privileges required' });
    }
    next();
  });
}

export function requireStudent(req, res, next) {
  authenticateToken(req, res, () => {
    if (req.user.role !== 'student' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied: Student access required' });
    }
    next();
  });
}
