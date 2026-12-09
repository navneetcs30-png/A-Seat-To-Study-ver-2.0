import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  BookmarkCheck, 
  Calendar, 
  Clock, 
  X, 
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { api } from '../api/client';
import ReservationStatusBadge from '../components/ReservationStatusBadge';
import { syncReservationCancelToFirestore } from '../services/firestoreService';

export default function MyReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [settings, setSettings] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmCancelId, setConfirmCancelId] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [resData, setRes] = await Promise.all([
        api.get('/reservations/my'),
        api.get('/reservations/settings')
      ]);
      setReservations(resData.reservations || []);
      setSettings(setRes);
    } catch (err) {
      setError('Failed to load reservations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCancel = async (resId) => {
    try {
      await api.patch(`/reservations/${resId}/cancel`, {});
      try {
        await syncReservationCancelToFirestore(resId);
      } catch (syncErr) {
        console.error('Firestore cancel sync error:', syncErr);
      }
      setConfirmCancelId(null);
      setSuccess('Reservation cancelled successfully.');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to cancel reservation');
    }
  };

  const filtered = reservations.filter(r => {
    if (filter === 'ALL') return true;
    return r.status === filter;
  });

  return (
    <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300">
      
      {/* Title & Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <BookmarkCheck className="w-5 h-5 sm:w-6 sm:h-6 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>My Seat Reservations</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            View submitted study space bookings, seat confirmations, and administrator remarks
          </p>
        </div>

        <Link
          to="/halls"
          className="w-full sm:w-auto h-10 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl text-xs font-bold transition-colors shadow-xs inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
        >
          <span>Find & Reserve Space</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center justify-between gap-2">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="cursor-pointer shrink-0"><X className="w-4 h-4" /></button>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center justify-between gap-2">
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess('')} className="cursor-pointer shrink-0"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* University Admin Policy Capsule */}
      <div className="p-4 rounded-2xl bg-sky-50/80 dark:bg-sky-500/10 border border-sky-200/80 dark:border-sky-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start sm:items-center gap-2.5 text-navy-900 dark:text-slate-100">
          <div className="p-2 rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-400 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold">University Seat Reservation Rule</div>
            <div className="text-slate-600 dark:text-slate-300 mt-0.5">
              Maximum allowed booking window is <strong className="text-navy-900 dark:text-white">{settings?.max_duration_formatted || '2 hours'}</strong> per session (set by academic administrator).
            </div>
          </div>
        </div>

        <div className="inline-flex items-center self-start sm:self-auto gap-2 text-slate-600 dark:text-slate-300 text-[11px] font-mono bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-sky-200/60 dark:border-slate-700 shrink-0">
          <span>Hours: 9 AM – 5 PM</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold">
        {[
          { key: 'ALL', label: `All (${reservations.length})` },
          { key: 'PENDING', label: `Pending (${reservations.filter(r => r.status === 'PENDING').length})` },
          { key: 'APPROVED', label: `Approved (${reservations.filter(r => r.status === 'APPROVED').length})` },
          { key: 'REJECTED', label: `Declined (${reservations.filter(r => r.status === 'REJECTED').length})` }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`h-10 sm:h-9 px-3.5 rounded-xl transition-colors shrink-0 whitespace-nowrap cursor-pointer ${
              filter === tab.key
                ? 'bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Reservations List */}
      {loading ? (
        <div className="p-14 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="w-6 h-6 border-2 border-sky-600 dark:border-sky-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading your seat reservations...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 sm:p-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <BookmarkCheck className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Reservations Found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            You don't have any {filter !== 'ALL' ? filter.toLowerCase() : ''} seat reservations. Browse available classrooms to submit a reservation request to the administrator.
          </p>
          <Link
            to="/halls"
            className="mt-4 w-full sm:w-auto h-11 sm:h-10 px-5 inline-flex items-center justify-center gap-2 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl text-xs font-bold shadow-xs"
          >
            <span>Explore Vacant Classrooms</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((res) => (
            <div
              key={res.reservation_id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-2xs hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center font-black text-base sm:text-lg shrink-0 ${
                  res.status === 'APPROVED'
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                    : res.status === 'PENDING'
                    ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}>
                  {res.room_number}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                      Room {res.room_number} ({res.display_name})
                    </h3>
                    <ReservationStatusBadge status={res.status} size="sm" />
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Building {res.building_number} • Floor {res.floor_number} • {res.seat_number || 'Desk'}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1 font-semibold font-mono tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>{res.reservation_date}</span>
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">•</span>
                    <span className="flex items-center gap-1 font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>{res.formatted_start} – {res.formatted_end}</span>
                    </span>
                    <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {res.formatted_duration}
                    </span>
                  </div>

                  {res.purpose && (
                    <div className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-bold text-slate-500 dark:text-slate-400">Purpose: </span>
                      <span>{res.purpose}</span>
                    </div>
                  )}

                  {res.admin_remarks && (
                    <div className={`mt-2 p-2.5 rounded-xl text-xs ${
                      res.status === 'APPROVED' 
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/30' 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}>
                      <span className="font-bold">Admin Remarks: </span>
                      <span>{res.admin_remarks}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action */}
              <div className="flex md:flex-col items-center md:items-end justify-between gap-2 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                  Requested {new Date(res.created_at).toLocaleDateString()}
                </span>

                {['PENDING', 'APPROVED'].includes(res.status) && (
                  confirmCancelId === res.reservation_id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCancel(res.reservation_id)}
                        className="h-9 px-3 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Confirm Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(null)}
                        className="h-9 px-3 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmCancelId(res.reservation_id)}
                      className="h-9 px-3.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-xl transition-colors border border-rose-200 dark:border-rose-500/30 cursor-pointer whitespace-nowrap"
                    >
                      Cancel Booking
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
