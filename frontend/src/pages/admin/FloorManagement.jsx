import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Layers, Plus, Trash2, ArrowRight, X } from 'lucide-react';
import { api } from '../../api/client';

export default function FloorManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState('');
  const [floors, setFloors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Add floor modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newFloorNum, setNewFloorNum] = useState(7);
  const [newRooms, setNewRooms] = useState(9);
  const [newCapacity, setNewCapacity] = useState(60);

  // Load buildings
  useEffect(() => {
    async function loadBuildings() {
      try {
        const res = await api.get('/buildings');
        const bList = res.buildings || [];
        setBuildings(bList);

        const queryBId = searchParams.get('building_id');
        if (queryBId) {
          setSelectedBuildingId(queryBId);
        } else if (bList.length > 0) {
          const b25 = bList.find((b) => b.building_number === 25) || bList[0];
          setSelectedBuildingId(String(b25.building_id));
        }
      } catch (err) {
        setError('Failed to fetch buildings');
      }
    }
    loadBuildings();
  }, []);

  // Load floors when selected building changes
  const loadFloors = async (bId) => {
    if (!bId) return;
    try {
      setLoading(true);
      const res = await api.get(`/floors/building/${bId}`);
      setFloors(res.floors || []);
    } catch (err) {
      setError('Failed to load floors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedBuildingId) {
      setConfirmDeleteId(null);
      loadFloors(selectedBuildingId);
    }
  }, [selectedBuildingId]);

  // Handle Add Floor
  const handleAddFloor = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/floors/building/${selectedBuildingId}`, {
        floor_number: Number(newFloorNum),
        default_rooms: Number(newRooms),
        default_capacity: Number(newCapacity),
      });
      setSuccess(res.message);
      setAddModalOpen(false);
      loadFloors(selectedBuildingId);
    } catch (err) {
      setError(err.message || 'Failed to add floor');
    }
  };

  // Handle Delete Floor
  const handleDeleteFloor = async (floorId, fNum) => {
    try {
      await api.delete(`/floors/${floorId}`);
      setConfirmDeleteId(null);
      setSuccess(`Floor ${fNum} deleted successfully`);
      loadFloors(selectedBuildingId);
    } catch (err) {
      setError(err.message || 'Failed to delete floor');
    }
  };

  const currentBuilding = buildings.find((b) => String(b.building_id) === String(selectedBuildingId));

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Building Floor Management</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure individual floor levels, add new storeys, and manage floor-wise classrooms
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const maxF = floors.length > 0 ? Math.max(...floors.map((f) => f.floor_number)) : 0;
            setNewFloorNum(maxF + 1);
            setAddModalOpen(true);
          }}
          className="w-full sm:w-auto h-10 sm:h-9 px-4 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl text-xs font-bold transition-colors shadow-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 text-sky-300 dark:text-slate-950" />
          <span>Add Floor to Block {currentBuilding?.building_number}</span>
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

      {/* Select Building Pills */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-2xs">
        <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block mb-2.5">
          Select Academic Block
        </label>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {buildings.map((b) => (
            <button
              key={b.building_id}
              type="button"
              onClick={() => {
                setSelectedBuildingId(String(b.building_id));
                setSearchParams({ building_id: String(b.building_id) });
              }}
              className={`h-10 sm:h-9 px-3.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
                String(selectedBuildingId) === String(b.building_id)
                  ? 'bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              Block {b.building_number}
            </button>
          ))}
        </div>
      </div>

      {/* Floors List */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
            Floors in Block {currentBuilding?.building_number} ({floors.length} Configured)
          </h3>
        </div>

        {loading ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="w-6 h-6 border-2 border-indigo-600 dark:border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-slate-400">Loading floors...</p>
          </div>
        ) : floors.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No floors added to this building yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {floors.map((fl) => (
              <div
                key={fl.floor_id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center font-black text-lg tabular-nums">
                        F{fl.floor_number}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                          Floor {fl.floor_number}
                        </h4>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Block {fl.building_number}
                        </span>
                      </div>
                    </div>

                    {confirmDeleteId === fl.floor_id ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDeleteFloor(fl.floor_id, fl.floor_number)}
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
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(fl.floor_id)}
                        className="h-9 w-9 inline-flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors shrink-0"
                        title="Delete Floor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Classrooms on this Floor</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 font-mono text-sm tabular-nums">
                      {fl.total_classrooms} Rooms
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                  <Link
                    to={`/admin/classrooms?building_number=${fl.building_number}&floor_number=${fl.floor_number}`}
                    className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 inline-flex items-center gap-1 transition-colors"
                  >
                    <span>View Classrooms</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <Link
                    to={`/admin/schedules?building_number=${fl.building_number}&floor_number=${fl.floor_number}`}
                    className="text-slate-500 dark:text-slate-400 hover:text-navy-900 dark:hover:text-sky-400 transition-colors"
                  >
                    Timetable Grid →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Floor Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                Add Floor to Block {currentBuilding?.building_number}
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

            <form onSubmit={handleAddFloor} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Floor Level Number
                </label>
                <input
                  type="number"
                  required
                  value={newFloorNum}
                  onChange={(e) => setNewFloorNum(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Default Classrooms to Generate
                </label>
                <input
                  type="number"
                  value={newRooms}
                  onChange={(e) => setNewRooms(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Seating Capacity per Room
                </label>
                <input
                  type="number"
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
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
                  Add Floor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
