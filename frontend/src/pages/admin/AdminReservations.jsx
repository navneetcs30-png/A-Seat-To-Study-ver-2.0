import React, { useState, useEffect } from 'react';
import {
  BookmarkCheck,
  Clock,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../../api/client';
import ReservationStatusBadge from '../../components/ReservationStatusBadge';
import {
  syncPolicySettingToFirestore,
  syncReservationReviewToFirestore,
} from '../../services/firestoreService';

export default function AdminReservations() {
  const [reservations, setReservations] = useState([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [maxDurationFormatted, setMaxDurationFormatted] = useState('2 hrs');

  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Policy configuration edit state
  const [editMaxInput, setEditMaxInput] = useState('120');
  const [savingPolicy, setSavingPolicy] = useState(false);

  // Review Modal state (Approve or Reject)
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [activeReservation, setActiveReservation] = useState(null);
  const [reviewAction, setReviewAction] = useState('APPROVE');
  const [assignedSeat, setAssignedSeat] = useState('Desk 01 (Quiet Pod)');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadReservations = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/reservations?status=${statusFilter}`);
      setReservations(res.reservations || []);
      setCounts(res.counts || { total: 0, pending: 0, approved: 0, rejected: 0 });
      if (res.settings) {
        setMaxDurationFormatted(res.settings.max_duration_formatted);
        setEditMaxInput(String(res.settings.max_reservation_minutes));
      }
    } catch (err) {
      setError('Failed to load seat reservations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
  }, [statusFilter]);

  // Handle Save Max Time Policy
  const handleSavePolicy = async (e) => {
    e.preventDefault();
    try {
      setSavingPolicy(true);
      setError('');
      const res = await api.put('/reservations/settings', {
        max_reservation_minutes: Number(editMaxInput),
      });
      try {
        await syncPolicySettingToFirestore(res.max_reservation_minutes);
      } catch (syncErr) {
        console.error('Firestore policy sync error:', syncErr);
      }
      setSuccess(res.message);
      setMaxDurationFormatted(res.max_duration_formatted);
    } catch (err) {
      setError(err.message || 'Failed to update maximum duration policy');
    } finally {
      setSavingPolicy(false);
    }
  };

  // Handle Submit Review (Approve / Reject)
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!activeReservation) return;

    try {
      setSubmittingReview(true);
      const res = await api.patch(`/admin/reservations/${activeReservation.reservation_id}/review`, {
        action: reviewAction,
        admin_remarks: adminRemarks.trim(),
        assigned_seat: reviewAction === 'APPROVE' ? assignedSeat.trim() : null,
      });

      try {
        await syncReservationReviewToFirestore(
          activeReservation.reservation_id,
          res.status,
          adminRemarks.trim(),
          reviewAction === 'APPROVE' ? assignedSeat.trim() : null
        );
      } catch (syncErr) {
        console.error('Firestore review sync error:', syncErr);
      }

      setSuccess(res.message);
      setReviewModalOpen(false);
      setActiveReservation(null);
      loadReservations();
    } catch (err) {
      setError(err.message || 'Failed to process reservation review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const openReviewModal = (res, action) => {
    setActiveReservation(res);
    setReviewAction(action);
    setAssignedSeat(res.seat_number || 'Desk 01 (Window Desk)');
    setAdminRemarks(
      action === 'APPROVE'
        ? 'Approved by LPU Space Allocation Cell. Please bring your University Student ID.'
        : 'Classroom required for departmental academic activities.'
    );
    setReviewModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <BookmarkCheck className="w-5 h-5 sm:w-6 sm:h-6 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Seat Reservation Administration</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Review student vacant seat booking requests and enforce university study duration policies
          </p>
        </div>

        {counts.pending > 0 && (
          <div className="self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-xs font-bold inline-flex items-center gap-2 shrink-0 whitespace-nowrap">
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="tabular-nums">{counts.pending} Pending Review</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-500/20"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center justify-between gap-3">
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="p-1 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ADMIN MAXIMUM DURATION POLICY CARD */}
      <div className="bg-gradient-to-r from-navy-950 via-slate-900 to-navy-900 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl border border-slate-800 dark:border-slate-700/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 lg:gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs font-bold mb-2 border border-sky-400/25">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Admin Policy Control</span>
            </div>
            <h3 className="text-base sm:text-xl font-bold tracking-tight text-white">
              Maximum Allowed Reservation Time Limit
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Configure the maximum duration a student is allowed to book a vacant seat in any single reservation. Students exceeding this threshold will be blocked from submitting requests.
            </p>
          </div>

          <form
            onSubmit={handleSavePolicy}
            className="bg-white/10 p-3.5 sm:p-4 rounded-2xl border border-white/15 backdrop-blur-md flex flex-col sm:flex-row sm:items-end gap-3 w-full lg:w-auto shrink-0"
          >
            <div className="w-full sm:w-auto">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Max Allowed Duration
              </label>
              <select
                value={editMaxInput}
                onChange={(e) => setEditMaxInput(e.target.value)}
                className="w-full sm:w-auto h-10 sm:h-9 px-3 bg-slate-900 border border-slate-700 rounded-xl text-base sm:text-xs font-bold text-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
              >
                <option value="30">30 Minutes (0.5 Hour)</option>
                <option value="60">60 Minutes (1 Hour)</option>
                <option value="90">90 Minutes (1.5 Hours)</option>
                <option value="120">120 Minutes (2 Hours - Standard)</option>
                <option value="180">180 Minutes (3 Hours)</option>
                <option value="240">240 Minutes (4 Hours)</option>
                <option value="300">300 Minutes (5 Hours)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={savingPolicy}
              className="w-full sm:w-auto h-10 sm:h-9 px-4 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md disabled:opacity-50 inline-flex items-center justify-center whitespace-nowrap shrink-0"
            >
              {savingPolicy ? 'Updating...' : 'Save Policy'}
            </button>
          </form>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold">
        {[
          { key: 'PENDING', label: `Pending Review (${counts.pending})` },
          { key: 'APPROVED', label: `Approved Bookings (${counts.approved})` },
          { key: 'REJECTED', label: `Declined (${counts.rejected})` },
          { key: 'ALL', label: `All Requests (${counts.total})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`h-10 sm:h-9 px-3.5 sm:px-4 rounded-xl transition-all shrink-0 whitespace-nowrap ${
              statusFilter === tab.key
                ? 'bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Reservation Requests Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
            Student Seat Booking Inquiries ({reservations.length} Displayed)
          </h3>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Max Cap: {maxDurationFormatted}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400">
            Loading reservation requests...
          </div>
        ) : reservations.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400">
            No {statusFilter !== 'ALL' ? statusFilter.toLowerCase() : ''} reservation requests found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Classroom</th>
                  <th className="py-3 px-4">Booking Date</th>
                  <th className="py-3 px-4">Time Interval</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Purpose</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {reservations.map((r) => (
                  <tr
                    key={r.reservation_id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-slate-100">{r.student_name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        Reg: {r.registration_number}
                        {r.phone_number ? ` • +91 ${r.phone_number}` : ''}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-navy-900 dark:text-sky-300 font-mono">
                        Room {r.room_number} ({r.display_name})
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Block {r.building_number} • Floor {r.floor_number}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {r.reservation_date}
                    </td>

                    <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                      {r.formatted_start} – {r.formatted_end}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 rounded-md border border-indigo-100 dark:border-indigo-500/30">
                        {r.formatted_duration}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate" title={r.purpose}>
                      {r.purpose || 'Self-Study'}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <ReservationStatusBadge status={r.status} size="sm" />
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {r.status === 'PENDING' ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openReviewModal(r, 'APPROVE')}
                            className="h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] transition-colors shadow-2xs inline-flex items-center justify-center"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => openReviewModal(r, 'REJECT')}
                            className="h-8 px-3 bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 rounded-lg font-bold text-[11px] transition-colors inline-flex items-center justify-center"
                          >
                            Decline
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">
                          {r.reviewer_name ? `Reviewed by ${r.reviewer_name}` : 'Completed'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal (Approve / Reject) */}
      {reviewModalOpen && activeReservation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setReviewModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                {reviewAction === 'APPROVE' ? 'Approve Seat Reservation' : 'Decline Reservation'}
              </h3>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                aria-label="Close review modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 mb-4 text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <div>
                <strong className="text-slate-900 dark:text-slate-100">Student:</strong>{' '}
                {activeReservation.student_name} ({activeReservation.registration_number})
              </div>
              <div>
                <strong className="text-slate-900 dark:text-slate-100">Classroom:</strong> Room{' '}
                {activeReservation.room_number} (Block {activeReservation.building_number}, Floor{' '}
                {activeReservation.floor_number})
              </div>
              <div className="tabular-nums">
                <strong className="text-slate-900 dark:text-slate-100">Schedule:</strong>{' '}
                {activeReservation.reservation_date} ({activeReservation.formatted_start} –{' '}
                {activeReservation.formatted_end})
              </div>
              <div>
                <strong className="text-slate-900 dark:text-slate-100">Duration:</strong>{' '}
                {activeReservation.formatted_duration}
              </div>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4 text-xs font-semibold">
              {reviewAction === 'APPROVE' && (
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Assign Specific Study Desk / Zone
                  </label>
                  <input
                    type="text"
                    required
                    value={assignedSeat}
                    onChange={(e) => setAssignedSeat(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Administrator Remarks / Instructions for Student
                </label>
                <textarea
                  rows="3"
                  required
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-3 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="h-11 sm:h-9 px-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 font-bold inline-flex items-center justify-center transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className={`h-11 sm:h-9 px-4 rounded-xl text-white font-bold shadow-xs inline-flex items-center justify-center transition-colors disabled:opacity-50 whitespace-nowrap ${
                    reviewAction === 'APPROVE'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submittingReview
                    ? 'Processing...'
                    : reviewAction === 'APPROVE'
                    ? 'Confirm Approval'
                    : 'Confirm Decline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
