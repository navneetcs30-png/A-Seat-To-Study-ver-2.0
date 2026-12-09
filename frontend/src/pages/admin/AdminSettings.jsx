import React, { useState, useEffect, useCallback } from 'react';
import {
  Settings,
  ShieldCheck,
  UserPlus,
  Trash2,
  Database,
  Server,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Lock,
  User,
  Mail,
  Eye,
  EyeOff,
} from 'lucide-react';
import { signInWithPopup, onAuthStateChanged } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { auth, googleProvider } from '../../firebase';
import {
  listAdminsFromFirestore,
  syncAdminRecordToFirestore,
  deleteAdminRecordFromFirestore,
} from '../../services/firestoreService';

const FIRESTORE_ADMIN_SCHEMA = [
  { field: 'uid', type: 'string', required: 'Required', note: 'Document ID (1–128 alphanumeric, _ or -)' },
  { field: 'username', type: 'string', required: 'Optional', note: 'Administrator login username (1–60 chars)' },
  { field: 'name', type: 'string', required: 'Required', note: 'Full display name (1–120 chars)' },
  { field: 'email', type: 'string', required: 'Required', note: 'Verified email address (3–254 chars)' },
  { field: 'createdAt', type: 'timestamp', required: 'Required', note: 'Server timestamp set on creation' },
];

