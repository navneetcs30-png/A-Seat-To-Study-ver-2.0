import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { TimeProvider } from './context/TimeContext';
import IntroAnimation from './components/IntroAnimation';

// Layouts
import StudentLayout from './components/StudentLayout';
import AdminLayout from './components/AdminLayout';

// Student Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import StudentDashboard from './pages/StudentDashboard';
import HallsPage from './pages/HallsPage';
import LibraryPage from './pages/LibraryPage';
import ProfilePage from './pages/ProfilePage';
import MyReservationsPage from './pages/MyReservationsPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import BuildingManagement from './pages/admin/BuildingManagement';
import FloorManagement from './pages/admin/FloorManagement';
import ClassroomManagement from './pages/admin/ClassroomManagement';
import ScheduleManagement from './pages/admin/ScheduleManagement';
import StudentManagement from './pages/admin/StudentManagement';
import AdminSettings from './pages/admin/AdminSettings';
import AdminReservations from './pages/admin/AdminReservations';

import ErrorBoundary from './components/ErrorBoundary';

function RootRedirect() {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-3 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!isAuthenticated) return <LandingPage />;
  if (isAdmin) return <Navigate to="/admin/dashboard" replace />;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <TimeProvider>
              <IntroAnimation />
              <Routes>
                {/* Landing & Public Auth Routes */}
                <Route path="/" element={<RootRedirect />} />
                <Route path="/landing" element={<LandingPage />} />
                <Route path="/login" element={<Login defaultMode="login" />} />
                <Route path="/register" element={<Login defaultMode="register" />} />
                <Route path="/admin/login" element={<AdminLogin />} />

                {/* Student Protected Routes */}
                <Route element={<StudentLayout />}>
                  <Route path="/dashboard" element={<StudentDashboard />} />
                  <Route path="/halls" element={<HallsPage />} />
                  <Route path="/reservations" element={<MyReservationsPage />} />
                  <Route path="/library" element={<LibraryPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                </Route>

                {/* Admin Protected Routes */}
                <Route element={<AdminLayout />}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/admin/reservations" element={<AdminReservations />} />
                  <Route path="/admin/buildings" element={<BuildingManagement />} />
                  <Route path="/admin/floors" element={<FloorManagement />} />
                  <Route path="/admin/classrooms" element={<ClassroomManagement />} />
                  <Route path="/admin/schedules" element={<ScheduleManagement />} />
                  <Route path="/admin/students" element={<StudentManagement />} />
                  <Route path="/admin/settings" element={<AdminSettings />} />
                </Route>

                {/* Fallback */}
                <Route path="*" element={<RootRedirect />} />
              </Routes>
            </TimeProvider>
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
