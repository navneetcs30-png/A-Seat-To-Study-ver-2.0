import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Building2, 
  BookmarkCheck,
  User, 
  LogOut, 
  Sparkles, 
  Library,
  ChevronRight,
  ShieldCheck,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Halls & Classrooms', path: '/halls', icon: Building2 },
    { name: 'Seat Reservations', path: '/reservations', icon: BookmarkCheck },
    { name: 'Central Library', path: '/library', icon: Library },
    { name: 'My Profile', path: '/profile', icon: User },
  ];

  const content = (
    <div className="h-full flex flex-col justify-between p-4 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-colors">
      <div className="space-y-5 overflow-y-auto pr-0.5">
        {/* Mobile Drawer Header */}
        <div className="flex md:hidden items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <span className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
            Student Menu
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="space-y-1">
          <div className="px-3 pb-2 text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
            Navigation
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onCloseMobile}
                className={({ isActive }) => `
                  flex items-center justify-between min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors
                  ${isActive 
                    ? 'bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-xs' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'}
                `}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-40" />
              </NavLink>
            );
          })}
        </div>

        {isAdmin && (
          <NavLink
            to="/admin/dashboard"
            onClick={onCloseMobile}
            className="flex items-center justify-between min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 hover:bg-sky-100 dark:hover:bg-sky-500/25 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Open Admin Panel</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          </NavLink>
        )}

        {/* Quick University Info Card */}
        <div className="p-3.5 rounded-2xl bg-sky-50/80 dark:bg-sky-500/10 border border-sky-200/80 dark:border-sky-500/20">
          <div className="flex items-center gap-2 mb-1.5 text-navy-900 dark:text-sky-300">
            <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span className="text-xs font-bold">LPU Campus Guide</span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            University operating hours are <strong className="text-slate-900 dark:text-white">9 AM to 5 PM</strong> across Buildings 25 to 38.
          </p>
        </div>
      </div>

      {/* Student Profile & Sign out */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
            {user?.name || 'LPU Student'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
            {user?.registration_number ? `Reg: ${user.registration_number}` : 'Student Account'}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 shrink-0 sticky top-16 h-[calc(100vh-4rem)]">
        {content}
      </aside>

      {/* Mobile Sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-slate-950/60 backdrop-blur-xs flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl animate-in slide-in-from-left duration-200">
            {content}
          </div>
          <div className="flex-1" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
