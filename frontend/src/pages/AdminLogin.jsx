import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Mail,
  User,
  UserPlus,
  ArrowRight,
  Eye,
  EyeOff,
  ArrowLeft,
  Play,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Logo from '../components/Logo';
import IntroAnimation from '../components/IntroAnimation';
import ThemeSwitcher from '../components/ThemeSwitcher';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { handleLoginSuccess } = useAuth();
  const { isDarkMode } = useTheme();

  const [showVideoModal, setShowVideoModal] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Sign-in state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // First-run setup state
  const [setupUsername, setSetupUsername] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [showSetupPassword, setShowSetupPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const checkStatus = async () => {
      try {
        const res = await api.get('/auth/admin/status');
        if (active) {
          setNeedsSetup(!res.hasAdmin && !res.envConfigured);
        }
      } catch {
        if (active) {
          setNeedsSetup(false);
        }
      } finally {
        if (active) {
          setStatusLoading(false);
        }
      }
    };
    checkStatus();
    return () => {
      active = false;
    };
  }, []);

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setLoading(true);
      const res = await api.post('/auth/admin/login', {
        identifier: identifier.trim(),
        password,
      });

      handleLoginSuccess(res);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid administrator credentials. Access restricted.');
    } finally {
      setLoading(false);
    }
  };

  const handleInitialSetupSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (setupUsername.trim().length < 2) {
      setError('Please enter an administrator username (at least 2 characters).');
      return;
    }

    if (setupPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (setupPassword !== setupConfirmPassword) {
      setError('Passwords do not match. Please re-enter the same password.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/admin/setup', {
        username: setupUsername.trim(),
        email: setupEmail.trim() || undefined,
        password: setupPassword,
      });

      handleLoginSuccess(res);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message || 'Could not complete administrator setup.');
      if (err.status === 403) {
        setNeedsSetup(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full h-11 pl-10 rounded-xl text-base sm:text-sm font-semibold border transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 ' +
    (isDarkMode
      ? 'bg-slate-900/90 border-slate-700 text-white placeholder-slate-500'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400');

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

      {/* Clean Single-Row Responsive Header */}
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
              <Play className="w-3.5 h-3.5 fill-sky-500 text-sky-500" />
              <span>Campus Promo</span>
            </button>

            <Link
              to="/login"
              className={`inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 sm:px-3.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                isDarkMode
                  ? 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-slate-700/80'
                  : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-200'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span className="hidden sm:inline">Student Portal</span>
              <span className="sm:hidden">Student</span>
            </Link>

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

      {/* Main Card */}
      <main className="flex-1 flex items-center justify-center px-3.5 py-6 sm:p-6 relative z-10">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center justify-center mb-4 sm:mb-5 text-center">
            <Logo
              variant="vertical"
              size="md"
              showTagline={true}
              theme={isDarkMode ? 'dark' : 'light'}
              clickable={true}
            />
          </div>

          <div
            className={`rounded-3xl p-5 sm:p-8 transition-colors duration-300 ${
              isDarkMode ? 'glass-card-dark-elevated' : 'glass-card-light-elevated'
            }`}
          >
            <div className="text-center mb-6">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 mx-auto mb-3 flex items-center justify-center text-white shadow-md">
                {needsSetup ? (
                  <UserPlus className="w-6 h-6" />
                ) : (
                  <ShieldCheck className="w-6 h-6" />
                )}
              </div>
              <h1
                className={`text-2xl sm:text-3xl font-black tracking-tight ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                {needsSetup ? 'Administrator Setup' : 'Academic Administration'}
              </h1>
              <p
                className={`text-xs mt-1.5 leading-relaxed ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {needsSetup
                  ? 'Create your primary administrator credentials once. Passwords are stored securely hashed on the server.'
                  : 'Lovely Professional University • Space Allocation & Timetable Control'}
              </p>
            </div>

            {error && (
              <div
                className={`mb-4 p-3 rounded-xl border text-xs font-medium ${
                  isDarkMode
                    ? 'bg-rose-500/15 border-rose-400/30 text-rose-200'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {error}
              </div>
            )}

            {statusLoading ? (
              <div className="py-10 flex flex-col items-center justify-center gap-3">
                <div className="w-6 h-6 border-2 border-sky-500/30 border-t-sky-500 rounded-full animate-spin" />
                <p
                  className={`text-xs font-medium ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  Checking administrator configuration...
                </p>
              </div>
            ) : needsSetup ? (
              <form onSubmit={handleInitialSetupSubmit} className="space-y-4">
                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    Administrator Username
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      autoComplete="username"
                      placeholder="Enter administrator username"
                      value={setupUsername}
                      onChange={(e) => setSetupUsername(e.target.value)}
                      className={`${inputClass} pr-4`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    Email <span className="font-normal normal-case opacity-70">(optional)</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="admin@lpu.co.in"
                      value={setupEmail}
                      onChange={(e) => setSetupEmail(e.target.value)}
                      className={`${inputClass} pr-4`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showSetupPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      maxLength={128}
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSetupPassword(!showSetupPassword)}
                      aria-label={showSetupPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                    >
                      {showSetupPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showSetupPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      maxLength={128}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      value={setupConfirmPassword}
                      onChange={(e) => setSetupConfirmPassword(e.target.value)}
                      className={`${inputClass} pr-4`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors shadow-md shadow-sky-500/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Create Administrator Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    Username or Email
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      placeholder="Enter administrator username or email"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className={`${inputClass} pr-4`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors shadow-md shadow-sky-500/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Authenticate as Administrator</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            <div
              className={`mt-6 pt-4 border-t text-center text-[11px] ${
                isDarkMode
                  ? 'border-slate-800 text-slate-400'
                  : 'border-slate-200 text-slate-500'
              }`}
            >
              {needsSetup
                ? 'One-time setup locks automatically once the administrator account is created.'
                : 'Role-Based Access Protected • Only authorized university administrators may log in.'}
            </div>
          </div>
        </div>
      </main>

      <footer
        className={`p-4 text-center text-xs font-medium relative z-10 border-t backdrop-blur-md transition-colors ${
          isDarkMode
            ? 'bg-slate-950/75 border-slate-800/80 text-slate-400'
            : 'bg-white/80 border-slate-200 text-slate-600'
        }`}
      >
        Lovely Professional University • Academic Administration Portal
      </footer>
    </div>
  );
}
