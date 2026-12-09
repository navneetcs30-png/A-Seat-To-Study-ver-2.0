import React, { useState, useEffect } from 'react';
import {
  Star,
  GraduationCap,
  Mail,
  CheckCircle2,
  Save,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

export default function ProfilePage() {
  const { user, favorites, updateUserProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [registrationNumber, setRegistrationNumber] = useState(user?.registration_number || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '');
  const [department, setDepartment] = useState(
    user?.department || 'School of Computer Science & Engineering'
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setRegistrationNumber(user.registration_number || '');
      setPhoneNumber(user.phone_number || '');
      setDepartment(user.department || 'School of Computer Science & Engineering');
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveMessage('');
    try {
      setSaving(true);
      await updateUserProfile({
        name: name.trim(),
        registration_number: registrationNumber.trim(),
        phone_number: phoneNumber.trim(),
        department: department.trim(),
      });
      setSaveMessage('Profile saved and synced with Firebase.');
    } catch (err) {
      setSaveError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
          <GraduationCap className="w-6 h-6 sm:w-7 sm:h-7 text-sky-600 dark:text-sky-400 shrink-0" />
          <span>Student University Profile</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Registered Lovely Professional University Account
        </p>
      </div>

      {/* Profile Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-8 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 pb-6 border-b border-slate-100 dark:border-slate-800">
          {user?.photo_url ? (
            <img
              src={user.photo_url}
              alt={user.name || 'User Avatar'}
              referrerPolicy="no-referrer"
              className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-md shrink-0"
            />
          ) : (
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-gradient-to-tr from-navy-900 via-sky-800 to-sky-600 text-white flex items-center justify-center font-black text-2xl shadow-md shrink-0">
              {user?.name ? user.name[0].toUpperCase() : 'S'}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 truncate">{user?.name}</h2>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                Active {user?.role === 'admin' ? 'Admin' : 'Student'}
              </span>
              {user?.auth_provider === 'google' && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30">
                  <ShieldCheck className="w-3 h-3" />
                  Google Verified
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user?.department || 'School of Computer Science & Engineering'}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono">
              {user?.registration_number && (
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700">
                  Reg: {user.registration_number}
                </span>
              )}
              {user?.email && (
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1 font-sans max-w-full truncate">
                  <Mail className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="truncate">{user.email}</span>
                </span>
              )}
              {user?.phone_number && (
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700">
                  Mobile: +91 {user.phone_number}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Editable Academic Details Form */}
        <form onSubmit={handleSaveProfile} className="pt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Academic Profile Details</h3>
            {saveMessage && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {saveMessage}
              </span>
            )}
          </div>

          {saveError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-medium">
              {saveError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base sm:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                LPU Registration Number
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base sm:text-sm font-mono font-bold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Mobile Number (Optional)
              </label>
              <input
                type="tel"
                maxLength={20}
                placeholder="10-digit mobile number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base sm:text-sm font-mono font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Academic Department / School
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base sm:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value="School of Computer Science & Engineering">
                  School of Computer Science & Engineering
                </option>
                <option value="School of Electronics & Communication">
                  School of Electronics & Communication
                </option>
                <option value="School of Mechanical & Civil Engineering">
                  School of Mechanical & Civil Engineering
                </option>
                <option value="Mittal School of Business">Mittal School of Business</option>
                <option value="School of Law & Legal Studies">School of Law & Legal Studies</option>
                <option value="School of Pharmaceutical Sciences">
                  School of Pharmaceutical Sciences
                </option>
                <option value="LPU Academic Space Allocation Cell">
                  LPU Academic Space Allocation Cell
                </option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto h-11 sm:h-10 px-5 rounded-xl bg-navy-900 dark:bg-sky-500 hover:bg-navy-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors shadow-xs disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Academic Profile'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Bookmarked Favorites */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-8 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
            <span>Bookmarked Classrooms ({favorites.length})</span>
          </h3>

          <Link to="/halls" className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 whitespace-nowrap">
            Add More
          </Link>
        </div>

        {favorites.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
            <Star className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">No bookmarked classrooms yet.</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Tap the star icon on any classroom card to bookmark it for quick access.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {favorites.map((fav) => (
              <Link
                key={fav.classroom_id}
                to={`/halls?building_number=${fav.building_number}&floor_number=${fav.floor_number}`}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-500/50 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-sky-50/40 dark:hover:bg-slate-800 transition-colors flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-300 truncate">
                    Room {fav.room_number} ({fav.display_name})
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Building {fav.building_number} • Floor {fav.floor_number} •{' '}
                    {fav.seating_capacity} Seats
                  </div>
                </div>
                <div className="p-1 rounded-lg text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 shrink-0">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Sign Out Button */}
      <div className="sm:hidden">
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full h-11 px-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out of Account</span>
        </button>
      </div>
    </div>
  );
}
