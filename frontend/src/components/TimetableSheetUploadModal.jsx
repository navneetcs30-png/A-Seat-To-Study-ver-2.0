import React, { useState, useRef } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Download,
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  FileCheck2,
  Building2,
  Calendar,
} from 'lucide-react';
import { api } from '../api/client';

function formatFileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function TimetableSheetUploadModal({ isOpen, onClose, defaultDate, onImported }) {
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [anchorDate, setAnchorDate] = useState(defaultDate || new Date().toISOString().split('T')[0]);
  const [mode, setMode] = useState('replace');
  const [autoFillVacant, setAutoFillVacant] = useState(true);
  const [autoCreateRooms, setAutoCreateRooms] = useState(false);

  const [validating, setValidating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [error, setError] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [activeTab, setActiveTab] = useState('preview');

  if (!isOpen) return null;

  const buildFormData = (file, options = {}) => {
    const fd = new FormData();
    fd.append('sheet', file);
    fd.append('default_date', options.anchorDate ?? anchorDate);
    fd.append('mode', options.mode ?? mode);
    fd.append('auto_fill_vacant', String(options.autoFillVacant ?? autoFillVacant));
    fd.append('auto_create_rooms', String(options.autoCreateRooms ?? autoCreateRooms));
    fd.append('dry_run', String(options.dryRun ?? true));
    return fd;
  };

  const runPreview = async (file, overrides = {}) => {
    if (!file) return;
    setError('');
    setValidating(true);
    try {
      const fd = buildFormData(file, { ...overrides, dryRun: true });
      const res = await api.postFormData('/schedules/import-sheet', fd);
      setPreviewData(res);
      if (res.summary?.totalSlotsReady === 0 && res.summary?.errorCount > 0) {
        setActiveTab('errors');
      } else {
        setActiveTab('preview');
      }
    } catch (err) {
      setPreviewData(null);
      setError(err.message || 'Could not parse spreadsheet. Please check the file format.');
    } finally {
      setValidating(false);
    }
  };

  const handleFileSelected = (file) => {
    if (!file) return;
    const ext = file.name.toLowerCase().split('.').pop();
    if (!['xlsx', 'csv', 'tsv', 'txt'].includes(ext)) {
      setError('Unsupported file format. Please upload an Excel (.xlsx) or CSV (.csv) sheet.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File is larger than 5 MB. Please upload a smaller timetable sheet.');
      return;
    }
    setSelectedFile(file);
    runPreview(file);
  };

  const handleOptionChange = (overrides) => {
    if (overrides.anchorDate !== undefined) setAnchorDate(overrides.anchorDate);
    if (overrides.mode !== undefined) setMode(overrides.mode);
    if (overrides.autoFillVacant !== undefined) setAutoFillVacant(overrides.autoFillVacant);
    if (overrides.autoCreateRooms !== undefined) setAutoCreateRooms(overrides.autoCreateRooms);
    if (selectedFile) {
      runPreview(selectedFile, overrides);
    }
  };

  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true);
    setError('');
    try {
      const token = localStorage.getItem('seat_to_study_token');
      const res = await fetch(`/api/schedules/template?date=${encodeURIComponent(anchorDate)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error('Failed to download sample template.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lpu-timetable-template-${anchorDate}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Failed to download template.');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedFile) return;
    setError('');
    setPublishing(true);
    try {
      const fd = buildFormData(selectedFile, { dryRun: false });
      const res = await api.postFormData('/schedules/import-sheet', fd);
      onImported(res);
    } catch (err) {
      setError(err.message || 'Failed to publish timetable sheet.');
    } finally {
      setPublishing(false);
    }
  };

  const resetFile = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const summary = previewData?.summary;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full max-h-[92dvh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 truncate">
                Upload University Timetable Sheet
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Import Excel (.xlsx) or CSV sheets to update classroom schedules across blocks instantly.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Close timetable upload modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Upload Zone + Template Download */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) handleFileSelected(dropped);
                }}
                className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                  dragActive
                    ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-500/10'
                    : selectedFile
                    ? 'border-emerald-400 dark:border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-500/10'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:border-sky-400'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.csv,.tsv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelected(file);
                  }}
                />

                {selectedFile ? (
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                      <FileCheck2 className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 break-all">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-9 px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                      >
                        Choose Another Sheet
                      </button>
                      <button
                        type="button"
                        onClick={resetFile}
                        className="h-9 px-3 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-sky-100 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400 flex items-center justify-center mx-auto">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        Drop your university timetable sheet here
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Supports <strong>.xlsx</strong> (multi-sheet Excel) and <strong>.csv</strong> up to 5 MB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-10 sm:h-9 px-4 rounded-xl bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Browse Spreadsheet</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Template & Supported Columns Guide */}
            <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Accepted Columns
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Headers are matched automatically. Include <strong>Room</strong> (e.g. <code className="font-mono text-[11px]">25-205</code> or separate <strong>Building</strong> + <strong>Room</strong>) and <strong>Time Slot</strong> (or <strong>Start Time</strong> &amp; <strong>End Time</strong>).
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Optional: Date / Day (Mon–Sat), Status (Occupied / Vacant), Course Code, Title, Faculty.
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                disabled={downloadingTemplate}
                className="w-full h-10 sm:h-9 px-3.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>{downloadingTemplate ? 'Preparing Template...' : 'Download Sample Template (.csv)'}</span>
              </button>
            </div>
          </div>

          {/* Configuration Controls */}
          <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Default / Week Anchor Date</span>
                </label>
                <input
                  type="date"
                  value={anchorDate}
                  onChange={(e) => handleOptionChange({ anchorDate: e.target.value })}
                  className="w-full h-10 sm:h-9 px-3 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-base sm:text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Used if rows omit a Date column, or to map Monday–Saturday sheets to this week.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Update Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleOptionChange({ mode: 'replace' })}
                    className={`h-10 sm:h-9 px-3 rounded-xl border text-xs font-bold transition-colors ${
                      mode === 'replace'
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-500 text-sky-800 dark:text-sky-300'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Replace Room Day
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOptionChange({ mode: 'merge' })}
                    className={`h-10 sm:h-9 px-3 rounded-xl border text-xs font-bold transition-colors ${
                      mode === 'merge'
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-500 text-sky-800 dark:text-sky-300'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Merge New Slots
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {mode === 'replace'
                    ? 'Overwrites existing slots only for the classrooms & dates included in your sheet.'
                    : 'Keeps existing slots and inserts only non-overlapping entries from your sheet.'}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoFillVacant}
                  disabled={mode !== 'replace'}
                  onChange={(e) => handleOptionChange({ autoFillVacant: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 disabled:opacity-50"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300">
                  <strong className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                    Auto-fill free periods as Vacant (9 AM – 5 PM)
                  </strong>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Ideal when your university sheet only lists occupied classes.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoCreateRooms}
                  onChange={(e) => handleOptionChange({ autoCreateRooms: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300">
                  <strong className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                    Auto-create missing classrooms
                  </strong>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Automatically registers new rooms inside existing campus blocks.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* Preview Loading State */}
          {validating && (
            <div className="p-8 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <RefreshCw className="w-6 h-6 text-sky-600 dark:text-sky-400 animate-spin mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Validating spreadsheet rows and checking time overlaps...
              </p>
            </div>
          )}

          {/* Dry-Run Preview Results */}
          {!validating && summary && (
            <div className="space-y-4">
              {/* Summary Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Slots Ready
                  </p>
                  <p className="text-xl font-black text-emerald-900 dark:text-emerald-100 tabular-nums mt-0.5">
                    {summary.totalSlotsReady}
                  </p>
                  <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                    {summary.validSheetSlots} sheet + {summary.autoFilledVacantSlots} vacant gaps
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/30">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    Classrooms
                  </p>
                  <p className="text-xl font-black text-sky-900 dark:text-sky-100 tabular-nums mt-0.5">
                    {summary.roomsAffected}
                  </p>
                  <p className="text-[11px] text-sky-700/80 dark:text-sky-300/80">
                    {summary.newRoomsToCreate?.length > 0
                      ? `${summary.newRoomsToCreate.length} new room(s)`
                      : 'All matched in DB'}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Dates Covered
                  </p>
                  <p className="text-xl font-black text-indigo-900 dark:text-indigo-100 tabular-nums mt-0.5">
                    {summary.datesAffected?.length || 0}
                  </p>
                  <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 truncate">
                    {summary.datesAffected?.[0] || '—'}
                    {summary.datesAffected?.length > 1 ? ` +${summary.datesAffected.length - 1}` : ''}
                  </p>
                </div>

                <div
                  className={`p-3.5 rounded-xl border ${
                    summary.errorCount > 0
                      ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <p
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      summary.errorCount > 0
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Skipped / Issues
                  </p>
                  <p
                    className={`text-xl font-black tabular-nums mt-0.5 ${
                      summary.errorCount > 0
                        ? 'text-amber-900 dark:text-amber-100'
                        : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {summary.errorCount}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    out of {summary.totalRowsParsed} row(s)
                  </p>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors ${
                    activeTab === 'preview'
                      ? 'border-sky-600 text-sky-700 dark:text-sky-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Slots Preview ({summary.totalSlotsReady})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('errors')}
                  className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors ${
                    activeTab === 'errors'
                      ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Validation Issues ({summary.errorCount})
                </button>
              </div>

              {/* Preview Table */}
              {activeTab === 'preview' ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="overflow-x-auto max-h-64">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider">
                        <tr>
                          <th className="py-2.5 px-3">Room</th>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Time</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Course / Title</th>
                          <th className="py-2.5 px-3">Faculty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {previewData.preview.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
                              No valid slots ready yet. Check the Validation Issues tab.
                            </td>
                          </tr>
                        ) : (
                          previewData.preview.map((item, idx) => {
                            const isVacant = item.status === 'Vacant';
                            return (
                              <tr
                                key={`${item.display_name}-${item.schedule_date}-${item.start_time}-${idx}`}
                                className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                              >
                                <td className="py-2 px-3 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                  {item.display_name}
                                  {item.willCreateRoom && (
                                    <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                                      NEW
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {item.schedule_date}
                                </td>
                                <td className="py-2 px-3 font-mono font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                  {item.formatted_start} – {item.formatted_end}
                                </td>
                                <td className="py-2 px-3 whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                                      isVacant
                                        ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                        : 'bg-rose-100 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                                    }`}
                                  >
                                    {item.auto_filled ? 'AUTO VACANT' : item.status.toUpperCase()}
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-slate-800 dark:text-slate-200">
                                  {item.course_code ? (
                                    <span className="font-mono font-bold text-sky-700 dark:text-sky-400 mr-1.5">
                                      {item.course_code}
                                    </span>
                                  ) : null}
                                  <span>{item.title}</span>
                                </td>
                                <td className="py-2 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {item.faculty_name || '—'}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                  {previewData.previewTruncated && (
                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                      Showing first {previewData.preview.length} of {summary.totalSlotsReady} slots. All valid slots will be published.
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="overflow-x-auto max-h-64">
                    {previewData.errors.length === 0 ? (
                      <div className="p-8 text-center text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex flex-col items-center gap-1.5">
                        <CheckCircle2 className="w-6 h-6" />
                        <span>Zero validation errors! Every row in your sheet is ready to publish.</span>
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="sticky top-0 bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 font-bold uppercase tracking-wider">
                          <tr>
                            <th className="py-2.5 px-3">Row</th>
                            <th className="py-2.5 px-3">Room</th>
                            <th className="py-2.5 px-3">Issue</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {previewData.errors.map((errItem, idx) => (
                            <tr key={`${errItem.sheet}-${errItem.rowNumber}-${idx}`}>
                              <td className="py-2 px-3 font-mono font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                #{errItem.rowNumber}
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                {errItem.room || '—'}
                              </td>
                              <td className="py-2 px-3 text-rose-700 dark:text-rose-300">
                                {errItem.message}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Updates are applied atomically and reflected immediately on the Student Dashboard.
          </p>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 sm:h-9 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={publishing || validating || !summary || summary.totalSlotsReady === 0}
              onClick={handlePublish}
              className="h-10 sm:h-9 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold shadow-xs inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {publishing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {summary?.totalSlotsReady
                      ? `Publish ${summary.totalSlotsReady} Slots`
                      : 'Publish Timetable'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
