# A Seat To Study
### Smart Study Space Availability Management System for Lovely Professional University (LPU)

> **"Find Your Space. Focus on Your Future."**

---

## 📌 Executive Overview

**A Seat To Study** is a modern, responsive, and university-grade web application designed exclusively for **Lovely Professional University (LPU)**. It solves a daily challenge faced by thousands of university students across LPU's vast campus: finding empty classrooms and available study spaces to sit, revise, and work between lectures.

By providing real-time classroom vacancy calculations based on official academic schedules, students can instantly locate available classrooms across **Buildings 25 through 38** without wandering between academic blocks and floors.

---

## 🏛️ University Infrastructure Architecture

The platform models LPU's physical academic blocks:
- **Buildings Supported**: Buildings 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, and 38 (14 total academic blocks).
- **Template Architecture (Building 25 Benchmark)**:
  - Total Floors: **6**
  - Classrooms per Floor: **9** (e.g. Floor 1: 101–109, Floor 2: 201–209, Floor 6: 601–609)
  - Total Classrooms per Building: **54**
  - Seating Capacity per Classroom: **60 Seats**
  - Operating Hours: **9:00 AM – 5:00 PM**
  - Total Campus Capacity: **756 classrooms, 45,360 study seats**
- **Administrator Flexibility**: Administrators have complete control to add buildings, configure floor counts, add classrooms, adjust capacities, and toggle room active states.

---

## 🔐 Authentication & Role-Based Access Control (RBAC)

### 1. Student Portal (Mobile OTP-Based)
- **Login / Registration**:
  1. Student enters **University Registration Number** (e.g. `12015432`) and **Registered Mobile Number** (e.g. `9876543210`).
  2. System generates a secure 6-digit OTP (expires in 10 minutes) and delivers it via SMS simulation.
  3. Student verifies the OTP.
  4. System logs in returning students or provisions a verified student profile.
  5. Student is issued a JWT session token and redirected to the **Student Dashboard**.
- **Quick Demo Access**: Instant 1-click **"Quick Fill Demo Student"** and OTP auto-fill button.

### 2. Administrator Portal
- **Dedicated Route**: `/admin/login`
- **Security**: Strict role-based middleware (`requireAdmin`) guards all admin API endpoints. Students cannot register as administrators or access administrative routes.
- **Default Admin Credentials**:
  - **Email**: `admin@lpu.co.in`
  - **Password**: `admin123`
  - **Department**: `LPU Space Allocation & Timetable Cell`

---

## ⚡ Classroom Availability Calculation Engine

The availability engine strictly enforces university business rules:
- **Operating Hours**: 9:00 AM – 5:00 PM.
- **Date-Specific**: Supports individual timetables for every date (`YYYY-MM-DD`).
- **Real-Time Evaluation**: Computes the active slot based on the current minute or any user-simulated time.

### Visually Distinct Status Indicators
| Status | Color | Condition | Display Information |
|---|---|---|---|
| **VACANT** | **GREEN** | Current slot is marked Vacant and ends in > 25 mins | Available interval (e.g. `10:00 AM – 12:00 PM`), next occupied time (e.g. `12:00 PM`), and remaining duration. |
| **OCCUPIED** | **RED** | Current slot is marked Occupied by a scheduled lecture | Lecture in session, remaining duration, and next vacant interval. |
| **UPCOMING / ENDING SOON** | **YELLOW** | Current slot is Vacant, but an occupied class starts within 25 minutes | Warning indicator, next lecture start time, and countdown. |
| **SCHEDULE NOT UPDATED** | **GREY** | Administrator has not published a schedule for this room/time | Strict University Rule: **An unupdated schedule is never assumed to be vacant.** |
| **CAMPUS CLOSED** | **GREY** | Current time is outside 9:00 AM – 5:00 PM | Campus closed banner. |

### Timetable Overlap Prevention
- The backend rejects any attempt to publish overlapping or conflicting time slots for the same room on the same date with HTTP 400 Bad Request.

---

## 💻 Application Features

### A. Student Experience
- **Personalized Dashboard**: Personalized greeting, live campus operating hours badge, quick statistics, and recently bookmarked favorite study rooms.
- **Building Selection Grid**: Interactive cards for Buildings 25–38 with floor counts and live vacancy badges.
- **Classrooms & Halls Explorer**:
  - Filter by Building (25–38) and Floor (1–6).
  - Filter by Current Status (Vacant, Occupied, Upcoming, Schedule Not Updated).
  - Filter by Minimum Seating Capacity (40+, 60+).
  - Global Search by room number (e.g. `205`, `103`, `34-201`).
