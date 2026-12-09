import React, { useState, useEffect } from 'react';
import { X, Sparkles, CheckCircle2, BookmarkCheck, AlertTriangle } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTime } from '../context/TimeContext';
import { syncReservationCreateToFirestore } from '../services/firestoreService';

export default function ReserveSeatModal({ isOpen, onClose, classroom, initialStartTime, initialEndTime, onReservationCreated }) {
  const { user } = useAuth();
  const { selectedDate } = useTime();

  const [date, setDate] = useState(selectedDate || new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState(initialStartTime || '10:00');
  const [endTime, setEndTime] = useState(initialEndTime || '11:30');
  const [purpose, setPurpose] = useState('Individual Silent Study');
  const [seatNumber, setSeatNumber] = useState('Window Desk');
  
  const [maxMinutes, setMaxMinutes] = useState(120);
  const [maxDurationFormatted, setMaxDurationFormatted] = useState('2 hrs');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Fetch admin configured maximum allowed duration
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await api.get('/reservations/settings');
        if (res.max_reservation_minutes) {
          setMaxMinutes(res.max_reservation_minutes);
          setMaxDurationFormatted(res.max_duration_formatted || `${res.max_reservation_minutes} mins`);
        }
      } catch (err) {
        console.error('Failed to load reservation settings:', err);
      }
    }
    if (isOpen) {
      loadSettings();
      setError('');
      setSuccessMsg('');
      if (initialStartTime) setStartTime(initialStartTime);
      if (initialEndTime) setEndTime(initialEndTime);
    }
  }, [isOpen, initialStartTime, initialEndTime]);

  if (!isOpen || !classroom) return null;

  // Calculate duration in minutes
  const calculateDuration = () => {
    if (!startTime || !endTime) return 0;
    const [h1, m1] = startTime.split(':').map(Number);
    const [h2, m2] = endTime.split(':').map(Number);
    const min1 = h1 * 60 + (m1 || 0);
    const min2 = h2 * 60 + (m2 || 0);
    return min2 - min1;
  };

  const durationMin = calculateDuration();
  const isOverMax = durationMin > maxMinutes;
  const isInvalidTime = durationMin <= 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (isInvalidTime) {
      setError('Start time must be before End time.');
      return;
    }

    if (isOverMax) {
      setError(`Requested duration (${durationMin} mins) exceeds the maximum allowed time of ${maxDurationFormatted} set by administrator.`);
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/reservations', {
        classroom_id: classroom.classroom_id,
        reservation_date: date,
        start_time: startTime,
        end_time: endTime,
        purpose: purpose.trim(),
        seat_number: seatNumber.trim()
      });

      if (res.reservation) {
        try {
          await syncReservationCreateToFirestore(res.reservation, user);
        } catch (syncErr) {
          console.error('Firestore reservation sync error:', syncErr);
        }
      }

      setSuccessMsg(res.message);
      if (onReservationCreated) {
        onReservationCreated(res.reservation);
      }
      setTimeout(() => {
        onClose();
      }, 1800);
    } catch (err) {
      setError(err.message || 'Failed to submit seat reservation request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-lg max-h-[90dvh] overflow-hidden rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col border border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-navy-900 via-navy-800 to-slate-900 text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 font-bold shrink-0">
              <BookmarkCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2 flex-wrap">
                <span>Reserve Study Seat</span>
                <span className="text-xs font-mono font-medium bg-white/10 px-2 py-0.5 rounded-md text-sky-300">
                  Room {classroom.room_number}
                </span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                Building {classroom.building_number} • Floor {classroom.floor_number} • {classroom.seating_capacity} Seats
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reservation modal"
            className="h-10 w-10 inline-flex items-center justify-center text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Admin Policy Notice Capsule */}
        <div className="px-4 sm:px-6 py-2.5 bg-sky-50 dark:bg-sky-500/10 border-b border-sky-100 dark:border-sky-500/20 flex items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 text-sky-900 dark:text-sky-200 min-w-0">
            <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span className="truncate">
              <strong>Max Allowed:</strong> {maxDurationFormatted} ({maxMinutes} mins)
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-sky-200/80 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-500/30 shrink-0">
            Set by Admin
          </span>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-xs font-semibold overflow-y-auto flex-1">
          
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Date Picker */}
          <div>
            <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Reservation Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base sm:text-sm font-bold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
          </div>

          {/* Start and End Times */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Start Time
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold font-mono text-slate-800 dark:text-slate-100 text-base sm:text-sm focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                End Time
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold font-mono text-slate-800 dark:text-slate-100 text-base sm:text-sm focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Duration Indicator */}
          <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition-colors ${
            isOverMax 
              ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/35 text-rose-900 dark:text-rose-200' 
              : isInvalidTime
              ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/35 text-amber-900 dark:text-amber-200'
              : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
          }`}>
            <span className="font-medium text-slate-600 dark:text-slate-300">Booking Duration:</span>
            <div className="flex items-center gap-2">
              <span className={`font-mono font-black text-sm tabular-nums ${isOverMax ? 'text-rose-700 dark:text-rose-300' : 'text-slate-900 dark:text-white'}`}>
                {durationMin > 0 ? `${durationMin} mins (${(durationMin / 60).toFixed(1)} hrs)` : 'Invalid'}
              </span>
              {isOverMax && (
                <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase tracking-wide">
                  (Limit: {maxMinutes}m)
                </span>
              )}
            </div>
          </div>

          {/* Study Purpose */}
          <div>
            <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Study Purpose / Topic
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Operating Systems Revision, Group Project, Exam Prep"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Seat Preference */}
          <div>
            <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Seat / Zone Preference
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {['Window Desk', 'Power Outlet Pod', 'Quiet Corner'].map((pref) => (
                <button
                  key={pref}
                  type="button"
                  onClick={() => setSeatNumber(pref)}
                  className={`h-10 px-3 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center whitespace-nowrap ${
                    seatNumber === pref 
                      ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-400 dark:border-sky-500/60 text-sky-900 dark:text-sky-200 font-bold ring-1 ring-sky-400/20' 
                      : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {pref}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-[11px] text-slate-400 font-normal">
              Admin review required before booking is locked.
            </span>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="h-11 sm:h-9 px-4 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-bold cursor-pointer inline-flex items-center justify-center"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading || isOverMax || isInvalidTime}
                className="h-11 sm:h-9 px-4 sm:px-5 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl font-bold shadow-xs disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                ) : (
                  <>
                    <BookmarkCheck className="w-4 h-4" />
                    <span>Submit</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
}
