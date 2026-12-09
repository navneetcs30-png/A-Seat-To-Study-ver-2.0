import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Plus,
  Edit3,
  Trash2,
  Layers,
  DoorOpen,
  X,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../api/client';

export default function BuildingManagement() {
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Add Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newBNum, setNewBNum] = useState('');
  const [newName, setNewName] = useState('');
  const [newFloors, setNewFloors] = useState(6);
  const [newRoomsPerFloor, setNewRoomsPerFloor] = useState(9);
  const [newCapacity, setNewCapacity] = useState(60);

  // Edit Modal State
  const [editingBuilding, setEditingBuilding] = useState(null);
  const [editName, setEditName] = useState('');
  const [editFloors, setEditFloors] = useState(6);
  const [editDesc, setEditDesc] = useState('');

  const loadBuildings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/buildings');
      setBuildings(res.buildings || []);
    } catch (err) {
      setError('Failed to load buildings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuildings();
  }, []);

  // Handle Add Building
  const handleAddBuilding = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const res = await api.post('/buildings', {
        building_number: Number(newBNum),
        name: newName,
        total_floors: Number(newFloors),
        default_rooms_per_floor: Number(newRoomsPerFloor),
        default_capacity: Number(newCapacity),
      });

      setSuccess(res.message);
      setAddModalOpen(false);
      setNewBNum('');
      setNewName('');
      loadBuildings();
    } catch (err) {
      setError(err.message || 'Failed to create building');
    }
  };

  // Handle Edit Building
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingBuilding) return;

    try {
      const res = await api.put(`/buildings/${editingBuilding.building_id}`, {
        name: editName,
        total_floors: Number(editFloors),
        description: editDesc,
      });

      setSuccess(res.message);
      setEditingBuilding(null);
      loadBuildings();
    } catch (err) {
      setError(err.message || 'Failed to update building');
    }
  };

  // Handle Delete Building
  const handleDeleteBuilding = async (bId, bNum) => {
    try {
      await api.delete(`/buildings/${bId}`);
      setConfirmDeleteId(null);
      setSuccess(`Building ${bNum} deleted successfully.`);
      loadBuildings();
    } catch (err) {
      setError(err.message || 'Failed to delete building');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 sm:w-6 sm:h-6 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>University Building Infrastructure</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage academic blocks, configure floor counts, and allocate default classroom templates
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="w-full sm:w-auto h-10 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl text-xs font-bold transition-colors shadow-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 text-sky-300 dark:text-slate-950" />
          <span>Add Academic Building</span>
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

      {/* Buildings Grid */}
      {loading ? (
        <div className="p-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="w-6 h-6 border-2 border-sky-600 dark:border-sky-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading campus buildings...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {buildings.map((b) => (
            <div
              key={b.building_id}
              className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 hover:shadow-md flex flex-col justify-between ${
                b.building_number === 25
                  ? 'border-sky-300 dark:border-sky-500/50 ring-2 ring-sky-400/20 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-12 w-12 rounded-xl bg-navy-900 dark:bg-sky-500/20 border border-transparent dark:border-sky-500/30 text-white dark:text-sky-300 flex items-center justify-center font-black text-lg shrink-0 tabular-nums">
                      {b.building_number}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base leading-tight">
                        Block {b.building_number}
                      </h3>
                      <span className="text-xs text-slate-500 dark:text-slate-400 block truncate">
                        {b.name || 'Academic Block'}
                      </span>
                    </div>
                  </div>

                  {confirmDeleteId === b.building_id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDeleteBuilding(b.building_id, b.building_number)}
                        className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-colors"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-bold transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBuilding(b);
                          setEditName(b.name);
                          setEditFloors(b.total_floors);
                          setEditDesc(b.description || '');
                        }}
                        className="h-9 w-9 inline-flex items-center justify-center text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Edit Building"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(b.building_id)}
                        className="h-9 w-9 inline-flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
                        title="Delete Building"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Info chips */}
                <div className="grid grid-cols-2 gap-2 my-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 text-[10px] block uppercase font-bold">
                        Floors
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                        {b.total_floors || 6} Floors
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-2">
                    <DoorOpen className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 text-[10px] block uppercase font-bold">
                        Classrooms
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                        {b.total_classrooms_count || 54} Rooms
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer links */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                <Link
                  to={`/admin/floors?building_id=${b.building_id}`}
                  className="text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white transition-colors"
                >
                  Manage Floors →
                </Link>
                <Link
                  to={`/admin/schedules?building_number=${b.building_number}`}
                  className="text-sky-600 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 inline-flex items-center gap-1 transition-colors"
                >
                  <span>Schedules</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Building Modal */}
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
                Add University Academic Building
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

            <form onSubmit={handleAddBuilding} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Building Number
                </label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 39"
                  value={newBNum}
                  onChange={(e) => setNewBNum(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Building Name / Department
                </label>
                <input
                  type="text"
                  placeholder="e.g. School of Design (Block 39)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Floors
                  </label>
                  <input
                    type="number"
                    value={newFloors}
                    onChange={(e) => setNewFloors(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Rooms/Floor
                  </label>
                  <input
                    type="number"
                    value={newRoomsPerFloor}
                    onChange={(e) => setNewRoomsPerFloor(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Seats/Room
                  </label>
                  <input
                    type="number"
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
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
                  Create Building
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Building Modal */}
      {editingBuilding && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setEditingBuilding(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                Edit Building {editingBuilding.building_number}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBuilding(null)}
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Building Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Total Floors
                </label>
                <input
                  type="number"
                  required
                  value={editFloors}
                  onChange={(e) => setEditFloors(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Description
                </label>
                <textarea
                  rows="3"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-3 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBuilding(null)}
                  className="h-11 sm:h-9 px-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 font-bold inline-flex items-center justify-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl font-bold shadow-xs inline-flex items-center justify-center transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
