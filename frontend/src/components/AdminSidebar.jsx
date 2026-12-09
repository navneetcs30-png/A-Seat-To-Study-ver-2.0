import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  Building2, 
  Layers, 
  DoorOpen, 
  CalendarRange, 
  GraduationCap, 
  BookmarkCheck,
  Settings, 
  LogOut, 
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminSidebar({ mobileOpen, onCloseMobile }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const navItems = [
    { name: 'Overview', path: '/admin/dashboard', icon: BarChart3 },
    { name: 'Seat Reservations', path: '/admin/reservations', icon: BookmarkCheck },
    { name: 'Buildings', path: '/admin/buildings', icon: Building2 },
    { name: 'Floors', path: '/admin/floors', icon: Layers },
    { name: 'Classrooms', path: '/admin/classrooms', icon: DoorOpen },
    { name: 'Manage Schedules', path: '/admin/schedules', icon: CalendarRange },
    { name: 'Student Management', path: '/admin/students', icon: GraduationCap },
    { name: 'System Settings', path: '/admin/settings', icon: Settings },
  ];

  const content = (
    <div className="h-full flex flex-col justify-between p-4 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800 transition-colors">
      <div className="space-y-4 overflow-y-auto pr-0.5">
        {/* Mobile Drawer Header */}
        <div className="flex md:hidden items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <span className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
            Admin Modules
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close admin menu"
            className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Admin Badge Banner */}
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">Central Admin Panel</div>
            <div className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold truncate">Space Allocation Cell</div>
          </div>
        </div>

        {/* Navigation */}
        <div className="space-y-1">
          <div className="px-3 pb-1.5 text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
            Administrative Modules
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onCloseMobile}
                className={({ isActive }) => `
                  flex items-center justify-between min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors
                  ${isActive 
                    ? 'bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-xs' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'}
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

        {/* Student View quick link */}
        <div className="pt-1">
          <NavLink
            to="/dashboard"
            onClick={onCloseMobile}
            className="flex items-center justify-between min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-800 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Preview Student View</span>
            </span>
          </NavLink>
        </div>
      </div>

      {/* Admin User Footer */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
            {user?.name || 'Administrator'}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
            {user?.email || 'Administrator Account'}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Exit Admin Portal</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:block w-64 shrink-0 sticky top-16 h-[calc(100vh-4rem)]">
        {content}
      </aside>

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
