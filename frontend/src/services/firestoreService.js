import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TIME_PATTERN = /^[0-2][0-9]:[0-5][0-9]$/;

function sanitizeId(raw, fallback = 'UNKNOWN', maxLen = 32) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleaned || !ID_PATTERN.test(cleaned)) {
    return fallback.slice(0, maxLen);
  }
  return cleaned.slice(0, maxLen);
}

function sanitizeString(raw, fallback, maxLen) {
  const str = String(raw ?? '').trim();
  if (!str) return fallback.slice(0, maxLen);
  return str.slice(0, maxLen);
}

function sanitizeInt(raw, fallback, min = 1, max = 100000) {
  const num = Number.parseInt(raw, 10);
  if (Number.isNaN(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

/**
 * Sync authenticated Google user profile to Firestore `/users/{uid}`
 */
export async function syncUserProfileToFirestore(firebaseUser, appUser) {
  if (!firebaseUser?.uid || !firebaseUser?.email || !firebaseUser.emailVerified) {
    return;
  }

  const uid = sanitizeId(firebaseUser.uid, '', 128);
  if (!uid) return;

  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  const name = sanitizeString(appUser?.name || firebaseUser.displayName, 'LPU Student', 120);
  const registrationNumber = sanitizeId(
    appUser?.registration_number,
    `LPU${String(Date.now()).slice(-6)}`,
    32
  );
  const department = sanitizeString(
    appUser?.department,
    'School of Computer Science & Engineering',
    120
  );
  const photoUrl = sanitizeString(appUser?.photo_url || firebaseUser.photoURL, '', 500);
  const phoneNumber = sanitizeString(appUser?.phone_number, '', 20);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existingSnap.exists()) {
    const createPayload = {
      uid,
      name,
      email: firebaseUser.email.slice(0, 254),
      registrationNumber,
      department,
      authProvider: 'google',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (photoUrl) createPayload.photoUrl = photoUrl;
    if (phoneNumber) createPayload.phoneNumber = phoneNumber;

    try {
      await setDoc(userRef, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  } else {
    const updatePayload = {
      name,
      registrationNumber,
      department,
      updatedAt: serverTimestamp(),
    };
    if (photoUrl) updatePayload.photoUrl = photoUrl;
    if (phoneNumber) updatePayload.phoneNumber = phoneNumber;

    try {
      await updateDoc(userRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }
}

/**
 * Sync student classroom bookmark to Firestore `/users/{uid}/favorites/room_{classroomId}`
 */
export async function syncFavoriteToFirestore(classroom, favorited) {
  const currentUser = auth.currentUser;
  if (!currentUser?.uid || !currentUser.emailVerified || !classroom?.classroom_id) {
    return;
  }

  const uid = sanitizeId(currentUser.uid, '', 128);
  const classroomId = sanitizeInt(classroom.classroom_id, 0, 1, 9999999);
  if (!uid || classroomId <= 0) return;

  const docId = `room_${classroomId}`;
  const favPath = `users/${uid}/favorites/${docId}`;
  const favRef = doc(db, 'users', uid, 'favorites', docId);

  if (favorited) {
    const payload = {
      classroomId,
      roomNumber: sanitizeString(classroom.room_number, String(classroomId), 20),
      displayName: sanitizeString(classroom.display_name, `Room ${classroomId}`, 40),
      buildingNumber: sanitizeInt(classroom.building_number, 25, 1, 999),
      floorNumber: sanitizeInt(classroom.floor_number, 1, 1, 99),
      seatingCapacity: sanitizeInt(classroom.seating_capacity, 60, 1, 1000),
      userId: uid,
      createdAt: serverTimestamp(),
    };

    try {
      await setDoc(favRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, favPath);
    }
  } else {
    try {
      await deleteDoc(favRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, favPath);
    }
  }
}

/**
 * Sync newly created seat reservation to Firestore `/reservations/res_{id}`
 */
export async function syncReservationCreateToFirestore(reservation, appUser) {
  const currentUser = auth.currentUser;
  if (!currentUser?.uid || !currentUser?.email || !currentUser.emailVerified || !reservation?.reservation_id) {
    return;
  }

  const uid = sanitizeId(currentUser.uid, '', 128);
  const resId = sanitizeId(`res_${reservation.reservation_id}`, '', 64);
  if (!uid || !resId) return;

  const resDate = String(reservation.reservation_date || '').trim();
  const startTime = String(reservation.start_time || '').trim().slice(0, 5);
  const endTime = String(reservation.end_time || '').trim().slice(0, 5);

  if (!DATE_PATTERN.test(resDate) || !TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(endTime)) {
    return;
  }

  const resPath = `reservations/${resId}`;
  const resRef = doc(db, 'reservations', resId);

  const payload = {
    reservationId: resId,
    userId: uid,
    studentName: sanitizeString(appUser?.name || currentUser.displayName, 'LPU Student', 120),
    studentEmail: currentUser.email.slice(0, 254),
    registrationNumber: sanitizeId(appUser?.registration_number, 'LPUSTUDENT', 32),
    classroomId: sanitizeInt(reservation.classroom_id, 1, 1, 9999999),
    roomNumber: sanitizeString(reservation.room_number, '205', 20),
    displayName: sanitizeString(reservation.display_name, '25-205', 40),
    buildingNumber: sanitizeInt(reservation.building_number, 25, 1, 999),
    floorNumber: sanitizeInt(reservation.floor_number, 1, 1, 99),
    reservationDate: resDate,
    startTime,
    endTime,
    durationMinutes: sanitizeInt(reservation.duration_minutes, 60, 1, 480),
    purpose: sanitizeString(reservation.purpose, 'Individual Self-Study', 300),
    seatNumber: sanitizeString(reservation.seat_number, 'Standard Study Desk', 80),
    status: 'PENDING',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(resRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, resPath);
  }
}

/**
 * Sync student reservation cancellation to Firestore
 */
export async function syncReservationCancelToFirestore(reservationId) {
  const currentUser = auth.currentUser;
  if (!currentUser?.uid || !currentUser.emailVerified || !reservationId) return;

  const resId = sanitizeId(`res_${reservationId}`, '', 64);
  const resPath = `reservations/${resId}`;
  const resRef = doc(db, 'reservations', resId);

  try {
    const snap = await getDoc(resRef);
    if (!snap.exists()) return;
    await updateDoc(resRef, {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, resPath);
  }
}

/**
 * Sync admin reservation review (Approve/Reject) to Firestore
 */
export async function syncReservationReviewToFirestore(reservationId, status, adminRemarks, seatNumber) {
  const currentUser = auth.currentUser;
  if (!currentUser?.uid || !currentUser.emailVerified || !reservationId) return;

  const resId = sanitizeId(`res_${reservationId}`, '', 64);
  const resPath = `reservations/${resId}`;
  const resRef = doc(db, 'reservations', resId);

  try {
    const snap = await getDoc(resRef);
    if (!snap.exists()) return;
    const updatePayload = {
      status: status === 'APPROVED' ? 'APPROVED' : 'REJECTED',
      adminRemarks: sanitizeString(adminRemarks, 'Reviewed by LPU Space Allocation Cell.', 500),
      updatedAt: serverTimestamp(),
    };
    if (seatNumber) {
      updatePayload.seatNumber = sanitizeString(seatNumber, 'Standard Study Desk', 80);
    }
    await updateDoc(resRef, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, resPath);
  }
}

/**
 * Sync admin global reservation duration policy to Firestore `/settings/reservation_policy`
 */
export async function syncPolicySettingToFirestore(maxReservationMinutes) {
  const currentUser = auth.currentUser;
  if (!currentUser?.uid || !currentUser.emailVerified) return;

  const uid = sanitizeId(currentUser.uid, '', 128);
  const settingPath = 'settings/reservation_policy';
  const settingRef = doc(db, 'settings', 'reservation_policy');

  const payload = {
    settingKey: 'reservation_policy',
    maxReservationMinutes: sanitizeInt(maxReservationMinutes, 120, 15, 480),
    operatingStart: '09:00',
    operatingEnd: '17:00',
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(settingRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, settingPath);
  }
}

/**
 * List administrator profile documents from Firestore `/admins` (non-secret metadata only)
 */
export async function listAdminsFromFirestore() {
  const currentUser = auth.currentUser;
  if (!currentUser?.uid || !currentUser.emailVerified) {
    return [];
  }

  try {
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map((d) => {
      const data = d.data() || {};
      return {
        id: d.id,
        uid: data.uid || d.id,
        username: data.username || '',
        name: data.name || '',
        email: data.email || '',
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
    return [];
  }
}

/**
 * Upsert an administrator profile record into Firestore `/admins/{uid}` (passwords are never written)
 */
export async function syncAdminRecordToFirestore(adminProfile) {
  const currentUser = auth.currentUser;
  if (!currentUser?.uid || !currentUser.emailVerified) {
    throw new Error('Connect your verified Firebase owner account to sync the Firestore admins collection.');
  }

  const targetUid = sanitizeId(adminProfile?.uid || currentUser.uid, '', 128);
  const email = sanitizeString(adminProfile?.email || currentUser.email, '', 254);
  const name = sanitizeString(adminProfile?.name || adminProfile?.username || currentUser.displayName, 'Administrator', 120);
  const username = sanitizeString(adminProfile?.username, '', 60);

  if (!targetUid || email.length < 3) {
    throw new Error('A valid document ID and email address are required for the Firestore admins collection.');
  }

  const adminPath = `admins/${targetUid}`;
  const adminRef = doc(db, 'admins', targetUid);

  let existingSnap;
  try {
    existingSnap = await getDoc(adminRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }

  if (!existingSnap.exists()) {
    const createPayload = {
      uid: targetUid,
      name,
      email,
      createdAt: serverTimestamp(),
    };
    if (username) {
      createPayload.username = username;
    }

    try {
      await setDoc(adminRef, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, adminPath);
    }
  } else {
    const updatePayload = {
      name,
      email,
    };
    if (username) {
      updatePayload.username = username;
    }

    try {
      await updateDoc(adminRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, adminPath);
    }
  }

  return targetUid;
}

/**
 * Remove an administrator metadata document from Firestore `/admins/{uid}`
 */
export async function deleteAdminRecordFromFirestore(uid) {
  const currentUser = auth.currentUser;
  if (!currentUser?.uid || !currentUser.emailVerified) {
    throw new Error('Connect your verified Firebase owner account to manage the Firestore admins collection.');
  }

  const targetUid = sanitizeId(uid, '', 128);
  if (!targetUid) return;

  const adminPath = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, adminPath);
  }
}
