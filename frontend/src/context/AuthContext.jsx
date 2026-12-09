import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { api } from '../api/client';
import { auth, googleProvider } from '../firebase';
import {
  syncUserProfileToFirestore,
  syncFavoriteToFirestore,
} from '../services/firestoreService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [token, setToken] = useState(localStorage.getItem('seat_to_study_token'));
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    async function loadUser() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        setUser(res.user);
        if (res.user) {
          loadFavorites();
        }
      } catch (err) {
        console.error('Session expired or invalid:', err);
        localStorage.removeItem('seat_to_study_token');
        setToken(null);
        setUser(null);
        setFavorites([]);
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [token]);

  async function loadFavorites() {
    try {
      const res = await api.get('/student/favorites');
      const favList = res.favorites || [];
      setFavorites(favList);
      return favList;
    } catch (err) {
      console.error('Failed to load favorites:', err);
      return [];
    }
  }

  async function toggleFavorite(classroomId) {
    try {
      const previousFav = favorites.find((f) => f.classroom_id === classroomId);
      const res = await api.post('/student/favorites/toggle', { classroom_id: classroomId });
      const updatedFavs = await loadFavorites();

      if (auth.currentUser) {
        const target =
          updatedFavs.find((f) => f.classroom_id === classroomId) ||
          previousFav || { classroom_id: classroomId };
        try {
          await syncFavoriteToFirestore(target, Boolean(res.favorited));
        } catch (syncErr) {
          console.error('Firestore favorite sync warning:', syncErr);
        }
      }

      return res;
    } catch (err) {
      console.error('Error toggling favorite:', err);
      throw err;
    }
  }

  function handleLoginSuccess(authData) {
    localStorage.setItem('seat_to_study_token', authData.token);
    setToken(authData.token);
    setUser(authData.user);
  }

  async function signInWithGoogle(portal = 'student') {
    let result;
    try {
      result = await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user') {
        throw new Error('Google sign-in popup was closed before completing authentication.');
      }
      if (err?.code === 'auth/popup-blocked') {
        throw new Error('Popup was blocked by your browser. Please allow popups and try again.');
      }
      throw new Error(err?.message || 'Google sign-in failed. Please try again.');
    }

    const idToken = await result.user.getIdToken();

    try {
      const res = await api.post('/auth/firebase/google', { idToken, portal });
      handleLoginSuccess(res);

      // Sync verified user profile to Cloud Firestore
      try {
        await syncUserProfileToFirestore(result.user, res.user);
      } catch (syncErr) {
        console.error('Firestore profile sync error:', syncErr);
      }

      return res;
    } catch (apiErr) {
      // If backend rejected access (e.g. non-admin trying admin portal), sign out Firebase session cleanly
      await signOut(auth).catch(() => {});
      throw apiErr;
    }
  }

  async function updateUserProfile(profileUpdates) {
    const res = await api.patch('/auth/profile', profileUpdates);
    if (res.user) {
      setUser(res.user);
      if (auth.currentUser) {
        try {
          await syncUserProfileToFirestore(auth.currentUser, res.user);
        } catch (syncErr) {
          console.error('Firestore profile update sync error:', syncErr);
        }
      }
    }
    return res;
  }

  async function logout() {
    localStorage.removeItem('seat_to_study_token');
    setToken(null);
    setUser(null);
    setFavorites([]);
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Firebase signOut error:', err);
    }
  }

  const value = {
    user,
    firebaseUser,
    authReady,
    token,
    role: user?.role || null,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isStudent: user?.role === 'student',
    loading,
    favorites,
    toggleFavorite,
    handleLoginSuccess,
    signInWithGoogle,
    updateUserProfile,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
