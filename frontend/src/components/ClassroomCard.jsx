import React, { useState } from 'react';
import { Users, Star, ChevronRight, BookmarkCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';
import TimetableModal from './TimetableModal';
import ReserveSeatModal from './ReserveSeatModal';
import { useAuth } from '../context/AuthContext';
import { useTime } from '../context/TimeContext';

export default function ClassroomCard({ classroom, date }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [reserveModalOpen, setReserveModalOpen] = useState(false);
  const [selectedSlotTimes, setSelectedSlotTimes] = useState(null);
  const { isAuthenticated, favorites, toggleFavorite } = useAuth();
  const { displayTime } = useTime();

  const availability = classroom.availability || {};
  const isFav = favorites.some(f => f.classroom_id === classroom.classroom_id);

  // Border and hover styling according to current status
  const cardBorderClasses = {
    VACANT: 'border-emerald-300 dark:border-emerald-500/40 hover:border-emerald-500 dark:hover:border-emerald-400',
    OCCUPIED: 'border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-500/40',
    UPCOMING: 'border-amber-300 dark:border-amber-500/40 hover:border-amber-500 dark:hover:border-amber-400',
    NOT_UPDATED: 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700',
    CLOSED: 'border-slate-200 dark:border-slate-800 opacity-85'
  };

  const statusClass = cardBorderClasses[availability.status] || 'border-slate-200 dark:border-slate-800';

  const handleFavoriteClick = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) return;
    try {
      await toggleFavorite(classroom.classroom_id);
    } catch (err) {
      console.error('Error toggling favorite:', err);
    }
  };

  return (
    <>
      <div 
        onClick={() => setModalOpen(true)}
        className={`group relative bg-white dark:bg-slate-900 rounded-2xl border p-4 sm:p-5 transition-all duration-200 hover:shadow-md dark:hover:shadow-slate-950/50 cursor-pointer flex flex-col justify-between ${statusClass}`}
      >
        {/* Top row: Room Number & Status */}
        <div>
          <div className="flex items-start justify-between gap-2.5 mb-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`h-11 w-11 rounded-xl flex items-center justify-center font-bold text-base shrink-0 transition-colors ${
                availability.status === 'VACANT' 
                  ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30' 
                  : availability.status === 'OCCUPIED'
                  ? 'bg-rose-100 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30'
                  : availability.status === 'UPCOMING'
                  ? 'bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}>
                {classroom.room_number}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors truncate">
                    Room {classroom.room_number}
                  </h3>
                  <span className="text-[11px] font-mono font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                    {classroom.display_name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span>Block {classroom.building_number}</span>
                  <span>•</span>
                  <span>Floor {classroom.floor_number}</span>
                </div>
              </div>
            </div>

            {/* Favorite button */}
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleFavoriteClick}
                aria-label={isFav ? 'Remove bookmark' : 'Bookmark classroom'}
                className={`h-9 w-9 inline-flex items-center justify-center rounded-xl border transition-colors shrink-0 cursor-pointer ${
                  isFav 
                    ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-500 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/25' 
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/15'
                }`}
                title={isFav ? 'Remove from quick favorites' : 'Bookmark classroom'}
              >
                <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400' : ''}`} />
              </button>
            )}
          </div>

          {/* Status Badge & Capacity bar */}
          <div className="flex items-center justify-between gap-2 mb-3.5 pt-1">
            <StatusBadge status={availability.status} size="sm" />

            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md shrink-0">
              <Users className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span className="tabular-nums">{classroom.seating_capacity} Seats</span>
            </div>
          </div>

          {/* Availability details card */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 mb-3 text-xs space-y-1.5">
            {availability.status === 'VACANT' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Available Slot:</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">{availability.availableTime}</span>
                </div>
                {availability.nextOccupiedTime && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Next Class:</span>
                    <span className="font-medium text-slate-700 dark:text-slate-200 font-mono tabular-nums">{availability.nextOccupiedTime}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">Remaining:</span>
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">{availability.remainingDuration}</span>
                </div>
              </>
            )}

            {availability.status === 'OCCUPIED' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Current Class:</span>
                  <span className="font-bold text-rose-700 dark:text-rose-300">In Session</span>
                </div>
                {availability.nextVacantTime && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Next Vacant Slot:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono tabular-nums">{availability.nextVacantTime}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">Class Progress:</span>
                  <span className="font-medium text-rose-700 dark:text-rose-300">{availability.remainingDuration}</span>
                </div>
              </>
            )}

            {availability.status === 'UPCOMING' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Availability:</span>
                  <span className="font-bold text-amber-700 dark:text-amber-300">Ending Soon</span>
                </div>
                {availability.nextOccupiedTime && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Lecture Starts:</span>
                    <span className="font-bold text-amber-800 dark:text-amber-300 font-mono tabular-nums">{availability.nextOccupiedTime}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">Vacant For:</span>
                  <span className="font-bold text-amber-800 dark:text-amber-300">{availability.remainingDuration}</span>
                </div>
              </>
            )}

            {availability.status === 'NOT_UPDATED' && (
              <div className="text-center py-1 text-slate-500 dark:text-slate-400 font-medium">
                Schedule not published for {displayTime}
              </div>
            )}

            {availability.status === 'CLOSED' && (
              <div className="text-center py-1 text-slate-500 dark:text-slate-400 font-medium">
                Campus closed (Hours: 9:00 AM – 5:00 PM)
              </div>
            )}
          </div>
        </div>

        {/* Card Footer: View Timetable & Reserve Seat buttons */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium truncate">
            {classroom.room_type || 'Lecture Hall'}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAuthenticated && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSlotTimes(null);
                  setReserveModalOpen(true);
                }}
                className="h-9 px-3 bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 rounded-xl font-bold text-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title="Reserve a study seat in this room"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>Reserve</span>
              </button>
            )}

            <span className="h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold group-hover:text-sky-700 dark:group-hover:text-sky-300 group-hover:border-sky-200 dark:group-hover:border-sky-500/40 inline-flex items-center gap-0.5 whitespace-nowrap transition-colors">
              <span>Timetable</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </div>
      </div>

      {/* Timetable Modal */}
      <TimetableModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        classroom={classroom}
        date={date}
        schedules={availability.schedules || []}
        onOpenReserve={(start, end) => {
          setModalOpen(false);
          setSelectedSlotTimes({ start, end });
          setReserveModalOpen(true);
        }}
      />

      {/* Seat Reservation Modal */}
      <ReserveSeatModal
        isOpen={reserveModalOpen}
        onClose={() => setReserveModalOpen(false)}
        classroom={classroom}
        initialStartTime={
          selectedSlotTimes?.start ||
          (availability.currentSlot?.status === 'Vacant' ? availability.currentSlot.start_time : '10:00')
        }
        initialEndTime={
          selectedSlotTimes?.end ||
          (availability.currentSlot?.status === 'Vacant' ? availability.currentSlot.end_time : '11:30')
        }
      />
    </>
  );
}
