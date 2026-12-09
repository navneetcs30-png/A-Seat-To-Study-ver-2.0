import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Phone,
  Hash,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  ShieldCheck,
  RotateCcw,
  GraduationCap,
  UserPlus,
  LogIn,
  User,
  Play,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Logo from '../components/Logo';
import IntroAnimation from '../components/IntroAnimation';
import ThemeSwitcher from '../components/ThemeSwitcher';
import GoogleSignInButton from '../components/GoogleSignInButton';

export default function Login({ defaultMode = 'login' }) {
  const navigate = useNavigate();
  const { handleLoginSuccess, signInWithGoogle } = useAuth();
  const { isDarkMode } = useTheme();

  const [showVideoModal, setShowVideoModal] = useState(false);
  const [authMode, setAuthMode] = useState(defaultMode);

  const [step, setStep] = useState(1);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [studentName, setStudentName] = useState('');
  const [department, setDepartment] = useState('School of Computer Science & Engineering');
  const [otpCode, setOtpCode] = useState('');

  const [isNewStudent, setIsNewStudent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMessage('');
    try {
      setGoogleLoading(true);
      await signInWithGoogle('student');
      confetti({
        particleCount: 90,
        spread: 65,
        origin: { y: 0.6 },
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!registrationNumber.trim() || !phoneNumber.trim()) {
      setError('Please provide your university registration number and mobile number.');
      return;
    }

    if (authMode === 'register' && !studentName.trim()) {
      setError('Please enter your full name for student account registration.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/student/request-otp', {
        registration_number: registrationNumber.trim(),
        phone_number: phoneNumber.trim(),
        name: studentName.trim() || undefined,
      });

      setIsNewStudent(res.isNewStudent || authMode === 'register');
      if (res.existingStudentName && !studentName) {
        setStudentName(res.existingStudentName);
      }
      setDevOtp(res.devOtp || '');
      setInfoMessage(res.message);
      setStep(2);
    } catch (err) {
      setError(err.message || 'Failed to send OTP. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');

    if (!otpCode.trim()) {
      setError('Please enter the 6-digit OTP sent to your mobile phone.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/student/verify-otp', {
        registration_number: registrationNumber.trim(),
        phone_number: phoneNumber.trim(),
        otp_code: otpCode.trim(),
        name: studentName.trim() || undefined,
        department,
      });

      confetti({
        particleCount: 90,
        spread: 65,
        origin: { y: 0.6 },
      });

      handleLoginSuccess(res);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid OTP code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full h-11 pl-10 pr-4 rounded-xl text-base sm:text-sm font-semibold border transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 ' +
    (isDarkMode
      ? 'bg-slate-900/90 border-slate-700 text-white placeholder-slate-500'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400');

  const labelClass =
    'block text-xs font-bold uppercase tracking-wider mb-1.5 ' +
    (isDarkMode ? 'text-slate-300' : 'text-slate-700');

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
              title="Play LPU Campus Promo Video"
            >
              <Play className="w-3.5 h-3.5 fill-sky-500 text-sky-500" />
              <span>Campus Promo</span>
            </button>

            <Link
              to="/admin/login"
              className={`inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 sm:px-3.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                isDarkMode
                  ? 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-slate-700/80'
                  : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span className="hidden sm:inline">Admin Portal</span>
              <span className="sm:hidden">Admin</span>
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

      {/* Main Centered Auth Card */}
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
            <div className="text-center mb-5">
              <div
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold mb-3 ${
                  isDarkMode
                    ? 'bg-sky-500/15 border-sky-400/30 text-sky-300'
                    : 'bg-sky-50 border-sky-200 text-sky-800'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Lovely Professional University</span>
              </div>
              <h1
                className={`text-2xl sm:text-3xl font-black tracking-tight ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                {step === 2
                  ? 'Verify Security OTP'
                  : authMode === 'register'
                  ? 'Student Registration'
                  : 'Student Portal Login'}
              </h1>
              <p
                className={`text-xs mt-1.5 max-w-sm mx-auto leading-relaxed ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {step === 2
                  ? `Enter the 6-digit code sent to +91 ******${phoneNumber.slice(-4)}`
                  : 'Smart Study Space & Classroom Availability across Buildings 25–38'}
              </p>
            </div>

            {step === 1 && (
              <div
                className={`p-1 rounded-2xl grid grid-cols-2 gap-1 border mb-5 ${
                  isDarkMode
                    ? 'bg-slate-950/70 border-slate-800'
                    : 'bg-slate-100 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError('');
                  }}
                  className={`h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    authMode === 'login'
                      ? 'bg-sky-500 text-slate-950 shadow-sm'
                      : isDarkMode
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Student Login</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setError('');
                  }}
                  className={`h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    authMode === 'register'
                      ? 'bg-sky-500 text-slate-950 shadow-sm'
                      : isDarkMode
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>New Registration</span>
                </button>
              </div>
            )}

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

            {infoMessage && (
              <div
                className={`mb-4 p-3 rounded-xl border text-xs font-medium ${
                  isDarkMode
                    ? 'bg-sky-500/15 border-sky-400/30 text-sky-200'
                    : 'bg-sky-50 border-sky-200 text-sky-800'
                }`}
              >
                {infoMessage}
              </div>
            )}

            {step === 2 && devOtp && (
              <div
                className={`mb-4 p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                  isDarkMode
                    ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}
              >
                <div>
                  <span className="font-bold">Verification Code: </span>
                  <span className="font-mono font-black text-sm tracking-widest tabular-nums">
                    {devOtp}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOtpCode(devOtp)}
                  className="h-8 px-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg text-xs transition-colors cursor-pointer shrink-0"
                >
                  Auto-Fill
                </button>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <GoogleSignInButton
                  onClick={handleGoogleSignIn}
                  loading={googleLoading}
                  label={
                    authMode === 'register'
                      ? 'Sign up with Google'
                      : 'Continue with Google'
                  }
                />

                <div className="relative flex items-center py-1">
                  <div
                    className={`flex-grow border-t ${
                      isDarkMode ? 'border-slate-700/80' : 'border-slate-200'
                    }`}
                  />
                  <span
                    className={`shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-center ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    or use LPU Registration & OTP
                  </span>
                  <div
                    className={`flex-grow border-t ${
                      isDarkMode ? 'border-slate-700/80' : 'border-slate-200'
                    }`}
                  />
                </div>

                <form onSubmit={handleRequestOTP} className="space-y-4">
                  {authMode === 'register' && (
                    <div>
                      <label className={labelClass}>Full Name</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <User className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="Enter your full name"
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className={labelClass}>Registration Number</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Hash className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="Enter LPU registration number"
                        value={registrationNumber}
                        onChange={(e) => setRegistrationNumber(e.target.value)}
                        className={`${inputClass} tracking-wider font-mono`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Registered Mobile Number</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Phone className="w-4 h-4" />
                      </div>
                      <input
                        type="tel"
                        required
                        maxLength="10"
                        placeholder="10-digit mobile number"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className={`${inputClass} tracking-wider font-mono`}
                      />
                    </div>
                  </div>

                  {authMode === 'register' && (
                    <div>
                      <label className={labelClass}>Academic Department / School</label>
                      <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className={`w-full h-11 px-3.5 rounded-xl text-sm font-semibold border transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                          isDarkMode
                            ? 'bg-slate-900/90 border-slate-700 text-white'
                            : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      >
                        <option value="School of Computer Science & Engineering">
                          School of Computer Science & Engineering (Block 25)
                        </option>
                        <option value="School of Electronics & Communication">
                          School of Electronics & Communication (Block 26)
                        </option>
                        <option value="School of Mechanical & Civil Engineering">
                          School of Mechanical & Civil (Block 27)
                        </option>
                        <option value="Mittal School of Business">
                          Mittal School of Business (Blocks 30-31)
                        </option>
                        <option value="School of Law & Legal Studies">
                          School of Law (Block 33)
                        </option>
                        <option value="School of Pharmaceutical Sciences">
                          School of Pharmaceutical Sciences (Block 29)
                        </option>
                      </select>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors shadow-md shadow-sky-500/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>
                          {authMode === 'register'
                            ? 'Register & Send OTP'
                            : 'Send Security OTP'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {step === 2 && (
              <form onSubmit={handleVerifyOTP} className="space-y-4">
                {isNewStudent && !studentName && (
                  <div>
                    <label className={labelClass}>Your Full Name</label>
                    <input
                      type="text"
                      required
                      placeholder="Enter your full name"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className={`w-full h-11 px-4 rounded-xl text-base sm:text-sm font-semibold border focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                        isDarkMode
                          ? 'bg-slate-900/90 border-slate-700 text-white placeholder-slate-500'
                          : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                      }`}
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      className={`text-xs font-bold uppercase tracking-wider ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      6-Digit Security Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className={`text-xs flex items-center gap-1 font-semibold cursor-pointer ${
                        isDarkMode
                          ? 'text-sky-300 hover:text-white'
                          : 'text-sky-700 hover:text-sky-900'
                      }`}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Change Mobile</span>
                    </button>
                  </div>

                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength="6"
                      autoFocus
                      placeholder="• • • • • •"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className={`${inputClass} h-12 text-lg font-mono font-black text-center tracking-widest`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Verify & Open Dashboard</span>
                      <CheckCircle2 className="w-4 h-4" />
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
              Only verified Lovely Professional University students with active registration
              credentials may access real-time classroom feeds.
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
        Lovely Professional University • A Seat To Study • Operating Hours 9:00 AM – 5:00 PM
      </footer>
    </div>
  );
}
