import React, { useState } from 'react';
import { Outlet, Navigate, NavLink } from 'react-router-dom';
import { BarChart3, BookmarkCheck, CalendarRange, DoorOpen, Menu } from 'lucide-react';
import Navbar from './Navbar';
import AdminSidebar from './AdminSidebar';
import { useAuth } from '../context/AuthContext';

const adminMobileTabs = [
  { label: 'Overview', path: '/admin/dashboard', icon: BarChart3 },
  { label: 'Bookings', path: '/admin/reservations', icon: BookmarkCheck },
  { label: 'Schedules', path: '/admin/schedules', icon: CalendarRange },
  { label: 'Rooms', path: '/admin/classrooms', icon: DoorOpen },
];

export default function AdminLayout() {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950">
        <div className="w-8 h-8 border-3 border-sky-600 dark:border-sky-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Strictly enforce administrator access
  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)} />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <AdminSidebar mobileOpen={mobileSidebarOpen} onCloseMobile={() => setMobileSidebarOpen(false)} />
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-20 md:pb-8 min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Tab Navigation */}
      <nav
        aria-label="Admin mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {adminMobileTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                  isActive
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full px-1">{tab.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <Menu className="w-4 h-4 shrink-0" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
