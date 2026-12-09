/**
 * Phase 0 Security Test Specification for Firestore Rules ("Dirty Dozen" Payloads)
 * Verifies every adversarial payload violates the hardened rules in firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: { uid: string; email: string; email_verified: boolean };
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const dirtyDozenSecurityCases: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Role Escalation on User Profile',
    collectionPath: '/users/student_a',
    operation: 'create',
    actor: { uid: 'student_a', email: 'a@lpu.in', email_verified: true },
    payload: { uid: 'student_a', name: 'Student A', email: 'a@lpu.in', role: 'admin' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'PII Cross-Read of Another Student Profile',
    collectionPath: '/users/student_a',
    operation: 'get',
    actor: { uid: 'student_b', email: 'b@lpu.in', email_verified: true },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoof',
    collectionPath: '/settings/reservation_policy',
    operation: 'update',
    actor: { uid: 'spoof_uid', email: 'navneetraj533@gmail.com', email_verified: false },
    payload: { maxReservationMinutes: 480 },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Student Self-Approving Seat Reservation',
    collectionPath: '/reservations/res_99',
    operation: 'create',
    actor: { uid: 'student_a', email: 'a@lpu.in', email_verified: true },
    payload: { reservationId: 'res_99', userId: 'student_a', status: 'APPROVED' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Identity Spoofing on Reservation Create',
    collectionPath: '/reservations/res_100',
    operation: 'create',
    actor: { uid: 'student_a', email: 'a@lpu.in', email_verified: true },
    payload: { reservationId: 'res_100', userId: 'student_b', status: 'PENDING' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Orphaned Favorite Without Parent User Document',
    collectionPath: '/users/ghost_uid/favorites/room_205',
    operation: 'create',
    actor: { uid: 'ghost_uid', email: 'ghost@lpu.in', email_verified: true },
    payload: { classroomId: 205, userId: 'ghost_uid' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'Path Variable ID Poisoning',
    collectionPath: '/reservations/invalid$id!with*bad#chars',
    operation: 'create',
    actor: { uid: 'student_a', email: 'a@lpu.in', email_verified: true },
    payload: { reservationId: 'invalid$id!with*bad#chars', userId: 'student_a', status: 'PENDING' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Value Poisoning on Reservation Update',
    collectionPath: '/reservations/res_1',
    operation: 'update',
    actor: { uid: 'student_a', email: 'a@lpu.in', email_verified: true },
    payload: { status: 12345 },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'Terminal State Resurrection on Rejected Reservation',
    collectionPath: '/reservations/res_rejected',
    operation: 'update',
    actor: { uid: 'student_a', email: 'a@lpu.in', email_verified: true },
    payload: { status: 'PENDING' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'Client-Forged CreatedAt Timestamp',
    collectionPath: '/users/student_a',
    operation: 'create',
    actor: { uid: 'student_a', email: 'a@lpu.in', email_verified: true },
    payload: { uid: 'student_a', createdAt: '1999-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Unscoped Reservation Collection Scraping',
    collectionPath: '/reservations',
    operation: 'list',
    actor: { uid: 'student_a', email: 'a@lpu.in', email_verified: true },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Student Mutating Global Reservation Settings',
    collectionPath: '/settings/reservation_policy',
    operation: 'update',
    actor: { uid: 'student_a', email: 'a@lpu.in', email_verified: true },
    payload: { maxReservationMinutes: 9999 },
    expectedResult: 'PERMISSION_DENIED'
  }
];
