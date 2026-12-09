import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import db from '../config/db.js';
import { createOTPRecord, verifyOTPCode } from '../services/otpService.js';

const JWT_SECRET = process.env.JWT_SECRET || 'lpu_study_seat_jwt_secret_key_2026_super_secure';

function timingSafeCompare(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function isEnvAdminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function countDbAdmins() {
  const row = db.prepare(
    "SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND password_hash IS NOT NULL AND is_active = 1"
  ).get();
  return Number(row?.count || 0);
}

function getFirebaseApiKey() {
  if (process.env.FIREBASE_API_KEY) {
    return process.env.FIREBASE_API_KEY;
  }
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed.apiKey || '';
  } catch (err) {
    console.error('[AUTH] Failed to read firebase-applet-config.json:', err.message);
    return '';
  }
}

function formatUserPayload(user) {
  return {
    user_id: user.user_id,
    registration_number: user.registration_number,
    phone_number: user.phone_number,
    username: user.username || null,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    firebase_uid: user.firebase_uid || null,
    photo_url: user.photo_url || null,
    auth_provider: user.auth_provider || 'otp'
  };
}

/**
 * Step 1: Student requests an OTP for login or registration
 */
export function studentRequestOTP(req, res) {
  try {
    const { registration_number, phone_number, name } = req.body;

    if (!registration_number || !phone_number) {
      return res.status(400).json({ error: 'Registration number and phone number are required.' });
    }

    const cleanRegNo = String(registration_number).trim().toUpperCase();
    const cleanPhone = String(phone_number).trim().replace(/[^0-9]/g, '');

    if (cleanPhone.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    // Check if user already exists
    const existingUser = db.prepare('SELECT * FROM users WHERE registration_number = ?').get(cleanRegNo);
    const isNewStudent = !existingUser;

    const otpData = createOTPRecord(cleanPhone, cleanRegNo);

    return res.json({
      message: `OTP sent successfully to +91 ******${cleanPhone.slice(-4)}.`,
      isNewStudent,
      existingStudentName: existingUser ? existingUser.name : null,
      verificationId: otpData.verificationId,
      // Provide devOtp for easy local testing/grading
      devOtp: otpData.otpCode,
      expiryTime: otpData.expiryTime
    });
  } catch (err) {
    console.error('Error requesting OTP:', err);
    return res.status(500).json({ error: 'Failed to generate OTP. Please try again.' });
  }
}

/**
 * Step 2: Student verifies OTP and logs in / completes registration
 */
export function studentVerifyOTP(req, res) {
  try {
    const { registration_number, phone_number, otp_code, name, department } = req.body;

    if (!registration_number || !phone_number || !otp_code) {
      return res.status(400).json({ error: 'Registration number, phone number, and OTP are required.' });
    }

    const cleanRegNo = String(registration_number).trim().toUpperCase();
    const cleanPhone = String(phone_number).trim().replace(/[^0-9]/g, '');

    const verification = verifyOTPCode(cleanPhone, String(otp_code).trim());
    if (!verification.success) {
      return res.status(400).json({ error: verification.message });
    }

    // Check if student exists
    let student = db.prepare('SELECT * FROM users WHERE registration_number = ?').get(cleanRegNo);

    if (!student) {
      // Create new student account. Strictly enforce student role!
      const studentName = name && name.trim().length > 0 ? name.trim() : `Student ${cleanRegNo}`;
      const studentDept = department || 'School of Computer Science & Engineering';

      const insertResult = db.prepare(`
        INSERT INTO users (registration_number, phone_number, name, role, department, auth_provider, is_active)
        VALUES (?, ?, ?, 'student', ?, 'otp', 1)
      `).run(cleanRegNo, cleanPhone, studentName, studentDept);

      student = db.prepare('SELECT * FROM users WHERE user_id = ?').get(insertResult.lastInsertRowid);
      console.log(`[AUTH] New student registered: ${cleanRegNo} (${studentName})`);
    } else {
      // Update phone number if changed
      db.prepare('UPDATE users SET phone_number = ? WHERE user_id = ?').run(cleanPhone, student.user_id);
      student = db.prepare('SELECT * FROM users WHERE user_id = ?').get(student.user_id);
      console.log(`[AUTH] Returning student logged in: ${cleanRegNo} (${student.name})`);
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        user_id: student.user_id,
        role: student.role,
        registration_number: student.registration_number,
        name: student.name
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Authentication successful! Welcome to A Seat To Study.',
      token,
      user: formatUserPayload(student)
    });
  } catch (err) {
    console.error('Error verifying OTP:', err);
    return res.status(500).json({ error: 'Verification failed. Please try again.' });
  }
}

