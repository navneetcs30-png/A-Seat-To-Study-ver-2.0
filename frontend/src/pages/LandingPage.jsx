import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  Building,
  BookmarkCheck,
  Library,
  ArrowRight,
  LogIn,
  Sparkles,
  Play,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Logo from '../components/Logo';
import IntroAnimation from '../components/IntroAnimation';
import ThemeSwitcher from '../components/ThemeSwitcher';

export default function LandingPage() {
  const { isAuthenticated, isAdmin, signInWithGoogle } = useAuth();
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleQuickGoogleSignIn = async () => {
    setAuthError('');
    try {
      setGoogleLoading(true);
      await signInWithGoogle('student');
      navigate('/dashboard');
    } catch (err) {
      setAuthError(err.message || 'Google sign-in failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const buildings = [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38];
  const [selectedBuilding, setSelectedBuilding] = useState(25);

  return (
    <div
      className={`min-h-screen flex flex-col justify-between relative overflow-x-hidden transition-colors duration-300 ${
        isDarkMode
          ? 'bg-lpu-campus-dark text-slate-100'
          : 'bg-lpu-campus-light text-slate-900'
      }`}
    >
      {showVideoModal && (
        <IntroAnimation
          forceShow={true}
          onComplete={() => setShowVideoModal(false)}
        />
      )}

      {/* Responsive Single-Row Top Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          isDarkMode
            ? 'bg-slate-950/80 border-slate-800/80 text-white'
            : 'bg-white/85 border-slate-200/90 text-slate-900'
        }`}
      >
        <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="min-w-0">
            <Logo
              variant="horizontal"
              size="md"
              theme={isDarkMode ? 'dark' : 'light'}
              showSubtext={true}
            />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowVideoModal(true)}
              className={`hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-slate-700/80'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <Play className="w-3.5 h-3.5 text-sky-500 fill-sky-500" />
              <span>Campus Promo</span>
            </button>

            {isAuthenticated ? (
              <Link
                to={isAdmin ? '/admin/dashboard' : '/dashboard'}
                className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3.5 sm:px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 shadow-sm"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/admin/login"
                  className={`hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                    isDarkMode
                      ? 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-slate-700/80'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                  <span>Admin Portal</span>
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3.5 sm:px-4 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 shadow-sm"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Student Login</span>
                  <span className="sm:hidden">Sign In</span>
                </Link>
              </>
            )}

            <div
              className={`hidden sm:block h-5 w-px mx-0.5 ${
                isDarkMode ? 'bg-slate-700/80' : 'bg-slate-300'
              }`}
              aria-hidden="true"
            />

            <ThemeSwitcher variant="icon" className="sm:hidden h-10 w-10" />
            <ThemeSwitcher variant="segmented" className="hidden sm:inline-flex" />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-12 flex flex-col justify-center relative z-10">
        {/* Hero Grid: Proposition & Live Room Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-center mb-8 sm:mb-10">
          {/* Left Column (7 cols): Headline & Primary Actions */}
          <div className="lg:col-span-7">
            <div className="mb-3.5">
              <span
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${
                  isDarkMode
                    ? 'bg-sky-500/15 border-sky-400/30 text-sky-300'
                    : 'bg-sky-100/90 border-sky-300 text-sky-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
                <span>Official LPU Smart Campus Space Finder</span>
              </span>
            </div>

            <h1
              className={`text-3xl sm:text-5xl lg:text-[3.4rem] font-black tracking-tight leading-[1.12] [text-wrap:balance] ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              Find Empty Classrooms & Study Spaces in Real-Time.
            </h1>

            <p
              className={`mt-3 text-sm sm:text-lg font-semibold italic tracking-wide ${
                isDarkMode ? 'text-sky-300' : 'text-sky-700'
              }`}
            >
              &ldquo;Find Your Space. Focus on Your Future.&rdquo;
            </p>

            <p
              className={`mt-3 text-sm sm:text-base font-normal leading-relaxed max-w-2xl ${
                isDarkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              Never wander searching for an empty room between lectures. Track live classroom
              availability across{' '}
              <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>
                Buildings 25–38
              </strong>
              , inspect official timetables (9:00 AM – 5:00 PM), and reserve study seats with
              administrator approval.
            </p>

            {/* Aligned Primary & Secondary CTAs */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row lg:items-center gap-3">
              <button
                type="button"
                onClick={handleQuickGoogleSignIn}
                disabled={googleLoading}
                className="w-full lg:w-auto h-12 px-6 rounded-xl bg-white hover:bg-slate-50 text-slate-900 font-bold text-sm transition-all shadow-md border border-slate-300 dark:border-white/20 flex items-center justify-center gap-2.5 active:scale-[0.99] cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {googleLoading ? (
                  <div className="w-4 h-4 border-2 border-slate-300 border-t-sky-600 rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>

              <Link
                to="/login"
                className="w-full lg:w-auto h-12 px-6 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-all shadow-md shadow-sky-500/20 flex items-center justify-center gap-2 active:scale-[0.99] whitespace-nowrap"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Student OTP Login</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>

            {/* Secondary Utility Actions Row */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold">
              <Link
                to="/admin/login"
                className={`inline-flex items-center gap-1.5 min-h-[36px] transition-colors ${
                  isDarkMode
                    ? 'text-slate-300 hover:text-sky-300'
                    : 'text-slate-700 hover:text-sky-700'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0" />
                <span>Administrator Portal</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>

              <button
                type="button"
                onClick={() => setShowVideoModal(true)}
                className={`md:hidden inline-flex items-center gap-1.5 min-h-[36px] transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'text-slate-300 hover:text-sky-300'
                    : 'text-slate-700 hover:text-sky-700'
                }`}
              >
                <Play className="w-3.5 h-3.5 text-sky-500 fill-sky-500 shrink-0" />
                <span>Watch Campus Promo</span>
              </button>
            </div>

            {authError && (
              <div
                className={`mt-4 p-3 rounded-xl border text-xs font-medium max-w-lg ${
                  isDarkMode
                    ? 'bg-rose-500/15 border-rose-400/30 text-rose-200'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {authError}
              </div>
            )}

            {/* Status Legend Strip */}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className={`font-semibold mr-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Status Legend:
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold ${
                  isDarkMode
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Vacant
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold ${
                  isDarkMode
                    ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Occupied
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold ${
                  isDarkMode
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Class Soon
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold ${
                  isDarkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-300'
                    : 'bg-slate-100 border-slate-300 text-slate-700'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                Pending
              </span>
            </div>
          </div>

          {/* Right Column (5 cols): Live Classroom Spotlight Card */}
          <div className="lg:col-span-5">
            <div
              className={`rounded-3xl p-5 sm:p-7 transition-colors duration-300 ${
                isDarkMode ? 'glass-card-dark-elevated' : 'glass-card-light-elevated'
              }`}
            >
              <div
                className={`flex items-center justify-between gap-3 pb-4 border-b ${
                  isDarkMode ? 'border-slate-700/70' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-base shadow-sm shrink-0">
                    205
                  </div>
                  <div className="min-w-0">
                    <h2
                      className={`font-black text-base sm:text-lg tracking-tight truncate ${
                        isDarkMode ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      Room 25-205
                    </h2>
                    <p className={`text-xs truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Block 25 • Floor 2 • 60 Seats
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold tracking-wider flex items-center gap-1.5 border ${
                      isDarkMode
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    VACANT
                  </span>
                  <span
                    className={`text-[10px] mt-1 font-medium ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Available Now
                  </span>
                </div>
              </div>

              {/* Vacant Window Information */}
              <div
                className={`my-4 sm:my-5 p-4 rounded-2xl border flex flex-col gap-2.5 ${
                  isDarkMode
                    ? 'bg-emerald-950/35 border-emerald-500/25'
                    : 'bg-emerald-50/80 border-emerald-200'
                }`}
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}>
                    Current Vacant Period
                  </span>
                  <span
                    className={`font-mono font-bold text-xs sm:text-sm tabular-nums whitespace-nowrap ${
                      isDarkMode ? 'text-emerald-300' : 'text-emerald-800'
                    }`}
                  >
                    10:00 AM – 12:00 PM
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}>
                    Next Occupied Class
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums whitespace-nowrap ${
                      isDarkMode ? 'text-amber-300' : 'text-amber-700'
                    }`}
                  >
                    12:00 PM – 1:00 PM
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}>
                    Remaining Vacancy
                  </span>
                  <span
                    className={`font-bold whitespace-nowrap ${
                      isDarkMode ? 'text-sky-300' : 'text-sky-700'
                    }`}
                  >
                    2 Hours Duration
                  </span>
                </div>
              </div>

              {/* Schedule Timeline Strip (9 AM - 5 PM) */}
              <div className="space-y-1.5">
                <div
                  className={`flex items-center justify-between text-[11px] font-semibold font-mono tabular-nums ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  <span>9:00 AM</span>
                  <span>12:00 PM</span>
                  <span>3:00 PM</span>
                  <span>5:00 PM</span>
                </div>

                <div
                  className={`h-3 w-full rounded-full overflow-hidden flex border ${
                    isDarkMode
                      ? 'bg-slate-900 border-slate-700'
                      : 'bg-slate-200 border-slate-300'
                  }`}
                >
                  <div className="w-[12.5%] bg-rose-500" title="9–10 AM: Occupied" />
                  <div className="w-[25%] bg-emerald-500" title="10 AM – 12 PM: Vacant Now" />
                  <div className="w-[12.5%] bg-rose-500" title="12–1 PM: Occupied" />
                  <div className="w-[25%] bg-emerald-400" title="1–3 PM: Vacant" />
                  <div className="w-[25%] bg-rose-500" title="3–5 PM: Occupied" />
                </div>
              </div>

              <div className="mt-5">
                <Link
                  to={isAuthenticated ? '/halls?building_number=25&floor_number=2' : '/login'}
                  className="w-full h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm whitespace-nowrap"
                >
                  <BookmarkCheck className="w-4 h-4 shrink-0" />
                  <span>Reserve a Seat in Room 205</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Buildings 25-38 Quick Selector Strip */}
        <div
          className={`p-4 sm:p-5 rounded-2xl mb-6 sm:mb-8 transition-colors ${
            isDarkMode ? 'glass-card-dark-elevated' : 'glass-card-light-elevated'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Building className="w-4 h-4 text-sky-500 shrink-0" />
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-800'
                }`}
              >
                Academic Blocks (Buildings 25–38)
              </span>
            </div>
            <Link
              to={
                isAuthenticated
                  ? `/halls?building_number=${selectedBuilding}`
                  : '/login'
              }
              className={`text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                isDarkMode
                  ? 'text-sky-300 hover:text-sky-200'
                  : 'text-sky-700 hover:text-sky-900'
              }`}
            >
              <span>Inspect Block {selectedBuilding} (54 Rooms)</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {buildings.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setSelectedBuilding(b)}
                className={`h-10 sm:h-9 px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 whitespace-nowrap cursor-pointer ${
                  selectedBuilding === b
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : isDarkMode
                    ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                Block {b}
              </button>
            ))}
          </div>
        </div>

        {/* Core Platform Capabilities */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <div
            className={`rounded-2xl p-5 transition-colors ${
              isDarkMode ? 'glass-card-dark-elevated' : 'glass-card-light-elevated'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3.5 ${
                isDarkMode
                  ? 'bg-sky-500/15 border-sky-400/30 text-sky-300'
                  : 'bg-sky-50 border-sky-200 text-sky-700'
              }`}
            >
              <Building className="w-5 h-5" />
            </div>
            <h3 className={`font-bold text-base ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Buildings 25–38
            </h3>
            <p className={`text-xs mt-1.5 leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              14 academic blocks, 84 floors, and 756 classrooms (60 seats each) indexed across campus.
            </p>
          </div>

          <div
            className={`rounded-2xl p-5 transition-colors ${
              isDarkMode ? 'glass-card-dark-elevated' : 'glass-card-light-elevated'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3.5 ${
                isDarkMode
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              <Clock className="w-5 h-5" />
            </div>
            <h3 className={`font-bold text-base ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              9 AM – 5 PM Tracking
            </h3>
            <p className={`text-xs mt-1.5 leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              Live availability computed from official timetables with strict unupdated-schedule guards.
            </p>
          </div>

          <div
            className={`rounded-2xl p-5 transition-colors ${
              isDarkMode ? 'glass-card-dark-elevated' : 'glass-card-light-elevated'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3.5 ${
                isDarkMode
                  ? 'bg-indigo-500/15 border-indigo-400/30 text-indigo-300'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-700'
              }`}
            >
              <BookmarkCheck className="w-5 h-5" />
            </div>
            <h3 className={`font-bold text-base ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Seat Reservations
            </h3>
            <p className={`text-xs mt-1.5 leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              Request and book vacant study desks under your student registration with admin review.
            </p>
          </div>

          <div
            className={`rounded-2xl p-5 transition-colors ${
              isDarkMode ? 'glass-card-dark-elevated' : 'glass-card-light-elevated'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3.5 ${
                isDarkMode
                  ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}
            >
              <Library className="w-5 h-5" />
            </div>
            <h3 className={`font-bold text-base ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              LPU Central Library
            </h3>
            <p className={`text-xs mt-1.5 leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              Dedicated reading zones across Block 34–35 ready for automated turnstile seat sensing.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer
        className={`p-4 sm:p-5 text-center text-xs font-medium relative z-10 border-t backdrop-blur-md transition-colors ${
          isDarkMode
            ? 'bg-slate-950/75 border-slate-800/80 text-slate-300'
            : 'bg-white/80 border-slate-200 text-slate-700'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Lovely Professional University • A Seat To Study Smart Space Platform</span>
          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
            Academic Operating Hours: 9:00 AM – 5:00 PM • Buildings 25–38
          </span>
        </div>
      </footer>
    </div>
  );
}