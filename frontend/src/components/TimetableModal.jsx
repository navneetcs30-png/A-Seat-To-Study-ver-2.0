import React from 'react';
import { X, Calendar, Clock, Users, BookOpen, CheckCircle, AlertCircle, Info, BookmarkCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { useTime } from '../context/TimeContext';

export default function TimetableModal({ isOpen, onClose, classroom, date, schedules = [], onOpenReserve }) {
  const { displayTime, format12H } = useTime();

  if (!isOpen || !classroom) return null;

  const availability = classroom.availability || {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-2xl max-h-[90dvh] overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col border border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-navy-900 via-navy-800 to-slate-900 text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 font-bold shrink-0">
              {classroom.room_number}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  Room {classroom.room_number}
                </h3>
                <span className="text-xs bg-white/10 px-2 py-0.5 rounded-md text-sky-300 font-mono">
                  {classroom.display_name}
                </span>
              </div>
              <p className="text-xs text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                <span>{classroom.building_name || `Building ${classroom.building_number}`}</span>
                <span>•</span>
                <span>Floor {classroom.floor_number}</span>
                <span>•</span>
                <span>{classroom.seating_capacity} Seats</span>
              </p>
            </div>
          </div>
          
          <button
            type="button"
            onClick={onClose}
            aria-label="Close timetable"
            className="h-10 w-10 inline-flex items-center justify-center text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Banner */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">At {displayTime}:</span>
            <StatusBadge status={availability.status} size="sm" />
          </div>

          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>{date}</span>
          </div>
        </div>

        {/* Modal Body - Timetable list */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {/* Quick Summary card */}
          {availability.status === 'VACANT' && availability.availableTime && (
            <div className="p-3.5 sm:p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-emerald-800 dark:text-emerald-200">
                  Currently Vacant: {availability.availableTime}
                </div>
                <div className="text-xs text-emerald-700 dark:text-emerald-300/90 mt-0.5">
                  Remaining time: <span className="font-semibold">{availability.remainingDuration}</span>.
                  {availability.nextOccupiedTime && (
                    <span> Next class scheduled at {availability.nextOccupiedTime}.</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {availability.status === 'OCCUPIED' && (
            <div className="p-3.5 sm:p-4 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-900 dark:text-rose-200 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-rose-800 dark:text-rose-200">Currently Occupied for Lecture</div>
                <div className="text-xs text-rose-700 dark:text-rose-300/90 mt-0.5">
                  {availability.remainingDuration}. 
                  {availability.nextVacantTime && (
                    <span> Next available study slot starts at {availability.nextVacantTime}.</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {availability.status === 'NOT_UPDATED' && (
            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-start gap-3">
              <Info className="w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-slate-800 dark:text-slate-100">Schedule Not Updated for This Classroom</div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  The department administrator has not yet published schedule slots for this room on the selected date. In accordance with university policy, unupdated rooms are not marked as vacant.
                </div>
              </div>
            </div>
          )}

          {/* Daily Schedule List */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Official Daily Schedule (9 AM – 5 PM)
              </h4>
              <span className="text-xs text-slate-500 dark:text-slate-400">{schedules.length} slot(s)</span>
            </div>

            {schedules.length === 0 ? (
              <div className="p-6 sm:p-8 text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">No timetable entries published for this date.</p>
                <p className="text-xs text-slate-400 mt-1">Please check other classrooms in this building or contact academic block management.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {schedules.map((slot, index) => {
                  const isVacant = slot.status.toLowerCase() === 'vacant';
                  const isCurrent = availability.currentSlot && availability.currentSlot.schedule_id === slot.schedule_id;

                  return (
                    <div
                      key={slot.schedule_id || index}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isCurrent
                          ? isVacant
                            ? 'bg-emerald-50/80 dark:bg-emerald-500/15 border-emerald-400 dark:border-emerald-500/60 ring-2 ring-emerald-400/20'
                            : 'bg-rose-50/80 dark:bg-rose-500/15 border-rose-400 dark:border-rose-500/60 ring-2 ring-rose-400/20'
                          : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${
                            isVacant
                              ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                          }`}>
                            {isVacant ? <BookOpen className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-slate-800 dark:text-slate-100 font-mono tabular-nums">
                                {slot.formattedStart || format12H(slot.start_time)} – {slot.formattedEnd || format12H(slot.end_time)}
                              </span>
                              {isCurrent && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-navy-900 dark:bg-sky-500 text-sky-300 dark:text-slate-950 tracking-wider uppercase">
                                  NOW ACTIVE
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                              {slot.title || (isVacant ? 'Open Study Space' : 'Class / Lecture')}
                              {slot.course_code && (
                                <span className="ml-1.5 font-mono text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                                  {slot.course_code}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-700/60">
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                            isVacant
                              ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                              : 'bg-rose-100 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                          }`}>
                            {slot.status.toUpperCase()}
                          </span>

                          {isVacant && onOpenReserve && (
                            <button
                              type="button"
                              onClick={() => onOpenReserve(slot.start_time, slot.end_time)}
                              className="h-9 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              title="Reserve a study seat during this vacant slot"
                            >
                              <BookmarkCheck className="w-3.5 h-3.5" />
                              <span>Reserve</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Room Details & Facilities */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <h5 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Classroom Amenities</h5>
            <div className="flex flex-wrap gap-2">
              {(classroom.facilities || 'Projector, AC, Power Plugs, Wi-Fi').split(',').map((f, i) => (
                <span key={i} className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 font-medium">
                  {f.trim()}
                </span>
              ))}
              <span className="text-xs bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 px-2.5 py-1 rounded-md border border-sky-200 dark:border-sky-500/30 font-medium">
                {classroom.room_type || 'Lecture Hall'}
              </span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate text-center sm:text-left">
            Lovely Professional University • Academic Timetable System
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto h-11 sm:h-9 px-5 bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 rounded-xl text-xs font-bold hover:bg-navy-800 dark:hover:bg-sky-400 transition-colors shrink-0 cursor-pointer"
          >
            Close Timetable
          </button>
        </div>
      </div>
    </div>
  );
}
