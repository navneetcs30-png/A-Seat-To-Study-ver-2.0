import React, { useState, useEffect } from 'react';
import { 
  Library, 
  Clock, 
  MapPin, 
  Users, 
  BookOpen, 
  CheckCircle2, 
  AlertCircle, 
  Wifi, 
  Volume2, 
  ShieldCheck
} from 'lucide-react';
import { api } from '../api/client';

export default function LibraryPage() {
  const [libraryData, setLibraryData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLibrary() {
      try {
        setLoading(true);
        const res = await api.get('/library/overview');
        setLibraryData(res);
      } catch (err) {
        console.error('Failed to load library data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchLibrary();
  }, []);

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      
      {/* Hero Banner with Study Space Visual */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-library-hero text-white p-5 sm:p-8 border border-indigo-900/60 shadow-xl">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[11px] sm:text-xs font-bold mb-3 border border-indigo-400/20">
            <Library className="w-3.5 h-3.5 shrink-0" />
            <span>LPU • Central Knowledge Repository</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Central University Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
            Spanning the Block 34–35 Academic Complex, the Central Library houses over 150,000 print volumes, 50,000+ e-journals, digital study carrels, and collaborative learning lounges.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 font-medium">
              <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>8:00 AM – 11:00 PM Daily</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 font-medium">
              <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>Block 34-35 Complex</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 font-medium">
              <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>~500 Seats</span>
            </div>
          </div>
        </div>

        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Integration Notice Alert */}
      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200 flex items-start gap-3 shadow-2xs">
        <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs">
          <span className="font-bold text-amber-800 dark:text-amber-200 text-sm block">
            Future-Ready Module Integration Notice
          </span>
          <p className="text-amber-800 dark:text-amber-200/90 mt-1 leading-relaxed">
            {libraryData?.announcement || 'Real-time turnstile seat occupancy sensors are currently undergoing calibration for the Central Library. Real-time availability tracking will be enabled in the upcoming update.'}
          </p>
        </div>
      </div>

      {/* Library Sections Grid */}
      <div>
        <div className="mb-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Library Sections & Study Zones</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Database and backend structure prepared for automated seat sensor integration
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="w-6 h-6 border-2 border-indigo-600 dark:border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-slate-400">Loading library sections...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {(libraryData?.sections || []).map((section) => (
              <div 
                key={section.section_id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 rounded-md border border-indigo-100 dark:border-indigo-500/30">
                        {section.floor_level}
                      </span>
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base mt-1.5">
                        {section.name}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-black text-slate-900 dark:text-white tabular-nums">{section.total_seats}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold">Planned Seats</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
                    {section.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Wifi className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>Campus Wi-Fi</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Quiet Zone</span>
                    </span>
                  </div>

                  <span className="font-bold text-indigo-600 dark:text-indigo-300 text-[11px] bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 rounded-full border border-indigo-100 dark:border-indigo-500/30">
                    Operational
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rules & Guidelines */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-2xs">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-3 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Library Code of Conduct & Circulation Policies</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
          {(libraryData?.rules || []).map((rule, idx) => (
            <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>{rule}</span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
