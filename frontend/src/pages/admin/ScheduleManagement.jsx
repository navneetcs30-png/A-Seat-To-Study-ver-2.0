import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarRange,
  Building2,
  Layers,
  DoorOpen,
  Plus,
  Trash2,
  Edit3,
  Copy,
  Check,
  X,
  Clock,
  Sparkles,
  AlertCircle,
  Calendar,
  Layers2,
  FileSpreadsheet,
} from 'lucide-react';
import { api } from '../../api/client';
import { useTime } from '../../context/TimeContext';
import TimetableSheetUploadModal from '../../components/TimetableSheetUploadModal';

export default function ScheduleManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedDate, format12H } = useTime();

  // Selections
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(searchParams.get('building_number') || '25');
  const [floors, setFloors] = useState([]);
  const [selectedFloor, setSelectedFloor] = useState(searchParams.get('floor_number') || '2');
  const [classrooms, setClassrooms] = useState([]);
  const [selectedClassroomId, setSelectedClassroomId] = useState(searchParams.get('classroom_id') || '');
  const [scheduleDate, setScheduleDate] = useState(selectedDate);

  // Timetable slots
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmDeleteSlotId, setConfirmDeleteSlotId] = useState(null);

  // Add / Edit Slot Modal
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [slotStatus, setSlotStatus] = useState('Vacant');
  const [slotTitle, setSlotTitle] = useState('Open Self-Study Period');
  const [courseCode, setCourseCode] = useState('');
  const [facultyName, setFacultyName] = useState('');

  // Copy to Dates Modal
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [targetDate1, setTargetDate1] = useState('');
  const [targetDate2, setTargetDate2] = useState('');

  // Replicate to Floor Modal
  const [replicateModalOpen, setReplicateModalOpen] = useState(false);

  // Upload Timetable Sheet Modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  // Load Buildings
  useEffect(() => {
    async function loadBuildings() {
      try {
        const res = await api.get('/buildings');
        setBuildings(res.buildings || []);
      } catch (err) {
        setError('Failed to fetch buildings');
      }
    }
    loadBuildings();
  }, []);

  // Load Floors when Building changes
  useEffect(() => {
    async function loadFloors() {
      if (!selectedBuilding) return;
      try {
        const b = buildings.find((item) => String(item.building_number) === String(selectedBuilding));
        if (b) {
          const res = await api.get(`/floors/building/${b.building_id}`);
          setFloors(res.floors || []);
        }
      } catch (err) {
        console.error('Error fetching floors:', err);
      }
    }
    loadFloors();
  }, [selectedBuilding, buildings]);

  // Load Classrooms when Floor changes
  useEffect(() => {
    async function loadClassrooms() {
      if (!selectedBuilding || !selectedFloor) return;
      try {
        const res = await api.get(
          `/classrooms?building_number=${selectedBuilding}&floor_number=${selectedFloor}`
        );
        const cList = res.classrooms || [];
        setClassrooms(cList);

        if (cList.length > 0) {
          const requestedId = searchParams.get('classroom_id');
          const match =
            cList.find((c) => String(c.classroom_id) === String(requestedId)) ||
            cList.find((c) => c.room_number === '205') ||
            cList[0];
          setSelectedClassroomId(String(match.classroom_id));
        } else {
          setSelectedClassroomId('');
        }
      } catch (err) {
        console.error('Error fetching classrooms:', err);
      }
    }
    loadClassrooms();
  }, [selectedBuilding, selectedFloor]);

  // Load Schedules for Selected Classroom & Date
  const loadSchedules = async () => {
    if (!selectedClassroomId) {
      setSchedules([]);
      return;
    }
    try {
      setLoading(true);
      setError('');
      setConfirmDeleteSlotId(null);
      const res = await api.get(`/schedules/classroom/${selectedClassroomId}?date=${scheduleDate}`);
      setSchedules(res.schedules || []);
    } catch (err) {
      setError('Failed to load schedule for this date');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedules();
  }, [selectedClassroomId, scheduleDate]);

  // Add or Edit Slot
  const handleSaveSlot = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingSlotId) {
        await api.put(`/schedules/slot/${editingSlotId}`, {
          start_time: startTime,
          end_time: endTime,
          status: slotStatus,
          title: slotTitle,
          course_code: courseCode || null,
          faculty_name: facultyName || null,
        });
        setSuccess('Slot updated successfully');
      } else {
        await api.post('/schedules/slot', {
          classroom_id: Number(selectedClassroomId),
          schedule_date: scheduleDate,
          start_time: startTime,
          end_time: endTime,
          status: slotStatus,
          title: slotTitle,
          course_code: courseCode || null,
          faculty_name: facultyName || null,
        });
        setSuccess('Slot published immediately to students');
      }

      setSlotModalOpen(false);
      setEditingSlotId(null);
      loadSchedules();
    } catch (err) {
      setError(err.message || 'Schedule conflict: Overlapping slots are not allowed.');
    }
  };

  // Delete Slot
  const handleDeleteSlot = async (slotId) => {
    try {
      await api.delete(`/schedules/slot/${slotId}`);
      setConfirmDeleteSlotId(null);
      setSuccess('Slot deleted successfully');
      loadSchedules();
    } catch (err) {
      setError(err.message || 'Failed to delete slot');
    }
  };

  // Preset: Load Room 205 Official Schedule Template
  const handleApplyPresetTemplate = async () => {
    if (!selectedClassroomId) return;
    try {
      setLoading(true);
      const slots = [
        { start_time: '09:00', end_time: '10:00', status: 'Occupied', title: 'CSE320: Operating Systems', course_code: 'CSE320' },
        { start_time: '10:00', end_time: '12:00', status: 'Vacant', title: 'Open Self-Study Block', course_code: null },
        { start_time: '12:00', end_time: '13:00', status: 'Occupied', title: 'INT219: Front End Development', course_code: 'INT219' },
        { start_time: '13:00', end_time: '15:00', status: 'Vacant', title: 'Afternoon Study & Practice', course_code: null },
        { start_time: '15:00', end_time: '17:00', status: 'Occupied', title: 'MTH401: Discrete Mathematics', course_code: 'MTH401' },
      ];

      await api.post('/schedules/bulk-set', {
        classroom_id: Number(selectedClassroomId),
        schedule_date: scheduleDate,
        slots,
      });

      setSuccess(`Published official LPU timetable template (9 AM - 5 PM) to Room on ${scheduleDate}!`);
      loadSchedules();
    } catch (err) {
      setError(err.message || 'Failed to apply preset');
    } finally {
      setLoading(false);
    }
  };

  // Preset: Mark entire day vacant (9 AM - 5 PM)
  const handleMarkEntireDayVacant = async () => {
    if (!selectedClassroomId) return;
    try {
      setLoading(true);
      const slots = [
        { start_time: '09:00', end_time: '17:00', status: 'Vacant', title: 'Full Day Open Study Period', course_code: null },
      ];

      await api.post('/schedules/bulk-set', {
        classroom_id: Number(selectedClassroomId),
        schedule_date: scheduleDate,
        slots,
      });

      setSuccess(`Room marked completely VACANT from 9:00 AM to 5:00 PM for ${scheduleDate}`);
      loadSchedules();
    } catch (err) {
      setError(err.message || 'Failed to set full day vacant');
    } finally {
      setLoading(false);
    }
  };

  // Handle Copy to Target Dates
  const handleCopySchedule = async (e) => {
    e.preventDefault();
    const targetDates = [targetDate1, targetDate2].filter(Boolean);
    if (targetDates.length === 0) {
      setError('Please provide at least one target date.');
      return;
    }

    try {
      const res = await api.post('/schedules/copy', {
        classroom_id: Number(selectedClassroomId),
        source_date: scheduleDate,
        target_dates: targetDates,
      });

      setSuccess(res.message);
      setCopyModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to copy schedule');
    }
  };

  const otherClassroomIds = classrooms
    .filter((c) => String(c.classroom_id) !== String(selectedClassroomId))
    .map((c) => c.classroom_id);

  // Handle Replicate to all classrooms on floor
  const handleConfirmReplicateToFloor = async () => {
    if (otherClassroomIds.length === 0) {
      setError('No other classrooms on this floor to copy to.');
      setReplicateModalOpen(false);
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/schedules/copy-to-rooms', {
        source_classroom_id: Number(selectedClassroomId),
        target_classroom_ids: otherClassroomIds,
        date: scheduleDate,
      });

      setSuccess(res.message);
      setReplicateModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to replicate schedule to floor');
    } finally {
      setLoading(false);
    }
  };

  const selectedClassroomObj = classrooms.find(
    (c) => String(c.classroom_id) === String(selectedClassroomId)
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <CalendarRange className="w-5 h-5 sm:w-6 sm:h-6 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Classroom Timetable & Schedule Management</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Maintain daily occupied and vacant intervals (9:00 AM – 5:00 PM). Updates reflect immediately on student dashboard.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setUploadModalOpen(true)}
            className="h-10 sm:h-9 px-3.5 bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl text-xs font-bold transition-colors shadow-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
            <span>Upload Timetable Sheet</span>
          </button>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
            <button
              type="button"
              onClick={handleApplyPresetTemplate}
              className="h-10 sm:h-9 px-3 sm:px-3.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold transition-colors shadow-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              title="Load Building 25 Room 205 official schedule pattern"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Room 205 Preset</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingSlotId(null);
                setStartTime('10:00');
                setEndTime('12:00');
                setSlotStatus('Vacant');
                setSlotTitle('Available Self-Study Slot');
                setCourseCode('');
                setFacultyName('');
                setSlotModalOpen(true);
              }}
              className="h-10 sm:h-9 px-4 bg-navy-900 dark:bg-slate-800 hover:bg-navy-800 dark:hover:bg-slate-700 text-white dark:text-slate-100 dark:border dark:border-slate-700 rounded-xl text-xs font-bold transition-colors shadow-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-sky-300 dark:text-sky-400 shrink-0" />
              <span>Add Slot</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{error}</span>
          </div>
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
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{success}</span>
          </div>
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

      {/* Selector Matrix: Building -> Floor -> Classroom -> Date */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {/* 1. Building */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>1. Building</span>
            </label>
            <select
              value={selectedBuilding}
              onChange={(e) => {
                setSelectedBuilding(e.target.value);
                setSearchParams({ building_number: e.target.value, floor_number: selectedFloor });
              }}
              className="w-full h-10 sm:h-9 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {[25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38].map((b) => (
                <option key={b} value={b}>
                  Building {b} {b === 25 ? '(CSE Hub)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Floor */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>2. Floor Level</span>
            </label>
            <select
              value={selectedFloor}
              onChange={(e) => {
                setSelectedFloor(e.target.value);
                setSearchParams({ building_number: selectedBuilding, floor_number: e.target.value });
              }}
              className="w-full h-10 sm:h-9 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {(floors.length > 0 ? floors.map((f) => f.floor_number) : [1, 2, 3, 4, 5, 6]).map(
                (f) => (
                  <option key={f} value={f}>
                    Floor {f}
                  </option>
                )
              )}
            </select>
          </div>

          {/* 3. Classroom */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
              <DoorOpen className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>3. Classroom</span>
            </label>
            <select
              value={selectedClassroomId}
              onChange={(e) => setSelectedClassroomId(e.target.value)}
              className="w-full h-10 sm:h-9 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {classrooms.map((c) => (
                <option key={c.classroom_id} value={c.classroom_id}>
                  Room {c.room_number} ({c.display_name} • {c.seating_capacity} Seats)
                </option>
              ))}
            </select>
          </div>

          {/* 4. Date */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>4. Schedule Date</span>
            </label>
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className="w-full h-10 sm:h-9 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 tabular-nums"
            />
          </div>
        </div>

        {/* Action ribbon for schedule operations */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-400">
            <span className="font-bold text-slate-900 dark:text-slate-100">
              {selectedClassroomObj?.display_name || 'Classroom'}
            </span>
            <span>•</span>
            <span className="tabular-nums">{selectedClassroomObj?.seating_capacity || 60} Seats</span>
            <span>•</span>
            <span className="tabular-nums">Date: {scheduleDate}</span>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2 w-full lg:w-auto">
            <button
              type="button"
              onClick={handleMarkEntireDayVacant}
              className="h-10 sm:h-8 px-3 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-500/30 rounded-xl sm:rounded-lg font-bold transition-colors inline-flex items-center justify-center whitespace-nowrap"
            >
              Mark Full Day Vacant
            </button>

            <button
              type="button"
              onClick={() => {
                const tmr = new Date(new Date(scheduleDate).getTime() + 86400000)
                  .toISOString()
                  .split('T')[0];
                const dayAft = new Date(new Date(scheduleDate).getTime() + 86400000 * 2)
                  .toISOString()
                  .split('T')[0];
                setTargetDate1(tmr);
                setTargetDate2(dayAft);
                setCopyModalOpen(true);
              }}
              className="h-10 sm:h-8 px-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl sm:rounded-lg font-bold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy to Dates</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (otherClassroomIds.length === 0) {
                  setError('No other classrooms on this floor to copy to.');
                  return;
                }
                setReplicateModalOpen(true);
              }}
              className="h-10 sm:h-8 px-3 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 border border-indigo-200 dark:border-indigo-500/30 rounded-xl sm:rounded-lg font-bold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Layers2 className="w-3.5 h-3.5" />
              <span>Replicate to Floor {selectedFloor}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Timetable Table & Visual Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
              Daily Timetable Schedule (9:00 AM – 5:00 PM)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Non-overlapping time periods configured for {selectedClassroomObj?.display_name || 'this room'}
            </p>
          </div>

          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 tabular-nums whitespace-nowrap">
            {schedules.length} Slot(s) Configured
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="w-6 h-6 border-2 border-sky-600 dark:border-sky-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-slate-400">Loading timetable...</p>
          </div>
        ) : schedules.length === 0 ? (
          <div className="p-8 sm:p-12 text-center">
            <Clock className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              No Timetable Configured for this Date
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Students will see &ldquo;Schedule Not Updated&rdquo; for this room until you publish slots. Load the Room 205 preset or add a manual interval below.
            </p>
            <div className="mt-4 grid grid-cols-1 sm:flex sm:items-center sm:justify-center gap-2 max-w-xs sm:max-w-none mx-auto">
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="h-10 sm:h-9 px-4 bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Upload Timetable Sheet</span>
              </button>
              <button
                type="button"
                onClick={handleApplyPresetTemplate}
                className="h-10 sm:h-9 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold inline-flex items-center justify-center transition-colors"
              >
                Load Room 205 Preset
              </button>
              <button
                type="button"
                onClick={() => setSlotModalOpen(true)}
                className="h-10 sm:h-9 px-4 bg-navy-900 dark:bg-slate-800 hover:bg-navy-800 dark:hover:bg-slate-700 text-white dark:text-slate-100 rounded-xl text-xs font-bold inline-flex items-center justify-center transition-colors"
              >
                Add Manual Slot
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Time Interval</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Course / Session Title</th>
                  <th className="py-3 px-4">Course Code</th>
                  <th className="py-3 px-4">Last Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {schedules.map((slot) => {
                  const isVacant = slot.status.toLowerCase() === 'vacant';
                  return (
                    <tr
                      key={slot.schedule_id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100 text-sm font-mono tabular-nums whitespace-nowrap">
                        {slot.formatted_start || format12H(slot.start_time)} –{' '}
                        {slot.formatted_end || format12H(slot.end_time)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black tracking-wide border ${
                            isVacant
                              ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                              : 'bg-rose-100 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                          }`}
                        >
                          {slot.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">
                        {slot.title || (isVacant ? 'Open Study Space' : 'Class / Lecture')}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {slot.course_code || '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                        {slot.updated_by_name || 'Admin'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmDeleteSlotId === slot.schedule_id ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteSlot(slot.schedule_id)}
                              className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlotId(null)}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-bold transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSlotId(slot.schedule_id);
                                setStartTime(slot.start_time);
                                setEndTime(slot.end_time);
                                setSlotStatus(slot.status);
                                setSlotTitle(slot.title || '');
                                setCourseCode(slot.course_code || '');
                                setFacultyName(slot.faculty_name || '');
                                setSlotModalOpen(true);
                              }}
                              className="h-9 w-9 inline-flex items-center justify-center text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Edit Slot"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlotId(slot.schedule_id)}
                              className="h-9 w-9 inline-flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
                              title="Delete Slot"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Slot Modal */}
      {slotModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setSlotModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                {editingSlotId ? 'Edit Timetable Slot' : 'Add Timetable Slot'}
              </h3>
              <button
                type="button"
                onClick={() => setSlotModalOpen(false)}
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-bold font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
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
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-bold font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSlotStatus('Vacant');
                      if (!slotTitle || slotTitle.includes('Lecture')) {
                        setSlotTitle('Available Study Space');
                      }
                    }}
                    className={`h-11 sm:h-10 px-3 rounded-xl border font-bold transition-all inline-flex items-center justify-center gap-2 ${
                      slotStatus === 'Vacant'
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-400 dark:border-emerald-500/50 ring-2 ring-emerald-400/20'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>VACANT</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSlotStatus('Occupied');
                      if (!slotTitle || slotTitle.includes('Study Space')) {
                        setSlotTitle('Lecture Class');
                      }
                    }}
                    className={`h-11 sm:h-10 px-3 rounded-xl border font-bold transition-all inline-flex items-center justify-center gap-2 ${
                      slotStatus === 'Occupied'
                        ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-400 dark:border-rose-500/50 ring-2 ring-rose-400/20'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span>OCCUPIED</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Title / Subject Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CSE320: Operating Systems Lecture"
                  value={slotTitle}
                  onChange={(e) => setSlotTitle(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Course Code (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CSE320"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono uppercase text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Faculty (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Sharma"
                    value={facultyName}
                    onChange={(e) => setFacultyName(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="pt-3 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSlotModalOpen(false)}
                  className="h-11 sm:h-9 px-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 font-bold inline-flex items-center justify-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl font-bold shadow-xs inline-flex items-center justify-center transition-colors"
                >
                  {editingSlotId ? 'Save Changes' : 'Publish Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Copy Schedule to Target Dates Modal */}
      {copyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setCopyModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                Copy Timetable to Other Dates
              </h3>
              <button
                type="button"
                onClick={() => setCopyModalOpen(false)}
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCopySchedule} className="space-y-4 text-xs font-semibold">
              <p className="text-slate-600 dark:text-slate-400">
                Replicate all {schedules.length} slot(s) from{' '}
                <strong className="text-slate-900 dark:text-slate-100 tabular-nums">
                  {scheduleDate}
                </strong>{' '}
                to:
              </p>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Target Date 1
                </label>
                <input
                  type="date"
                  required
                  value={targetDate1}
                  onChange={(e) => setTargetDate1(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Target Date 2 (Optional)
                </label>
                <input
                  type="date"
                  value={targetDate2}
                  onChange={(e) => setTargetDate2(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-3 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCopyModalOpen(false)}
                  className="h-11 sm:h-9 px-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 font-bold inline-flex items-center justify-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl font-bold shadow-xs inline-flex items-center justify-center transition-colors"
                >
                  Copy & Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Replicate to Floor Confirmation Modal */}
      {replicateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setReplicateModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                Replicate to Floor {selectedFloor}
              </h3>
              <button
                type="button"
                onClick={() => setReplicateModalOpen(false)}
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
              This will copy the current timetable for{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {selectedClassroomObj?.display_name || 'this classroom'}
              </strong>{' '}
              on <strong className="text-slate-900 dark:text-slate-100 tabular-nums">{scheduleDate}</strong> to all{' '}
              <strong className="text-slate-900 dark:text-slate-100 tabular-nums">
                {otherClassroomIds.length}
              </strong>{' '}
              other classrooms on Floor {selectedFloor}.
            </p>

            <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplicateModalOpen(false)}
                className="h-11 sm:h-9 px-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-300 font-bold inline-flex items-center justify-center transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReplicateToFloor}
                className="h-11 sm:h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs inline-flex items-center justify-center transition-colors"
              >
                Replicate Now
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Upload University Timetable Sheet Modal */}
      {uploadModalOpen && (
        <TimetableSheetUploadModal
          isOpen={uploadModalOpen}
          onClose={() => setUploadModalOpen(false)}
          defaultDate={scheduleDate}
          onImported={(res) => {
            setUploadModalOpen(false);
            setError('');
            setSuccess(
              res.message ||
                `Published ${res.summary?.committedSlots || 0} slot(s) across ${res.summary?.roomsAffected || 0} classroom(s).`
            );
            const first = res.firstImportedRoom;
            if (first) {
              setSelectedBuilding(String(first.building_number));
              setSelectedFloor(String(first.floor_number));
              setScheduleDate(first.schedule_date);
              setSearchParams({
                building_number: String(first.building_number),
                floor_number: String(first.floor_number),
                classroom_id: String(first.classroom_id),
              });
              if (
                String(first.building_number) === String(selectedBuilding) &&
                String(first.floor_number) === String(selectedFloor) &&
                String(first.classroom_id) === String(selectedClassroomId) &&
                first.schedule_date === scheduleDate
              ) {
                loadSchedules();
              }
            } else {
              loadSchedules();
            }
          }}
        />
      )}
    </div>
  );
}
