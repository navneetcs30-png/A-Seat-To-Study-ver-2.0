import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Building2, 
  Search, 
  Sparkles, 
  Clock, 
  Library, 
  ArrowRight, 
  CheckCircle2, 
  ChevronRight,
  BookmarkCheck
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTime } from '../context/TimeContext';
import ClassroomCard from '../components/ClassroomCard';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { effectiveTime, selectedDate, displayTime, isOperating } = useTime();
  const navigate = useNavigate();

  const [buildings, setBuildings] = useState([]);
  const [vacantClassrooms, setVacantClassrooms] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        setLoading(true);
        // Fetch buildings
        const bRes = await api.get('/buildings');
        setBuildings(bRes.buildings || []);

        // Fetch vacant classrooms for current/simulated time
        const cRes = await api.get(`/classrooms?status=VACANT&date=${selectedDate}&time=${effectiveTime}`);
        setVacantClassrooms((cRes.classrooms || []).slice(0, 8)); // Top 8 vacant
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, [effectiveTime, selectedDate]);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/halls?query=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      
      {/* Welcome Banner with University Study Space Background */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-study-banner text-white p-5 sm:p-8 shadow-xl border border-slate-700/80 dark:border-slate-800">
        <div className="relative z-10 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/25 text-sky-300 text-[11px] sm:text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>LPU • Campus Space Finder</span>
            </div>

            <div className="md:hidden inline-flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-full border border-white/15 text-[11px] font-bold">
              <span className={`w-2 h-2 rounded-full ${isOperating ? 'bg-emerald-400' : 'bg-slate-400'}`} />
              <span>{isOperating ? 'OPEN' : 'CLOSED'}</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Welcome, {user?.name || 'Student'}
          </h1>
          <p className="text-xs sm:text-base text-slate-300 mt-2 leading-relaxed">
            <strong className="text-white">A Seat To Study:</strong> Find empty classrooms, check available study periods, and focus on your learning between lectures.
          </p>

          {/* Quick search input */}
          <form onSubmit={handleGlobalSearch} className="mt-5 flex items-center gap-2 max-w-md">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Room (e.g. 205, 103)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-10 pr-3.5 bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/15 rounded-xl text-base sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 font-medium transition-all"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-4 sm:px-5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        {/* Operating status badge in top right */}
        <div className="absolute top-6 right-6 hidden md:flex flex-col items-end gap-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Campus Status
          </span>
          <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold">
            <span className={`w-2 h-2 rounded-full ${isOperating ? 'bg-emerald-400' : 'bg-slate-400'}`} />
            <span>{isOperating ? 'OPEN (9 AM – 5 PM)' : 'CLOSED (Hours: 9 AM – 5 PM)'}</span>
          </div>
          <span className="text-[11px] text-sky-300 font-mono font-medium tabular-nums">Viewing at {displayTime}</span>
        </div>

        <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Quick Availability Summary & Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">Vacant Rooms</span>
            <div className="text-lg sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              {loading ? '...' : vacantClassrooms.length > 0 ? `${vacantClassrooms.length}+ Open` : 'Check Now'}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block font-medium truncate">Ready for silent study</span>
          </div>
          <div className="hidden sm:flex h-11 w-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">Campus Blocks</span>
            <div className="text-lg sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-1 tabular-nums">14 Blocks</div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block font-medium truncate">Buildings 25 – 38</span>
          </div>
          <div className="hidden sm:flex h-11 w-11 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 items-center justify-center shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">Operating Window</span>
            <div className="text-lg sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-1 tabular-nums">9 AM – 5 PM</div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block font-medium truncate">University Lecture Hours</span>
          </div>
          <div className="hidden sm:flex h-11 w-11 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <Link
          to="/library"
          className="p-3.5 sm:p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 shadow-2xs flex items-center justify-between gap-2.5 group hover:border-indigo-400 dark:hover:border-indigo-400 transition-colors"
        >
          <div className="min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider block truncate">Central Library</span>
            <div className="text-lg sm:text-xl font-black text-navy-900 dark:text-white mt-1 flex items-center gap-1">
              <span className="truncate">Block 34-35</span>
              <ArrowRight className="w-4 h-4 text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform shrink-0" />
            </div>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 block font-medium truncate">8:00 AM – 11:00 PM</span>
          </div>
          <div className="hidden sm:flex h-11 w-11 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 items-center justify-center shrink-0">
            <Library className="w-6 h-6" />
          </div>
        </Link>
      </div>

      {/* Seat Reservation Feature Banner */}
      <Link
        to="/reservations"
        className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-sky-50/80 dark:bg-slate-900 border border-sky-200 dark:border-sky-500/30 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group hover:border-sky-400 dark:hover:border-sky-400 transition-colors"
      >
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-navy-900 dark:bg-sky-500/15 border border-transparent dark:border-sky-500/30 text-white dark:text-sky-300 flex items-center justify-center font-bold shrink-0 shadow-xs">
            <BookmarkCheck className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-navy-900 dark:text-white">Student Seat Reservation System</span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                Active
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Request a guaranteed study seat in any vacant classroom during university hours. Academic administrators review and confirm your space.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 shrink-0 whitespace-nowrap">
          <span>Manage My Bookings</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </div>
      </Link>

      {/* Buildings Selection Cards (Buildings 25–38) */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
              <Building2 className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
              <span>Select University Academic Building</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Explore available classrooms across Buildings 25–38 (6 floors, 54 classrooms each)
            </p>
          </div>

          <Link
            to="/halls?building_number=25"
            className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>View All</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3">
          {buildings.map((b) => (
            <Link
              key={b.building_id}
              to={`/halls?building_number=${b.building_number}`}
              className={`p-3.5 sm:p-4 rounded-2xl border text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col items-center justify-between ${
                b.building_number === 25
                  ? 'bg-sky-50/70 dark:bg-sky-500/10 border-sky-300 dark:border-sky-500/40 ring-1 ring-sky-400/20'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-500/50'
              }`}
            >
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">BLOCK</span>
                <span className="text-2xl font-black text-navy-900 dark:text-white leading-none mt-1 tabular-nums">
                  {b.building_number}
                </span>
                {b.building_number === 25 && (
                  <span className="mt-1.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 uppercase tracking-wide">
                    CSE Hub
                  </span>
                )}
              </div>

              <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 w-full flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                <span>{b.total_floors || 6} Flrs</span>
                <span>•</span>
                <span className="text-slate-700 dark:text-slate-300 font-bold">{b.total_classrooms_count || 54} Rms</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Available Classrooms Spotlight */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Currently Available Classrooms
            </h2>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
              VACANT
            </span>
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {displayTime} • {selectedDate}
          </span>
        </div>

        {vacantClassrooms.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No Classrooms Available at {displayTime}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              All scheduled classrooms are either currently occupied with lectures or pending schedule publishing. Use the time selector in the top bar to inspect other time slots.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {vacantClassrooms.map((c) => (
              <ClassroomCard key={c.classroom_id} classroom={c} date={selectedDate} />
            ))}
          </div>
        )}
      </div>

      {/* Dedicated Central Library Feature Card */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-navy-900 text-white p-5 sm:p-8 border border-indigo-900/60 dark:border-indigo-500/30 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold mb-3 border border-indigo-400/20">
              <Library className="w-3.5 h-3.5" />
              <span>Campus Study Facility</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              LPU Central Library (Block 34-35 Complex)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
              Quiet study pods, high-speed digital research terminals, and reference books across 4 floors. Real-time smart sensor seat availability integration is in progress.
            </p>
          </div>

          <Link
            to="/library"
            className="w-full md:w-auto h-11 px-5 rounded-xl bg-white text-navy-900 hover:bg-slate-100 font-bold text-xs uppercase tracking-wider transition-colors shadow-md shrink-0 inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <span>Explore Library Sections</span>
            <ArrowRight className="w-4 h-4 text-sky-600" />
          </Link>
        </div>
      </div>

    </div>
  );
}