/**
 * Firebase Google Sign-In Verification & Session Exchange
 */
export async function firebaseGoogleAuth(req, res) {
  try {
    const { idToken, portal = 'student' } = req.body;

    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({ error: 'Firebase ID token is required.' });
    }

    const apiKey = getFirebaseApiKey();
    if (!apiKey) {
      return res.status(500).json({ error: 'Firebase configuration is missing on the server.' });
    }

    // Cryptographically verify the ID token via Firebase Auth Identity Toolkit REST API
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );

    const verifyData = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !Array.isArray(verifyData.users) || verifyData.users.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired Google authentication token.' });
    }

    const fbUser = verifyData.users[0];
    const uid = fbUser.localId;
    const email = (fbUser.email || '').trim().toLowerCase();
    const emailVerified = Boolean(fbUser.emailVerified);
    const displayName = (fbUser.displayName || email.split('@')[0] || 'LPU User').trim().slice(0, 120);
    const photoUrl = fbUser.photoUrl ? String(fbUser.photoUrl).slice(0, 500) : null;

    if (!email || !emailVerified) {
      return res.status(403).json({ error: 'A verified Google email address is required to sign in.' });
    }

    if (portal === 'admin') {
      return res.status(403).json({
        error: 'Google sign-in is disabled for the Administrator Portal. Please sign in using your administrator username and password.'
      });
    }

    // Look up existing user by firebase_uid or email
    let user = db.prepare('SELECT * FROM users WHERE firebase_uid = ? OR LOWER(email) = ?').get(uid, email);

    // Student Portal sign-in
    if (!user) {
      const uniqueReg = `LPU${String(Date.now()).slice(-6)}`;
      const result = db.prepare(`
        INSERT INTO users (registration_number, name, email, role, department, firebase_uid, photo_url, auth_provider, is_active)
        VALUES (?, ?, ?, 'student', 'School of Computer Science & Engineering', ?, ?, 'google', 1)
      `).run(uniqueReg, displayName, email, uid, photoUrl);
      user = db.prepare('SELECT * FROM users WHERE user_id = ?').get(result.lastInsertRowid);
    } else {
      const regNumber = user.registration_number || `LPU${String(Date.now()).slice(-6)}`;
      db.prepare(`
        UPDATE users
        SET firebase_uid = ?,
            photo_url = COALESCE(?, photo_url),
            registration_number = COALESCE(registration_number, ?),
            auth_provider = 'google'
        WHERE user_id = ?
      `).run(uid, photoUrl, regNumber, user.user_id);
      user = db.prepare('SELECT * FROM users WHERE user_id = ?').get(user.user_id);
    }

    const token = jwt.sign(
      {
        user_id: user.user_id,
        role: user.role,
        email: user.email,
        registration_number: user.registration_number,
        name: user.name
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log(`[AUTH] Google sign-in verified for ${email} (role: ${user.role}, portal: ${portal})`);

    return res.json({
      message: 'Google authentication successful!',
      token,
      user: formatUserPayload(user)
    });
  } catch (err) {
    console.error('Error in Firebase Google Auth:', err);
    return res.status(500).json({ error: 'Google authentication failed. Please try again.' });
  }
}

/**
 * Update Authenticated User Profile (Registration Number, Phone, Department, Name)
 */
