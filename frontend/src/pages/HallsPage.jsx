import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Building2, 
  Layers, 
  Search, 
  HelpCircle, 
  RotateCcw
} from 'lucide-react';
import { api } from '../api/client';
import { useTime } from '../context/TimeContext';
import ClassroomCard from '../components/ClassroomCard';

export default function HallsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { effectiveTime, selectedDate, displayTime } = useTime();

  // URL or default query state
  const initialBuilding = searchParams.get('building_number') || '25';
  const initialFloor = searchParams.get('floor_number') || '2'; // Building 25 Floor 2 (Room 205 showcase!)
  const initialQuery = searchParams.get('query') || '';

  const [selectedBuilding, setSelectedBuilding] = useState(initialBuilding);
  const [selectedFloor, setSelectedFloor] = useState(initialFloor);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [minCapacity, setMinCapacity] = useState('');
  const [searchTerm, setSearchTerm] = useState(initialQuery);

  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch classrooms based on selections
  useEffect(() => {
    async function fetchClassrooms() {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          building_number: selectedBuilding,
          date: selectedDate,
          time: effectiveTime
        });

        if (selectedFloor && selectedFloor !== 'ALL') {
          params.append('floor_number', selectedFloor);
        }
        if (statusFilter && statusFilter !== 'ALL') {
          params.append('status', statusFilter);
        }
        if (minCapacity) {
          params.append('min_capacity', minCapacity);
        }
        if (searchTerm.trim()) {
          params.append('query', searchTerm.trim());
        }

        const res = await api.get(`/classrooms?${params.toString()}`);
        setClassrooms(res.classrooms || []);
      } catch (err) {
        console.error('Failed to fetch classrooms:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchClassrooms();
  }, [selectedBuilding, selectedFloor, statusFilter, minCapacity, searchTerm, effectiveTime, selectedDate]);

  // Quick reset filters
  const handleResetFilters = () => {
    setSelectedBuilding('25');
    setSelectedFloor('2');
    setStatusFilter('ALL');
    setMinCapacity('');
    setSearchTerm('');
  };

  // Status breakdown count for currently loaded view
  const vacantCount = classrooms.filter(c => c.availability?.status === 'VACANT').length;
  const occupiedCount = classrooms.filter(c => c.availability?.status === 'OCCUPIED').length;
  const upcomingCount = classrooms.filter(c => c.availability?.status === 'UPCOMING').length;
  const unupdatedCount = classrooms.filter(c => c.availability?.status === 'NOT_UPDATED').length;

  return (
    <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300">
      
      {/* Page Title & Breadcrumb */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 sm:w-6 sm:h-6 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Classroom Availability Explorer</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time status calculated for <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">{displayTime}</strong> ({selectedDate})
          </p>
        </div>

        {/* Live status filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 text-xs">
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'VACANT' ? 'ALL' : 'VACANT')}
            className={`h-9 px-3 rounded-full border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              statusFilter === 'VACANT' 
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' 
                : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-bold tabular-nums">Vacant ({vacantCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'OCCUPIED' ? 'ALL' : 'OCCUPIED')}
            className={`h-9 px-3 rounded-full border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              statusFilter === 'OCCUPIED' 
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs' 
                : 'bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/25'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span className="font-bold tabular-nums">Occupied ({occupiedCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'UPCOMING' ? 'ALL' : 'UPCOMING')}
            className={`h-9 px-3 rounded-full border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              statusFilter === 'UPCOMING' 
                ? 'bg-amber-600 text-white border-amber-600 shadow-xs' 
                : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/25'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span className="font-bold tabular-nums">Ending Soon ({upcomingCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'NOT_UPDATED' ? 'ALL' : 'NOT_UPDATED')}
            className={`h-9 px-3 rounded-full border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              statusFilter === 'NOT_UPDATED' 
                ? 'bg-slate-700 text-white border-slate-700 shadow-xs' 
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            <span className="font-bold tabular-nums">Not Updated ({unupdatedCount})</span>
          </button>
        </div>
      </div>

      {/* Building Selector Bar (Buildings 25 - 38) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Campus Building (25–38)</span>
          </label>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 shrink-0">
            Selected: <strong className="text-navy-900 dark:text-sky-300">Block {selectedBuilding}</strong>
          </span>
        </div>

        {/* Buildings buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38].map((bNum) => {
            const isSelected = String(bNum) === String(selectedBuilding);
            return (
              <button
                key={bNum}
                type="button"
                onClick={() => {
                  setSelectedBuilding(String(bNum));
                  setSearchParams({ building_number: String(bNum), floor_number: selectedFloor });
                }}
                className={`h-10 sm:h-9 px-3.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                Block {bNum}
              </button>
            );
          })}
        </div>

        {/* Floor Selector Tabs & Quick Filters */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1 shrink-0">
              <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span className="hidden sm:inline">Floor:</span>
            </span>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setSelectedFloor('ALL')}
                className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedFloor === 'ALL'
                    ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All
              </button>
              {[1, 2, 3, 4, 5, 6].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSelectedFloor(String(f))}
                  className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    String(selectedFloor) === String(f)
                      ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-2xs ring-1 ring-slate-200 dark:ring-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  F{f}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Filters: Search input & capacity */}
          <div className="flex items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-48 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Room..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10 sm:h-9 pl-8 pr-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-base sm:text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
              />
            </div>

            <select
              value={minCapacity}
              onChange={(e) => setMinCapacity(e.target.value)}
              className="h-10 sm:h-9 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none shrink-0"
            >
              <option value="">Any Seats</option>
              <option value="40">40+ Seats</option>
              <option value="60">60+ Seats</option>
            </select>

            {(statusFilter !== 'ALL' || minCapacity || searchTerm) && (
              <button
                type="button"
                onClick={handleResetFilters}
                aria-label="Reset filters"
                className="h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                title="Reset filters"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Classrooms Grid */}
      <div>
        {loading ? (
          <div className="p-14 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="w-8 h-8 border-3 border-sky-600 dark:border-sky-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-400">Calculating real-time classroom availability...</p>
          </div>
        ) : classrooms.length === 0 ? (
          <div className="p-10 sm:p-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <HelpCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No matching classrooms found</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              No classrooms match your current filter combination for Building {selectedBuilding}. Try switching the floor or clearing the status filter.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 w-full sm:w-auto h-11 sm:h-10 px-5 bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 rounded-xl text-xs font-bold shadow-xs hover:bg-navy-800 dark:hover:bg-sky-400 cursor-pointer"
            >
              Reset to Default View (Room 25-205)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
            {classrooms.map((c) => (
              <ClassroomCard key={c.classroom_id} classroom={c} date={selectedDate} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