- **Interactive Timetable Modal**: Click any room card to inspect the full 9:00 AM – 5:00 PM daily lecture schedule, active slot highlight, faculty, and room amenities (AC, Wi-Fi, Projector, Power Plugs).
- **Time Navigator & Simulator**: Test and preview room availability at any custom time or date (e.g. simulate 10:30 AM to see Room 205 vacant!) or synchronize with live ticking clock.
- **Central Library Hub**: Dedicated future-ready section detailing library floors, study pod rules, and circulation hours.
- **Student Seat Reservation**:
  - Request to reserve a study seat in any vacant classroom during free periods.
  - Choose booking date, start time, end time, purpose (e.g. Exam Prep, Group Project), and seat preference (e.g. Window Desk, Power Outlet Pod).
  - System automatically calculates duration and strictly enforces the **Maximum Allowed Time** set by the administrator.
  - Real-time status tracking: `PENDING APPROVAL`, `RESERVED & APPROVED`, `DECLINED`, or `CANCELLED`.
  - Accessible via the **"Seat Reservations"** sidebar tab or 1-click **"Reserve"** button on any classroom card or timetable slot.

### B. Administrator Experience
- **Overview Analytics**: Interactive KPIs (Total Buildings, Floors, Classrooms, Vacant Rooms, Occupied Rooms, Unupdated Timetables, Free Seats) with distribution progress charts and recent activity audit log.
- **Seat Reservation Administration & Policy Control**:
  - **Configure Maximum Allowed Reservation Time**: Administrator sets the maximum booking window (e.g. 30m, 60m, 90m, 120m, 180m, 240m). Any student attempt to exceed this threshold is immediately rejected.
  - **Review Student Requests**: Review pending seat booking requests, view student registration number, phone, and purpose.
  - **Approve / Decline**: 1-click approve (with assigned desk and remarks) or decline with academic feedback.
- **Building Management**: Add, edit, or remove buildings; configure floor count and room capacity defaults.
- **Floor Management**: Manage building storeys, view classroom counts per floor, and add new floors.
- **Classroom Management**: Add new rooms, update seating capacity, modify room types (Lecture Hall, Computer Lab, Smart Seminar Hall), and toggle active/inactive status.
- **Timetable Scheduler (Core Tool)**:
  - Timetable selector: Building → Floor → Classroom → Date.
  - Add individual slot with instant overlap conflict detection.
  - "Load Room 205 Preset" button: 1-click loads official demo timetable pattern.
  - "Mark Full Day Vacant" button: 1-click clears room for whole day study.
  - "Copy to Target Dates": Replicate timetable across upcoming days.
  - "Replicate to Floor": Bulk-copy timetable to all classrooms on a floor.
  - Instant live reflection on student dashboard without server restarts.
- **Student Management Directory**: View all registered students with verified mobile numbers and departments.

---

## 🛠️ Technology Stack

- **Frontend**:
  - React 19 + Vite 5
  - Tailwind CSS 3
  - Lucide React Icons
  - React Router 7
  - Canvas Confetti
- **Backend**:
  - Node.js (v20)
  - Express.js
  - JSON Web Tokens (JWT) & bcryptjs
  - RESTful APIs with input validation and error handling
- **Database**:
  - SQLite (via `better-sqlite3` v11)
  - Fully normalized relational schema with foreign key cascades, WAL mode, and indexes.

---

## 🚀 Running the Application

### Prerequisites
- Node.js (v20 or higher)
- npm

### 1. Install Dependencies
```bash
# In the project root directory
npm install

# In the frontend directory
cd frontend
npm install
cd ..
```

### 2. Initialize and Seed the Database
```bash
npm run seed
```
This initializes all 14 university buildings (25–38), 84 floors, 756 classrooms, the default administrator (`admin@lpu.co.in`), demo student (`12015432`), and pre-populates schedules for Room 25-205 and surrounding rooms.

### 3. Build & Run
You can run the full-stack app in production or development mode:

**Production Mode (Unified Single Port 5000):**
```bash
npm run build --prefix frontend
npm start
```
Access the application at: **`http://localhost:5000`**

**Development Mode (Live HMR on port 3000 + Backend on port 5000):**
```bash
# Terminal 1: Backend
npm run server

# Terminal 2: Frontend
npm run client
```
Access the frontend at: **`http://localhost:3000`** (auto-proxies `/api` to port 5000).

---

## 🧪 Verification & Test Suite

All 20 test assertions verified:
- [x] Server health check online
- [x] OTP generation & verification flow
- [x] Building 25, Floor 2, Room 205 capacity = 60 seats
- [x] Room 205 status at 10:30 AM = VACANT (10:00 AM – 12:00 PM, Next Occupied: 12:00 PM)
- [x] Room 205 status at 09:30 AM = OCCUPIED (Next Vacant: 10:00 AM)
- [x] Unupdated schedule rooms strictly marked GREY and never assumed vacant
- [x] Admin login authentication & JWT generation
- [x] Complete campus infrastructure counts (14 buildings, 84 floors, 756 classrooms)
- [x] Role-Based Access Control (students blocked from administrative routes)
- [x] Overlapping schedule prevention (HTTP 400 rejection)
- [x] Full-stack production build served cleanly
