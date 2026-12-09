import './config/env.js';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

import { initDatabase } from './config/db.js';
import { closeNeonPool, getNeonConfiguredServices } from './config/neon.js';
import { runSeed } from './seeders/seed.js';
import { getNeonDatabaseStatus, syncSqliteToNeon } from './seeders/migrateNeon.js';
import { authenticateToken, requireAdmin, requireStudent } from './middleware/authMiddleware.js';

// Controllers
import * as authController from './controllers/authController.js';
import * as buildingController from './controllers/buildingController.js';
import * as floorController from './controllers/floorController.js';
import * as classroomController from './controllers/classroomController.js';
import * as scheduleController from './controllers/scheduleController.js';
import * as statsController from './controllers/statsController.js';
import * as libraryController from './controllers/libraryController.js';
import * as reservationController from './controllers/reservationController.js';
import * as neonController from './controllers/neonController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Safe in-memory file upload for university timetable spreadsheets (max 5 MB, no disk writes)
const ALLOWED_SHEET_EXTENSIONS = new Set(['.xlsx', '.csv', '.tsv', '.txt']);
const timetableSheetUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(String(file.originalname || '')).toLowerCase();
    if (!ALLOWED_SHEET_EXTENSIONS.has(ext)) {
      return cb(new Error('Unsupported file type. Please upload an Excel (.xlsx) or CSV (.csv) sheet.'));
    }
    cb(null, true);
  },
});

// Initialize database schema and ensure seed data is loaded
initDatabase();
// Run seed if database is new
try {
  runSeed();
} catch (e) {
  console.log('[INIT] Seeder check complete.');
}

// If Neon Postgres credentials are present, ensure tables and initial data exist in Neon
const neonServices = getNeonConfiguredServices();
if (neonServices.postgresPooled || neonServices.postgresUnpooled) {
  getNeonDatabaseStatus()
    .then(async (status) => {
      const buildingsTable = status.tables?.find((t) => t.name === 'buildings');
      if (status.connected && (!buildingsTable?.existsInNeon || (buildingsTable.neonRows || 0) === 0)) {
        await syncSqliteToNeon();
      }
    })
    .catch((err) => {
      console.error('[NEON INIT] Deferred startup sync skipped:', err.message);
    });
}

// ==========================================
// ROUTES
// ==========================================

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'A Seat To Study - LPU Availability Platform',
    version: '1.0.0',
    time: new Date().toISOString()
  });
});

// Authentication Routes
app.post('/api/auth/student/request-otp', authController.studentRequestOTP);
app.post('/api/auth/student/verify-otp', authController.studentVerifyOTP);
app.post('/api/auth/firebase/google', authController.firebaseGoogleAuth);
app.get('/api/auth/admin/status', authController.getAdminAuthStatus);
app.post('/api/auth/admin/setup', authController.adminInitialSetup);
app.post('/api/auth/admin/login', authController.adminLogin);
app.get('/api/auth/me', authenticateToken, authController.getMe);
app.patch('/api/auth/profile', authenticateToken, authController.updateProfile);

// Student Bookmarks / Favorites
app.get('/api/student/favorites', authenticateToken, authController.getFavorites);
app.post('/api/student/favorites/toggle', authenticateToken, authController.toggleFavorite);

// Buildings Routes
app.get('/api/buildings', buildingController.getAllBuildings);
app.get('/api/buildings/:id', buildingController.getBuildingById);
app.post('/api/buildings', requireAdmin, buildingController.createBuilding);
app.put('/api/buildings/:id', requireAdmin, buildingController.updateBuilding);
app.delete('/api/buildings/:id', requireAdmin, buildingController.deleteBuilding);

// Floors Routes
app.get('/api/floors/building/:buildingId', floorController.getFloorsByBuilding);
app.post('/api/floors/building/:buildingId', requireAdmin, floorController.addFloor);
app.delete('/api/floors/:floorId', requireAdmin, floorController.deleteFloor);

// Classrooms Routes
app.get('/api/classrooms', classroomController.getClassrooms);
app.get('/api/classrooms/:id', classroomController.getClassroomById);
app.post('/api/classrooms', requireAdmin, classroomController.createClassroom);
app.put('/api/classrooms/:id', requireAdmin, classroomController.updateClassroom);
app.patch('/api/classrooms/:id/status', requireAdmin, classroomController.toggleClassroomStatus);

// Schedules Routes
app.get('/api/schedules/template', requireAdmin, scheduleController.downloadTimetableTemplate);
app.post('/api/schedules/import-sheet', requireAdmin, (req, res, next) => {
  timetableSheetUpload.single('sheet')(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE'
        ? 'Spreadsheet file is too large (maximum allowed size is 5 MB).'
        : err.message || 'Invalid file upload.';
      return res.status(400).json({ error: msg });
    }
    next();
  });
}, scheduleController.importTimetableSheet);
app.get('/api/schedules/classroom/:classroomId', scheduleController.getRoomSchedules);
app.post('/api/schedules/slot', requireAdmin, scheduleController.createScheduleSlot);
app.put('/api/schedules/slot/:id', requireAdmin, scheduleController.updateScheduleSlot);
app.delete('/api/schedules/slot/:id', requireAdmin, scheduleController.deleteScheduleSlot);
app.post('/api/schedules/bulk-set', requireAdmin, scheduleController.bulkSetRoomSchedule);
app.post('/api/schedules/copy', requireAdmin, scheduleController.copySchedule);
app.post('/api/schedules/copy-to-rooms', requireAdmin, scheduleController.copyScheduleToRooms);

// Library Routes (Future-Ready)
app.get('/api/library/overview', libraryController.getLibraryOverview);

// Seat Reservation Routes (Students & Admins)
app.get('/api/reservations/settings', authenticateToken, reservationController.getReservationSettings);
app.put('/api/reservations/settings', requireAdmin, reservationController.updateReservationSettings);
app.post('/api/reservations', authenticateToken, reservationController.createReservationRequest);
app.get('/api/reservations/my', authenticateToken, reservationController.getStudentReservations);
app.patch('/api/reservations/:id/cancel', authenticateToken, reservationController.cancelStudentReservation);
app.get('/api/admin/reservations', requireAdmin, reservationController.getAllReservations);
app.patch('/api/admin/reservations/:id/review', requireAdmin, reservationController.reviewReservation);

// Admin Analytics, Student & Administrator Management
app.get('/api/admin/overview-stats', requireAdmin, statsController.getAdminOverviewStats);
app.get('/api/admin/students', requireAdmin, statsController.getStudentsList);
app.get('/api/admin/admins', requireAdmin, authController.listAdmins);
app.post('/api/admin/admins', requireAdmin, authController.createAdminAccount);
app.delete('/api/admin/admins/:id', requireAdmin, authController.deleteAdminAccount);
app.get('/api/admin/neon/status', requireAdmin, neonController.getNeonStatus);
app.post('/api/admin/neon/sync', requireAdmin, neonController.syncToNeon);

// Serve frontend build if in production
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(frontendDist, 'index.html'), err => {
    if (err) {
      res.status(404).send('Frontend build not found or API route does not exist.');
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// Start Server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n======================================================`);
  console.log(`🚀 A Seat To Study - LPU Server running on 0.0.0.0:${PORT}`);
  console.log(`🔗 API Endpoint: http://localhost:${PORT}/api/health`);
  console.log(`======================================================\n`);
});

async function shutdown() {
  server.close(async () => {
    await closeNeonPool();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

