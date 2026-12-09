import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Clock,
  LogOut,
  SlidersHorizontal,
  Menu,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTime } from '../context/TimeContext';
import { useTheme } from '../context/ThemeContext';
import TimeSliderModal from './TimeSliderModal';
import Logo from './Logo';
import ThemeSwitcher from './ThemeSwitcher';

export default function Navbar({ onToggleMobileSidebar }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { isLive, displayTime, selectedDate } = useTime();
  const { isDarkMode } = useTheme();
  const [timeModalOpen, setTimeModalOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-3">
            {/* Left: Mobile hamburger & Brand Logo */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              {onToggleMobileSidebar && (
                <button
                  type="button"
                  onClick={onToggleMobileSidebar}
                  aria-label="Toggle navigation sidebar"
                  className="md:hidden h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  <Menu className="w-5 h-5" />
                </button>
              )}

              <Logo
                variant="horizontal"
                size="md"
                theme={isDarkMode ? 'dark' : 'light'}
                showSubtext={true}
              />
            </div>

            {/* Right: Time Controller, Theme Switcher, Account Cluster */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTimeModalOpen(true)}
                className={`inline-flex items-center gap-1.5 sm:gap-2 h-9 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isLive
                    ? 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    : 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20'
                }`}
                title="Change schedule date or inspect a custom time"
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isLive ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <Clock className="hidden sm:block w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="font-mono font-bold tabular-nums">{displayTime}</span>
                <span className="text-slate-300 dark:text-slate-600 hidden lg:inline">|</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono font-medium hidden lg:inline tabular-nums">
                  {selectedDate}
                </span>
                <SlidersHorizontal className="w-3 h-3 text-slate-400 shrink-0" />
              </button>

              <ThemeSwitcher variant="icon" />

              {isAuthenticated ? (
                <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 border-l border-slate-200 dark:border-slate-800 shrink-0">
                  {isAdmin && (
                    <Link
                      to={location.pathname.startsWith('/admin') ? '/dashboard' : '/admin/dashboard'}
                      className="hidden md:inline-flex items-center h-9 px-3 rounded-xl bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                    >
                      {location.pathname.startsWith('/admin') ? 'Student View' : 'Admin Panel'}
                    </Link>
                  )}

                  <Link
                    to="/profile"
                    className="flex items-center gap-2.5 rounded-xl p-1 sm:px-1.5 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                    title="View profile"
                  >
                    <div className="hidden sm:block text-right">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight max-w-[130px] truncate">
                        {user.name}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {isAdmin ? 'Admin' : `Reg: ${user.registration_number || 'Student'}`}
                      </div>
                    </div>

                    {user.photo_url ? (
                      <img
                        src={user.photo_url}
                        alt={user.name || 'User'}
                        referrerPolicy="no-referrer"
                        className="h-8 w-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 flex items-center justify-center font-bold text-xs shrink-0">
                        {user.name ? user.name[0].toUpperCase() : 'U'}
                      </div>
                    )}
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    className="hidden sm:inline-flex h-9 w-9 items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer shrink-0"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 border-l border-slate-200 dark:border-slate-800 shrink-0">
                  <Link
                    to="/login"
                    className="inline-flex items-center h-9 px-3 sm:px-3.5 bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 rounded-xl text-xs font-bold hover:bg-navy-800 dark:hover:bg-sky-400 transition-colors whitespace-nowrap"
                  >
                    <span className="sm:hidden">Sign In</span>
                    <span className="hidden sm:inline">Student Login</span>
                  </Link>
                  <Link
                    to="/admin/login"
                    className="hidden sm:inline-flex items-center h-9 px-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700 whitespace-nowrap"
                  >
                    Admin
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <TimeSliderModal
        isOpen={timeModalOpen}
        onClose={() => setTimeModalOpen(false)}
      />
    </>
  );
}