export default function AdminSettings() {
  const { user } = useAuth();

  // Server-side admin accounts state
  const [admins, setAdmins] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(true);
  const [adminsError, setAdminsError] = useState('');
  const [adminsSuccess, setAdminsSuccess] = useState('');

  // Add admin form state
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newConfirmPassword, setNewConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Firestore /admins registry state
  const [fbUser, setFbUser] = useState(() => auth.currentUser);
  const [firestoreAdmins, setFirestoreAdmins] = useState([]);
  const [syncingFirestore, setSyncingFirestore] = useState(false);
  const [firestoreError, setFirestoreError] = useState('');
  const [firestoreSuccess, setFirestoreSuccess] = useState('');

  // Neon PostgreSQL database state
  const [neonStatus, setNeonStatus] = useState(null);
  const [neonLoading, setNeonLoading] = useState(true);
  const [neonSyncing, setNeonSyncing] = useState(false);
  const [neonError, setNeonError] = useState('');
  const [neonSuccess, setNeonSuccess] = useState('');

  const loadAdmins = useCallback(async () => {
    try {
      setAdminsLoading(true);
      setAdminsError('');
      const res = await api.get('/admin/admins');
      setAdmins(res.admins || []);
    } catch (err) {
      setAdminsError(err.message || 'Failed to load administrator accounts.');
    } finally {
      setAdminsLoading(false);
    }
  }, []);

  const loadNeonStatus = useCallback(async () => {
    try {
      setNeonLoading(true);
      setNeonError('');
      const res = await api.get('/admin/neon/status');
      setNeonStatus(res);
      if (res.error) {
        setNeonError(res.error);
      }
    } catch (err) {
      setNeonError(err.message || 'Unable to inspect Neon PostgreSQL tables.');
    } finally {
      setNeonLoading(false);
    }
  }, []);

  const loadFirestoreAdmins = useCallback(async () => {
    if (!auth.currentUser?.emailVerified) {
      setFirestoreAdmins([]);
      return;
    }
    try {
      setFirestoreError('');
      const docs = await listAdminsFromFirestore();
      setFirestoreAdmins(docs);
    } catch {
      setFirestoreError('Signed-in Firebase account does not have permission to read /admins.');
    }
  }, []);

  useEffect(() => {
    loadAdmins();
    loadNeonStatus();
  }, [loadAdmins, loadNeonStatus]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setFbUser(current);
      if (current?.emailVerified) {
        loadFirestoreAdmins();
      } else {
        setFirestoreAdmins([]);
      }
    });
    return () => unsub();
  }, [loadFirestoreAdmins]);

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setAdminsError('');
    setAdminsSuccess('');

    if (newUsername.trim().length < 2) {
      setAdminsError('Username must be at least 2 characters.');
      return;
    }
    if (newPassword.length < 8) {
      setAdminsError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== newConfirmPassword) {
      setAdminsError('Passwords do not match.');
      return;
    }

    try {
      setCreatingAdmin(true);
      const res = await api.post('/admin/admins', {
        username: newUsername.trim(),
        email: newEmail.trim() || undefined,
        password: newPassword,
      });

      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      setNewConfirmPassword('');
      setAdminsSuccess(`Administrator "${res.admin?.username || newUsername.trim()}" created.`);
      await loadAdmins();

      // If Firebase owner is already connected, automatically mirror non-secret metadata to /admins
      if (auth.currentUser?.emailVerified && res.admin) {
        try {
          await syncAdminRecordToFirestore({
            uid: `admin_${res.admin.user_id}`,
            username: res.admin.username,
            name: res.admin.name,
            email: res.admin.email || auth.currentUser.email,
          });
          await loadFirestoreAdmins();
        } catch {
          // Non-blocking: server-side admin account is already created
        }
      }
    } catch (err) {
      setAdminsError(err.message || 'Failed to create administrator account.');
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    setAdminsError('');
    setAdminsSuccess('');
    try {
      await api.delete(`/admin/admins/${adminId}`);
      setConfirmDeleteId(null);
      setAdminsSuccess('Administrator account removed.');
      await loadAdmins();

      if (auth.currentUser?.emailVerified) {
        try {
          await deleteAdminRecordFromFirestore(`admin_${adminId}`);
          await loadFirestoreAdmins();
        } catch {
          // Non-blocking cleanup
        }
      }
    } catch (err) {
      setAdminsError(err.message || 'Failed to remove administrator account.');
    }
  };

  const handleSyncToFirestore = async () => {
    setFirestoreError('');
    setFirestoreSuccess('');

    try {
      setSyncingFirestore(true);
      let currentFb = auth.currentUser;
      if (!currentFb || !currentFb.emailVerified) {
        const result = await signInWithPopup(auth, googleProvider);
        currentFb = result.user;
        setFbUser(currentFb);
      }

      if (!currentFb?.emailVerified) {
        setFirestoreError('A verified Firebase owner email is required to write to the /admins collection.');
        return;
      }

      // Sync each active administrator's non-secret metadata to Firestore /admins/{id}
      const listToSync = admins.length > 0 ? admins : [user].filter(Boolean);
      let syncedCount = 0;

      for (const adm of listToSync) {
        const docId = adm.user_id ? `admin_${adm.user_id}` : currentFb.uid;
        await syncAdminRecordToFirestore({
          uid: docId,
          username: adm.username || adm.name || 'Administrator',
          name: adm.name || adm.username || 'Administrator',
          email: adm.email || currentFb.email,
        });
        syncedCount += 1;
      }

      await loadFirestoreAdmins();
      setFirestoreSuccess(
        `Synced ${syncedCount} administrator profile${syncedCount === 1 ? '' : 's'} to Firestore /admins collection (passwords excluded).`
      );
    } catch (err) {
      const msg = err?.message || 'Could not sync to Firebase Firestore.';
      if (msg.includes('popup-closed-by-user')) {
        setFirestoreError('Firebase authorization popup was closed before completing.');
      } else {
        setFirestoreError('Could not write to Firestore /admins. Ensure you sign in with the authorized Firebase owner email.');
      }
    } finally {
      setSyncingFirestore(false);
    }
  };

  const handleSyncNeonDatabase = async () => {
    setNeonError('');
    setNeonSuccess('');
    try {
      setNeonSyncing(true);
      const res = await api.post('/admin/neon/sync', {});
      setNeonStatus(res);
      setNeonSuccess(res.message || 'All tables created and synced to Neon PostgreSQL.');
    } catch (err) {
      setNeonError(err.message || 'Failed to sync data to Neon PostgreSQL.');
    } finally {
      setNeonSyncing(false);
    }
  };

  const profileSubline = [
    user?.username ? `@${user.username}` : null,
    user?.email || null,
    user?.department || 'Academic Administration',
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-4xl">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
          <Settings className="w-5 h-5 sm:w-6 sm:h-6 text-slate-700 dark:text-sky-400 shrink-0" />
          <span>System & Space Allocation Settings</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Global university parameters, administrator accounts, and Firebase Firestore registry
        </p>
      </div>

      {/* Space Policy & Active Admin Session */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-8 shadow-xs space-y-6">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
            University Space Policy Parameters
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Core business rules governing classroom vacancy calculations
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
              <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block mb-1">
                Operating Window
              </span>
              <span className="font-extrabold text-slate-900 dark:text-slate-100 text-sm tabular-nums">
                9:00 AM – 5:00 PM
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Classrooms outside this window show &ldquo;Campus Closed&rdquo;.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
              <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block mb-1">
                Unupdated Schedule Rule
              </span>
              <span className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                Strict Grey (&ldquo;Schedule Not Updated&rdquo;)
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Never defaulted to vacant if schedule is missing.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
              <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block mb-1">
                Campus Coverage
              </span>
              <span className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                Buildings 25 through 38
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                All 14 academic blocks integrated.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
              <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block mb-1">
                Classroom Initial Template
              </span>
              <span className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                6 Floors • 9 Rooms / Floor • 60 Seats
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Based on Building 25 standard architecture.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
            Admin Profile & Session
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Currently authenticated administrator details
          </p>

          <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-500/10 border border-sky-200/80 dark:border-sky-500/25 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <div className="font-bold text-navy-900 dark:text-slate-100 text-sm truncate">
                {user?.name || user?.username || 'Administrator'}
              </div>
              <div className="text-slate-600 dark:text-slate-400 mt-0.5 break-all sm:break-normal">
                {profileSubline}
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-bold text-[11px] whitespace-nowrap shrink-0">
              SUPER ADMIN
            </span>
          </div>
        </div>
      </div>

      {/* Administrator Accounts Management */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Administrator Accounts</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Manage portal administrators. Passwords are always hashed server-side using bcrypt.
            </p>
          </div>
        </div>

        {adminsError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{adminsError}</span>
          </div>
        )}

        {adminsSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-200 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{adminsSuccess}</span>
          </div>
        )}

        {/* Active Admin List */}
        <div className="space-y-2.5">
          {adminsLoading ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Loading administrator accounts...
            </div>
          ) : admins.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No database-backed administrator accounts found.
            </div>
          ) : (
            admins.map((adm) => {
              const isSelf = adm.user_id === user?.user_id;
              return (
                <div
                  key={adm.user_id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {adm.username || adm.name}
                      </span>
                      {isSelf && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                          Current Session
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {adm.email || 'Username-only login'} • Auth: {adm.auth_provider || 'password'}
                    </div>
                  </div>

                  {!isSelf && admins.length > 1 && (
                    <div className="flex items-center gap-2 shrink-0">
                      {confirmDeleteId === adm.user_id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDeleteAdmin(adm.user_id)}
                            className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            Confirm Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-8 px-3 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(adm.user_id)}
                          className="h-8 px-2.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Add New Administrator Form */}
        <form
          onSubmit={handleCreateAdmin}
          className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <UserPlus className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>Add New Administrator</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="e.g. Academic Admin"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Email <span className="font-normal normal-case opacity-70">(optional)</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  placeholder="admin@lpu.co.in"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-10 pl-9 pr-10 rounded-xl text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 inset-y-0 w-10 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  placeholder="Re-enter password"
                  value={newConfirmPassword}
                  onChange={(e) => setNewConfirmPassword(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={creatingAdmin}
            className="h-10 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold text-xs inline-flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{creatingAdmin ? 'Creating Account...' : 'Create Administrator'}</span>
          </button>
        </form>
      </div>

      {/* Firebase Firestore /admins Collection Schema & Sync */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Database className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Firebase Firestore &ldquo;/admins&rdquo; Schema & Registry</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Enforced schema for the Firestore <code className="font-mono">/admins/&#123;userId&#125;</code> collection. Password fields are strictly rejected by Firestore security rules.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSyncToFirestore}
            disabled={syncingFirestore}
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold text-xs inline-flex items-center gap-2 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingFirestore ? 'animate-spin' : ''}`} />
            <span>
              {syncingFirestore
                ? 'Syncing...'
                : fbUser?.emailVerified
                ? 'Sync to Firestore /admins'
                : 'Connect & Sync Firestore /admins'}
            </span>
          </button>
        </div>

        {firestoreError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{firestoreError}</span>
          </div>
        )}

        {firestoreSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-200 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{firestoreSuccess}</span>
          </div>
        )}

        {/* Enforced Schema Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3.5 font-bold">Field</th>
                <th className="py-2.5 px-3.5 font-bold">Type</th>
                <th className="py-2.5 px-3.5 font-bold">Requirement</th>
                <th className="py-2.5 px-3.5 font-bold">Validation Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {FIRESTORE_ADMIN_SCHEMA.map((row) => (
                <tr key={row.field} className="text-slate-700 dark:text-slate-300">
                  <td className="py-2.5 px-3.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                    {row.field}
                  </td>
                  <td className="py-2.5 px-3.5 font-mono text-sky-700 dark:text-sky-400">
                    {row.type}
                  </td>
                  <td className="py-2.5 px-3.5">{row.required}</td>
                  <td className="py-2.5 px-3.5 text-slate-500 dark:text-slate-400">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Live Firestore Documents List */}
        {firestoreAdmins.length > 0 && (
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Synced Firestore Documents ({firestoreAdmins.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {firestoreAdmins.map((docItem) => (
                <div
                  key={docItem.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 text-xs"
                >
                  <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                    {docItem.username || docItem.name}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {docItem.email}
                  </div>
                  <div className="font-mono text-[10px] text-slate-400 dark:text-slate-500 mt-1 truncate">
                    /admins/{docItem.id}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Neon PostgreSQL Tables & Data Sync */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Server className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Neon PostgreSQL Data Tables</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Create all 10 relational tables in Neon PostgreSQL and store all campus buildings, floors, classrooms, timetables, library sections, accounts, and reservations.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSyncNeonDatabase}
            disabled={neonSyncing || !neonStatus?.configured}
            className="h-10 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-bold text-xs inline-flex items-center gap-2 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${neonSyncing ? 'animate-spin' : ''}`} />
            <span>{neonSyncing ? 'Syncing to Neon...' : 'Create Tables & Store in Neon'}</span>
          </button>
        </div>

        {!neonLoading && neonStatus && !neonStatus.configured && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-medium leading-relaxed">
            Neon connection strings (<code className="font-mono">DATABASE_URL</code> and{' '}
            <code className="font-mono">DATABASE_URL_UNPOOLED</code>) are not set in the server environment yet. Add them in{' '}
            <strong>Settings → Secrets</strong> (or run <code className="font-mono">neon deploy</code>) to create tables and store data in Neon PostgreSQL.
          </div>
        )}

        {neonError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{neonError}</span>
          </div>
        )}

        {neonSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-200 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{neonSuccess}</span>
          </div>
        )}

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3.5 font-bold">Table Name</th>
                <th className="py-2.5 px-3.5 font-bold">Local Rows</th>
                <th className="py-2.5 px-3.5 font-bold">Neon Rows</th>
                <th className="py-2.5 px-3.5 font-bold">Neon Table</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {neonLoading ? (
                <tr>
                  <td colSpan={4} className="py-5 px-3.5 text-center text-slate-500 dark:text-slate-400">
                    Checking Neon PostgreSQL tables...
                  </td>
                </tr>
              ) : (
                (neonStatus?.tables || []).map((tbl) => (
                  <tr key={tbl.name} className="text-slate-700 dark:text-slate-300">
                    <td className="py-2.5 px-3.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                      {tbl.name}
                    </td>
                    <td className="py-2.5 px-3.5 tabular-nums">{tbl.localRows}</td>
                    <td className="py-2.5 px-3.5 tabular-nums">
                      {tbl.neonRows === null ? '—' : tbl.neonRows}
                    </td>
                    <td className="py-2.5 px-3.5">
                      {tbl.existsInNeon ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Ready
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500 font-medium">
                          Pending Sync
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
