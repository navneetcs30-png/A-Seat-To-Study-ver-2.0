import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  DoorOpen,
  Plus,
  Edit3,
  X,
  Search,
  Building2,
  Layers,
} from 'lucide-react';
import { api } from '../../api/client';

export default function ClassroomManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(searchParams.get('building_number') || '25');
  const [selectedFloor, setSelectedFloor] = useState(searchParams.get('floor_number') || '2');
  const [floors, setFloors] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add Classroom Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newRoomNum, setNewRoomNum] = useState('');
  const [newCapacity, setNewCapacity] = useState(60);
  const [newRoomType, setNewRoomType] = useState('Lecture Hall');
  const [newFacilities, setNewFacilities] = useState('Projector, AC, Power Plugs, Wi-Fi');

  // Edit Classroom Modal
  const [editingRoom, setEditingRoom] = useState(null);
  const [editRoomNum, setEditRoomNum] = useState('');
  const [editCapacity, setEditCapacity] = useState(60);
  const [editRoomType, setEditRoomType] = useState('Lecture Hall');
  const [editFacilities, setEditFacilities] = useState('');

  // Load buildings
  useEffect(() => {
    async function loadBuildings() {
      try {
        const res = await api.get('/buildings');
        setBuildings(res.buildings || []);
      } catch (err) {
        setError('Failed to load buildings');
      }
    }
    loadBuildings();
  }, []);

  // Load floors for selected building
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

  // Load classrooms
  const loadClassrooms = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        building_number: selectedBuilding,
        include_inactive: 'true',
      });
      if (selectedFloor && selectedFloor !== 'ALL') {
        params.append('floor_number', selectedFloor);
      }
      if (searchTerm.trim()) {
        params.append('query', searchTerm.trim());
      }

      const res = await api.get(`/classrooms?${params.toString()}`);
      setClassrooms(res.classrooms || []);
    } catch (err) {
      setError('Failed to load classrooms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClassrooms();
  }, [selectedBuilding, selectedFloor, searchTerm]);

  // Handle Add Classroom
  const handleAddClassroom = async (e) => {
    e.preventDefault();
    try {
      const currentFloorObj = floors.find((f) => String(f.floor_number) === String(selectedFloor));
      if (!currentFloorObj) {
        setError('Please select a specific floor first.');
        return;
      }

      const res = await api.post('/classrooms', {
        floor_id: currentFloorObj.floor_id,
        room_number: newRoomNum.trim(),
        seating_capacity: Number(newCapacity),
        room_type: newRoomType,
        facilities: newFacilities,
      });

      setSuccess(res.message);
      setAddModalOpen(false);
      setNewRoomNum('');
      loadClassrooms();
    } catch (err) {
      setError(err.message || 'Failed to create classroom');
    }
  };

  // Handle Edit Classroom
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingRoom) return;
    try {
      const res = await api.put(`/classrooms/${editingRoom.classroom_id}`, {
        room_number: editRoomNum.trim(),
        seating_capacity: Number(editCapacity),
        room_type: editRoomType,
        facilities: editFacilities,
      });

      setSuccess(res.message);
      setEditingRoom(null);
      loadClassrooms();
    } catch (err) {
      setError(err.message || 'Failed to update classroom');
    }
  };

  // Handle Toggle Active/Inactive
  const handleToggleStatus = async (roomId) => {
    try {
      const res = await api.patch(`/classrooms/${roomId}/status`, {});
      setSuccess(res.message);
      loadClassrooms();
    } catch (err) {
      setError(err.message || 'Failed to toggle status');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <DoorOpen className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600 dark:text-purple-400 shrink-0" />
            <span>Classroom Facility Management</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure rooms, adjust seating capacity, manage audio/visual facilities, and toggle active status
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const defaultNum = selectedFloor !== 'ALL' ? `${selectedFloor}10` : '110';
            setNewRoomNum(defaultNum);
            setAddModalOpen(true);
          }}
          className="w-full sm:w-auto h-10 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl text-xs font-bold transition-colors shadow-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 text-sky-300 dark:text-slate-950" />
          <span>Add Classroom{selectedFloor !== 'ALL' ? ` (Floor ${selectedFloor})` : ''}</span>
        </button>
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

      {/* Filter Ribbon: Building & Floor Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider shrink-0">
              Building
            </span>
            <select
              value={selectedBuilding}
              onChange={(e) => {
                setSelectedBuilding(e.target.value);
                setSearchParams({ building_number: e.target.value, floor_number: selectedFloor });
              }}
              className="flex-1 sm:flex-none h-10 sm:h-9 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-base sm:text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {[25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38].map((b) => (
                <option key={b} value={b}>
                  Building {b}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 max-w-full overflow-x-auto pb-0.5">
            <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider shrink-0">
              Floor
            </span>
            <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedFloor('ALL')}
                className={`h-8 sm:h-7 px-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  selectedFloor === 'ALL'
                    ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-sky-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                All
              </button>
              {[1, 2, 3, 4, 5, 6].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSelectedFloor(String(f))}
                  className={`h-8 sm:h-7 px-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    String(selectedFloor) === String(f)
                      ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-sky-400 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  F{f}
                </button>
              ))}
            </div>
          </div>

          {/* Quick search input */}
          <div className="relative w-full lg:w-52">
            <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search room..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-10 sm:h-9 pl-9 sm:pl-8 pr-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-base sm:text-xs font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>
      </div>

      {/* Classrooms Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
            Classroom Directory ({classrooms.length} Listed)
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">Block {selectedBuilding}</span>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="w-6 h-6 border-2 border-purple-600 dark:border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-slate-400">Loading classrooms...</p>
          </div>
        ) : classrooms.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400">
            No classrooms found matching your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Room No.</th>
                  <th className="py-3 px-4">Display ID</th>
                  <th className="py-3 px-4">Floor Level</th>
                  <th className="py-3 px-4">Capacity</th>
                  <th className="py-3 px-4">Room Type</th>
                  <th className="py-3 px-4">Facilities</th>
                  <th className="py-3 px-4">Active Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {classrooms.map((c) => (
                  <tr
                    key={c.classroom_id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-slate-100 text-sm tabular-nums whitespace-nowrap">
                      {c.room_number}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-sky-700 dark:text-sky-400 whitespace-nowrap">
                      {c.display_name}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      Floor {c.floor_number}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                      {c.seating_capacity} Seats
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.room_type || 'Lecture Hall'}
                    </td>
                    <td
                      className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-xs truncate"
                      title={c.facilities}
                    >
                      {c.facilities || 'Standard'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(c.classroom_id)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors inline-flex items-center gap-1.5 ${
                          c.is_active
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            c.is_active ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-500'
                          }`}
                        />
                        <span>{c.is_active ? 'ACTIVE' : 'INACTIVE'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/schedules?classroom_id=${c.classroom_id}&building_number=${c.building_number}&floor_number=${c.floor_number}`}
                          className="h-8 px-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 rounded-lg font-bold text-[11px] inline-flex items-center justify-center transition-colors"
                          title="Edit Schedule"
                        >
                          Timetable
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRoom(c);
                            setEditRoomNum(c.room_number);
                            setEditCapacity(c.seating_capacity);
                            setEditRoomType(c.room_type || 'Lecture Hall');
                            setEditFacilities(c.facilities || '');
                          }}
                          className="h-9 w-9 inline-flex items-center justify-center text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Edit Classroom"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Classroom Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                Add Classroom (Block {selectedBuilding})
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddClassroom} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Room Number
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 205"
                    value={newRoomNum}
                    onChange={(e) => setNewRoomNum(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Capacity (Seats)
                  </label>
                  <input
                    type="number"
                    required
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Room Type
                </label>
                <select
                  value={newRoomType}
                  onChange={(e) => setNewRoomType(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="Lecture Hall">Lecture Hall</option>
                  <option value="Advanced Computer Lab">Advanced Computer Lab</option>
                  <option value="Smart Seminar Hall">Smart Seminar Hall</option>
                  <option value="Tutorial Room">Tutorial Room</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Amenities & Facilities
                </label>
                <input
                  type="text"
                  value={newFacilities}
                  onChange={(e) => setNewFacilities(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-3 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="h-11 sm:h-9 px-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 font-bold inline-flex items-center justify-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl font-bold shadow-xs inline-flex items-center justify-center transition-colors"
                >
                  Save Classroom
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Classroom Modal */}
      {editingRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setEditingRoom(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                Edit Classroom {editingRoom.display_name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Room Number
                  </label>
                  <input
                    type="text"
                    required
                    value={editRoomNum}
                    onChange={(e) => setEditRoomNum(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Capacity (Seats)
                  </label>
                  <input
                    type="number"
                    required
                    value={editCapacity}
                    onChange={(e) => setEditCapacity(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Room Type
                </label>
                <select
                  value={editRoomType}
                  onChange={(e) => setEditRoomType(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="Lecture Hall">Lecture Hall</option>
                  <option value="Advanced Computer Lab">Advanced Computer Lab</option>
                  <option value="Smart Seminar Hall">Smart Seminar Hall</option>
                  <option value="Tutorial Room">Tutorial Room</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Amenities
                </label>
                <input
                  type="text"
                  value={editFacilities}
                  onChange={(e) => setEditFacilities(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-3 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="h-11 sm:h-9 px-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 font-bold inline-flex items-center justify-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl font-bold shadow-xs inline-flex items-center justify-center transition-colors"
                >
                  Update Classroom
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