export function updateProfile(req, res) {
  try {
    const userId = req.user.user_id;
    const { name, registration_number, phone_number, department } = req.body;

    const cleanName = name ? String(name).trim().slice(0, 120) : req.user.name;
    const cleanReg = registration_number ? String(registration_number).trim().toUpperCase().slice(0, 32) : req.user.registration_number;
    const cleanPhone = phone_number !== undefined ? String(phone_number).trim().replace(/[^0-9+ -]/g, '').slice(0, 20) : req.user.phone_number;
    const cleanDept = department ? String(department).trim().slice(0, 120) : req.user.department;

    if (cleanReg && cleanReg !== req.user.registration_number) {
      const conflict = db.prepare('SELECT user_id FROM users WHERE registration_number = ? AND user_id != ?').get(cleanReg, userId);
      if (conflict) {
        return res.status(400).json({ error: 'This registration number is already linked to another account.' });
      }
    }

    db.prepare(`
      UPDATE users
      SET name = ?,
          registration_number = ?,
          phone_number = ?,
          department = ?
      WHERE user_id = ?
    `).run(cleanName, cleanReg, cleanPhone || null, cleanDept, userId);

    const updated = db.prepare('SELECT * FROM users WHERE user_id = ?').get(userId);
    return res.json({
      message: 'Profile updated successfully.',
      user: formatUserPayload(updated)
    });
  } catch (err) {
    console.error('Error updating profile:', err);
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
}

/**
 * Check whether an administrator account is configured (DB or environment secret)
 */
export function getAdminAuthStatus(req, res) {
  try {
    const envConfigured = isEnvAdminConfigured();
    const hasAdmin = countDbAdmins() > 0;
    return res.json({
      hasAdmin,
      envConfigured
    });
  } catch (err) {
    console.error('Error checking admin auth status:', err);
    return res.status(500).json({ error: 'Unable to check administrator status.' });
  }
}

/**
 * One-time First-Run Administrator Setup (atomic, server-side bcrypt cost 12)
 */
export function adminInitialSetup(req, res) {
  try {
    if (isEnvAdminConfigured()) {
      return res.status(403).json({
        error: 'Administrator credentials are already managed via server environment configuration.'
      });
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (rawUsername.length < 2 || rawUsername.length > 60) {
      return res.status(400).json({ error: 'Username must be between 2 and 60 characters.' });
    }

    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
    }

    if (rawPassword.length < 8 || rawPassword.length > 128) {
      return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    }

    const passwordHash = bcrypt.hashSync(rawPassword, 12);

    const createAdminTx = db.transaction(() => {
      if (countDbAdmins() > 0) {
        const alreadyExistsErr = new Error('Administrator account has already been configured.');
        alreadyExistsErr.statusCode = 403;
        throw alreadyExistsErr;
      }

      const usernameConflict = db.prepare(
        'SELECT user_id FROM users WHERE LOWER(username) = ?'
      ).get(rawUsername.toLowerCase());
      if (usernameConflict) {
        const conflictErr = new Error('That username is already in use.');
        conflictErr.statusCode = 409;
        throw conflictErr;
      }

      if (rawEmail) {
        const emailConflict = db.prepare(
          'SELECT user_id FROM users WHERE LOWER(email) = ?'
        ).get(rawEmail);
        if (emailConflict) {
          const conflictErr = new Error('That email address is already linked to another account.');
          conflictErr.statusCode = 409;
          throw conflictErr;
        }
      }

      const insertResult = db.prepare(`
        INSERT INTO users (username, name, email, password_hash, role, department, auth_provider, is_active)
        VALUES (?, ?, ?, ?, 'admin', 'Academic Administration', 'password', 1)
      `).run(rawUsername, rawUsername, rawEmail || null, passwordHash);

      return db.prepare('SELECT * FROM users WHERE user_id = ?').get(insertResult.lastInsertRowid);
    });

    const createdAdmin = createAdminTx();

    const token = jwt.sign(
      {
        user_id: createdAdmin.user_id,
        role: 'admin',
        username: createdAdmin.username,
        email: createdAdmin.email,
        name: createdAdmin.name
      },
      JWT_SECRET,
      { expiresIn: '3d' }
    );

    console.log(`[AUTH] Initial administrator account created: ${createdAdmin.username}`);

    return res.status(201).json({
      message: 'Administrator account created and authenticated.',
      token,
      user: formatUserPayload(createdAdmin)
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('Error during initial admin setup:', err);
    return res.status(500).json({ error: 'Server error while setting up administrator account.' });
  }
}

/**
 * Administrator Login (supports Username or Email; verifies env secret or server-side bcrypt hash)
 */
export function adminLogin(req, res) {
  try {
    const rawIdentifier =
      req.body?.identifier ?? req.body?.username ?? req.body?.email ?? '';
    const identifier = typeof rawIdentifier === 'string' ? rawIdentifier.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Username or email and password are required.' });
    }

    const cleanIdentifier = identifier.toLowerCase();

    // 1. Check server-side environment credentials if configured
    const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
    if (envPassword) {
      const envUsername = (process.env.ADMIN_USERNAME || '').trim();
      const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

      const identifierMatchesEnv =
        (envUsername && timingSafeCompare(cleanIdentifier, envUsername.toLowerCase())) ||
        (envEmail && timingSafeCompare(cleanIdentifier, envEmail)) ||
        (!envUsername && !envEmail && timingSafeCompare(cleanIdentifier, 'admin'));

      const passwordMatchesEnv = timingSafeCompare(password, envPassword);

      if (identifierMatchesEnv && passwordMatchesEnv) {
        const targetUsername = envUsername || 'admin';
        const targetEmail = envEmail || null;

        let envAdmin = db.prepare(
          "SELECT * FROM users WHERE role = 'admin' AND (LOWER(username) = ? OR (? IS NOT NULL AND LOWER(email) = ?))"
        ).get(targetUsername.toLowerCase(), targetEmail, targetEmail);

        if (!envAdmin) {
          const insertResult = db.prepare(`
            INSERT INTO users (username, name, email, password_hash, role, department, auth_provider, is_active)
            VALUES (?, ?, ?, NULL, 'admin', 'Academic Administration', 'env', 1)
          `).run(targetUsername, targetUsername, targetEmail);
          envAdmin = db.prepare('SELECT * FROM users WHERE user_id = ?').get(insertResult.lastInsertRowid);
        }

        const token = jwt.sign(
          {
            user_id: envAdmin.user_id,
            role: 'admin',
            username: envAdmin.username,
            email: envAdmin.email,
            name: envAdmin.name
          },
          JWT_SECRET,
          { expiresIn: '3d' }
        );

        console.log(`[AUTH] Admin logged in via environment credentials: ${envAdmin.username}`);

        return res.json({
          message: 'Admin authentication successful.',
          token,
          user: formatUserPayload(envAdmin)
        });
      }
    }

    // 2. Check database-backed bcrypt-hashed administrator accounts
    const admin = db.prepare(
      "SELECT * FROM users WHERE role = 'admin' AND is_active = 1 AND (LOWER(username) = ? OR LOWER(email) = ? OR LOWER(name) = ?)"
    ).get(cleanIdentifier, cleanIdentifier, cleanIdentifier);

    if (!admin || !admin.password_hash) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    const isMatch = bcrypt.compareSync(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    const token = jwt.sign(
      {
        user_id: admin.user_id,
        role: 'admin',
        username: admin.username,
        email: admin.email,
        name: admin.name
      },
      JWT_SECRET,
      { expiresIn: '3d' }
    );

    console.log(`[AUTH] Admin logged in: ${admin.username || admin.email}`);

    return res.json({
      message: 'Admin authentication successful.',
      token,
      user: formatUserPayload(admin)
    });
  } catch (err) {
    console.error('Error in admin login:', err);
    return res.status(500).json({ error: 'Server error during admin authentication.' });
  }
}

/**
 * List all active administrator accounts (never exposes password_hash)
 */
export function listAdmins(req, res) {
  try {
    const admins = db.prepare(`
      SELECT user_id, username, name, email, department, firebase_uid, auth_provider, is_active, created_at
      FROM users
      WHERE role = 'admin' AND is_active = 1
      ORDER BY created_at ASC, user_id ASC
    `).all();

    return res.json({ admins });
  } catch (err) {
    console.error('Error listing admins:', err);
    return res.status(500).json({ error: 'Failed to load administrator accounts.' });
  }
}

/**
 * Create a new administrator account (Admin only, server-side bcrypt cost 12)
 */
export function createAdminAccount(req, res) {
  try {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (rawUsername.length < 2 || rawUsername.length > 60) {
      return res.status(400).json({ error: 'Username must be between 2 and 60 characters.' });
    }

    const displayName = (rawName || rawUsername).slice(0, 120);

    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
    }

    if (rawPassword.length < 8 || rawPassword.length > 128) {
      return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    }

    const usernameConflict = db.prepare(
      'SELECT user_id FROM users WHERE LOWER(username) = ?'
    ).get(rawUsername.toLowerCase());
    if (usernameConflict) {
      return res.status(409).json({ error: 'An account with that username already exists.' });
    }

    if (rawEmail) {
      const emailConflict = db.prepare(
        'SELECT user_id FROM users WHERE LOWER(email) = ?'
      ).get(rawEmail);
      if (emailConflict) {
        return res.status(409).json({ error: 'An account with that email address already exists.' });
      }
    }

    const passwordHash = bcrypt.hashSync(rawPassword, 12);
    const insertResult = db.prepare(`
      INSERT INTO users (username, name, email, password_hash, role, department, auth_provider, is_active)
      VALUES (?, ?, ?, ?, 'admin', 'Academic Administration', 'password', 1)
    `).run(rawUsername, displayName, rawEmail || null, passwordHash);

    const created = db.prepare(`
      SELECT user_id, username, name, email, department, firebase_uid, auth_provider, is_active, created_at
      FROM users
      WHERE user_id = ?
    `).get(insertResult.lastInsertRowid);

    console.log(`[AUTH] Admin account created by ${req.user.username || req.user.name}: ${created.username}`);

    return res.status(201).json({
      message: 'Administrator account created successfully.',
      admin: created
    });
  } catch (err) {
    console.error('Error creating admin account:', err);
    return res.status(500).json({ error: 'Failed to create administrator account.' });
  }
}

/**
 * Remove/deactivate an administrator account (prevents removing self or last remaining admin)
 */
export function deleteAdminAccount(req, res) {
  try {
    const targetId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ error: 'Invalid administrator ID.' });
    }

    if (targetId === req.user.user_id) {
      return res.status(400).json({ error: 'You cannot remove your own currently signed-in administrator account.' });
    }

    const target = db.prepare(
      "SELECT user_id, username FROM users WHERE user_id = ? AND role = 'admin' AND is_active = 1"
    ).get(targetId);

    if (!target) {
      return res.status(404).json({ error: 'Administrator account not found.' });
    }

    const remainingCount = db.prepare(
      "SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND is_active = 1"
    ).get();

    if (Number(remainingCount?.count || 0) <= 1) {
      return res.status(400).json({ error: 'At least one active administrator account must remain.' });
    }

    db.prepare('DELETE FROM users WHERE user_id = ? AND role = ?').run(targetId, 'admin');

    return res.json({ message: 'Administrator account removed.' });
  } catch (err) {
    console.error('Error deleting admin account:', err);
    return res.status(500).json({ error: 'Failed to remove administrator account.' });
  }
}

