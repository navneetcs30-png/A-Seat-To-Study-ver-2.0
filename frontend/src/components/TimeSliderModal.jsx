import React from 'react';
import { X, Clock, RotateCcw, Zap } from 'lucide-react';
import { useTime } from '../context/TimeContext';

export default function TimeSliderModal({ isOpen, onClose }) {
  const { 
    isLive, 
    setIsLive, 
    selectedDate, 
    setSelectedDate, 
    simulatedTime, 
    setSimulatedTime, 
    effectiveTime, 
    format12H, 
    resetToLive, 
    setPresetTime 
  } = useTime();

  if (!isOpen) return null;

  const presets = [
    { label: '09:30 AM', time: '09:30', desc: 'Morning Lecture Block' },
    { label: '10:30 AM', time: '10:30', desc: 'Room 205 Vacant Study Slot' },
    { label: '12:30 PM', time: '12:30', desc: 'Midday Break & Study Slot' },
    { label: '02:00 PM', time: '14:00', desc: 'Afternoon Free Period' },
    { label: '04:00 PM', time: '16:00', desc: 'Late Afternoon Revision' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-lg max-h-[90dvh] overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col border border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-navy-900 to-slate-900 text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-white text-sm sm:text-base truncate">Schedule Time & Date Navigator</h3>
              <p className="text-xs text-slate-300 truncate">View live availability or inspect any timeslot</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close time navigator"
            className="h-10 w-10 inline-flex items-center justify-center text-slate-400 hover:text-white rounded-xl hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {/* Live vs Custom Mode Toggle */}
          <div className="p-1 bg-slate-100 dark:bg-slate-800 rounded-xl grid grid-cols-2 gap-1 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={resetToLive}
              className={`h-10 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isLive 
                  ? 'bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-xs' 
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${isLive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              <span>Live Clock</span>
            </button>

            <button
              type="button"
              onClick={() => setIsLive(false)}
              className={`h-10 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                !isLive 
                  ? 'bg-navy-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-xs' 
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-400 dark:text-current shrink-0" />
              <span>Custom Time</span>
            </button>
          </div>

          {/* Date Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Select Schedule Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full h-11 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Time Picker & Slider */}
          {!isLive && (
            <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Campus Operating Time
                </label>
                <span className="text-sm sm:text-base font-extrabold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/15 px-3 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 font-mono tabular-nums shrink-0">
                  {format12H(simulatedTime)}
                </span>
              </div>

              {/* Time Input */}
              <input
                type="time"
                value={simulatedTime}
                onChange={(e) => setSimulatedTime(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base sm:text-sm font-medium text-slate-800 dark:text-slate-100"
              />

              {/* Quick Presets */}
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-2">Recommended Academic Presets:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {presets.map((p) => (
                    <button
                      key={p.time}
                      type="button"
                      onClick={() => setPresetTime(p.time)}
                      className={`p-3 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                        simulatedTime === p.time
                          ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-400 dark:border-sky-500/60 ring-2 ring-sky-400/20 text-sky-900 dark:text-sky-200 font-semibold'
                          : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="font-bold font-mono tabular-nums">{p.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{p.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isLive && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-xs flex items-center justify-between gap-3">
              <div>
                <span className="font-bold">Live Campus Sync Enabled</span>
                <p className="text-slate-600 dark:text-emerald-200/80 mt-0.5">Availability will automatically refresh as time progresses.</p>
              </div>
              <span className="font-mono font-bold text-sm bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-500/30 shrink-0 tabular-nums">
                {format12H(effectiveTime)}
              </span>
            </div>
          )}
        </div>

        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={resetToLive}
            className="w-full sm:w-auto h-11 sm:h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 sm:border-transparent text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Live</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto h-11 sm:h-9 px-5 bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-xl text-xs font-bold transition-colors shadow-xs cursor-pointer whitespace-nowrap inline-flex items-center justify-center"
          >
            Apply & View Availability
          </button>
        </div>
      </div>
    </div>
  );
}
