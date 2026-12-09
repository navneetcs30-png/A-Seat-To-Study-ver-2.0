import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Layers,
  DoorOpen,
  CheckCircle2,
  XCircle,
  HelpCircle,
  CalendarRange,
  ArrowRight,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { api } from '../../api/client';
import { useTime } from '../../context/TimeContext';

export default function AdminDashboard() {
  const { effectiveTime, selectedDate, displayTime } = useTime();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/overview-stats?date=${selectedDate}&time=${effectiveTime}`);
      setStats(res);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [effectiveTime, selectedDate]);

  const summary = stats?.summary || {};
  const breakdown = stats?.buildingBreakdown || [];
  const recentActivities = stats?.recentActivities || [];

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex flex-wrap items-center gap-2">
            <span>Academic Space Overview</span>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 uppercase tracking-wider">
              Control Panel
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time university infrastructure status computed for{' '}
            <strong className="text-slate-800 dark:text-slate-200 tabular-nums">{displayTime}</strong>{' '}
            <span className="tabular-nums">({selectedDate})</span>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={fetchStats}
            className="h-10 sm:h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Metrics</span>
          </button>

          <Link
            to="/admin/schedules"
            className="h-10 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl text-xs font-bold transition-colors shadow-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <CalendarRange className="w-3.5 h-3.5 text-sky-300 dark:text-slate-950" />
            <span>Publish Timetables</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total Buildings */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Buildings</span>
            <Building2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
            {summary.totalBuildings || 14}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Blocks 25–38</span>
        </div>

        {/* Total Floors */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Floors</span>
            <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
            {summary.totalFloors || 84}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Avg 6 / Building</span>
        </div>

        {/* Total Classrooms */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Classrooms</span>
            <DoorOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
            {summary.totalClassrooms || 756}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
            {summary.totalCapacity || '45,360'} Total Seats
          </span>
        </div>

        {/* Currently Vacant */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Vacant Rooms</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
            {summary.currentlyVacant || 0}
          </div>
          <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
            {summary.vacantCapacity || 0} Seats Free
          </span>
        </div>

        {/* Currently Occupied */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 shadow-2xs">
          <div className="flex items-center justify-between text-rose-800 dark:text-rose-300 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Occupied</span>
            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-700 dark:text-rose-300 tabular-nums">
            {summary.currentlyOccupied || 0}
          </div>
          <span className="text-[11px] text-rose-700 dark:text-rose-400 font-semibold">Active Lectures</span>
        </div>

        {/* Unupdated Schedules */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 shadow-2xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Not Updated</span>
            <HelpCircle className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-700 dark:text-slate-200 tabular-nums">
            {summary.schedulesNotUpdated || 0}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">Pending Timetables</span>
        </div>
      </div>

      {/* Visual Analytics & Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Status Distribution Progress & Ratio */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base mb-1">
              Classroom Availability Status Ratio
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Real-time proportion of active classrooms across campus
            </p>

            {/* Visual stacked progress bar */}
            {summary.totalClassrooms > 0 && (
              <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800 mb-5">
                <div
                  style={{ width: `${(summary.currentlyVacant / summary.totalClassrooms) * 100}%` }}
                  className="bg-emerald-500 transition-all duration-500"
                  title={`Vacant: ${summary.currentlyVacant}`}
                />
                <div
                  style={{ width: `${(summary.currentlyOccupied / summary.totalClassrooms) * 100}%` }}
                  className="bg-rose-500 transition-all duration-500"
                  title={`Occupied: ${summary.currentlyOccupied}`}
                />
                <div
                  style={{ width: `${(summary.upcomingClasses / summary.totalClassrooms) * 100}%` }}
                  className="bg-amber-500 transition-all duration-500"
                  title={`Upcoming: ${summary.upcomingClasses}`}
                />
                <div
                  style={{ width: `${(summary.schedulesNotUpdated / summary.totalClassrooms) * 100}%` }}
                  className="bg-slate-400 dark:bg-slate-600 transition-all duration-500"
                  title={`Unupdated: ${summary.schedulesNotUpdated}`}
                />
              </div>
            )}

            {/* Legend & counts */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/25">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="font-bold text-emerald-900 dark:text-emerald-200">Vacant Rooms</span>
                </div>
                <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                  {summary.currentlyVacant || 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50/80 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/25">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="font-bold text-rose-900 dark:text-rose-200">Occupied Rooms</span>
                </div>
                <span className="font-mono font-bold text-rose-800 dark:text-rose-300 tabular-nums">
                  {summary.currentlyOccupied || 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/25">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="font-bold text-amber-900 dark:text-amber-200">Ending Soon / Upcoming</span>
                </div>
                <span className="font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                  {summary.upcomingClasses || 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400 dark:bg-slate-500" />
                  <span className="font-bold text-slate-800 dark:text-slate-200">Schedule Not Updated</span>
                </div>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                  {summary.schedulesNotUpdated || 0}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            * Strict university rule: Unupdated schedules are rendered grey and never assumed vacant.
          </div>
        </div>

        {/* Building-wise Breakdown Table */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                  Building-Wise Availability Breakdown
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Live counts across campus blocks</p>
              </div>
              <Link
                to="/admin/buildings"
                className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>Manage Buildings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3">Building Block</th>
                    <th className="py-2.5 px-3">Total Rooms</th>
                    <th className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400">Vacant</th>
                    <th className="py-2.5 px-3 text-rose-600 dark:text-rose-400">Occupied</th>
                    <th className="py-2.5 px-3 text-slate-500 dark:text-slate-400">Not Updated</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {breakdown.slice(0, 7).map((item) => (
                    <tr
                      key={item.buildingNumber}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        Block {item.buildingNumber}
                        {item.buildingNumber === 25 && (
                          <span className="ml-1.5 text-[10px] bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 px-1.5 py-0.5 rounded font-extrabold">
                            CSE
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                        {item.total}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                        {item.vacant}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-rose-700 dark:text-rose-400 font-mono tabular-nums">
                        {item.occupied}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {item.notUpdated}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <Link
                          to={`/admin/schedules?building_number=${item.buildingNumber}`}
                          className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300"
                        >
                          Timetable →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-right">
            <Link
              to="/admin/buildings"
              className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-navy-900 dark:hover:text-sky-400 transition-colors"
            >
              View all 14 university buildings ({breakdown.length} total) →
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Schedule Publications Audit Log */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
              Recent Timetable Publications & Modifications
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live record of schedule slots published by administrators
            </p>
          </div>
          <Link
            to="/admin/schedules"
            className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 whitespace-nowrap shrink-0"
          >
            Open Scheduler
          </Link>
        </div>

        {recentActivities.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
            <Clock className="w-6 h-6 text-slate-400 dark:text-slate-500 mx-auto mb-1.5" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No recent timetable edits logged yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentActivities.map((act) => (
              <div
                key={act.schedule_id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 transition-colors text-xs"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    Room {act.room_number} (Block {act.building_number})
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                      act.status.toLowerCase() === 'vacant'
                        ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-rose-100 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                    }`}
                  >
                    {act.status.toUpperCase()}
                  </span>
                </div>
                <div className="text-slate-600 dark:text-slate-300 font-medium tabular-nums">
                  {act.start_time} – {act.end_time} ({act.schedule_date})
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {act.title || 'Academic Slot'} • By {act.updated_by_name || 'Admin'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