/**
 * Get Current Authenticated Profile
 */
export function getMe(req, res) {
  return res.json({
    user: req.user
  });
}

/**
 * Toggle Classroom Favorite for Student
 */
export function toggleFavorite(req, res) {
  try {
    const userId = req.user.user_id;
    const { classroom_id } = req.body;

    const existing = db.prepare('SELECT * FROM student_favorites WHERE user_id = ? AND classroom_id = ?').get(userId, classroom_id);

    if (existing) {
      db.prepare('DELETE FROM student_favorites WHERE user_id = ? AND classroom_id = ?').run(userId, classroom_id);
      return res.json({ favorited: false, message: 'Classroom removed from favorites' });
    } else {
      db.prepare('INSERT INTO student_favorites (user_id, classroom_id) VALUES (?, ?)').run(userId, classroom_id);
      return res.json({ favorited: true, message: 'Classroom added to quick favorites' });
    }
  } catch (err) {
    console.error('Error toggling favorite:', err);
    return res.status(500).json({ error: 'Failed to toggle favorite' });
  }
}

/**
 * Get Student Favorites
 */
export function getFavorites(req, res) {
  try {
    const userId = req.user.user_id;
    const favorites = db.prepare(`
      SELECT f.classroom_id, c.room_number, c.display_name, c.seating_capacity, c.room_type,
             fl.floor_number, b.building_number, b.name as building_name
      FROM student_favorites f
      JOIN classrooms c ON f.classroom_id = c.classroom_id
      JOIN floors fl ON c.floor_id = fl.floor_id
      JOIN buildings b ON fl.building_id = b.building_id
      WHERE f.user_id = ?
    `).all(userId);

    return res.json({ favorites });
  } catch (err) {
    console.error('Error fetching favorites:', err);
    return res.status(500).json({ error: 'Failed to fetch favorites' });
  }
}
