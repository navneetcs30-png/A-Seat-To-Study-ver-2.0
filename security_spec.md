# Firestore Security Specification — A Seat To Study

## Data Invariants
1. **Default Deny**: All unmatched paths are denied by a top-level catch-all rule.
2. **PII Isolation**: `/users/{userId}` documents contain PII (`email`, `phoneNumber`) and are strictly readable only by the document owner (`request.auth.uid == userId`) or a verified administrator.
3. **No Self-Assigned Roles**: `/users/{userId}` cannot store or mutate `role` or `isAdmin` fields; admin status is verified exclusively against verified admin email or `/admins/{uid}`.
4. **Master Gate**: Favorites under `/users/{userId}/favorites/{classroomId}` require the parent `/users/{userId}` document to exist.
5. **Verified Identity & Ownership**: All writes require `request.auth != null && request.auth.token.email_verified == true`. Students can only create reservations with `userId == request.auth.uid` and initial `status == 'PENDING'`.
6. **Terminal State Locking**: Once a reservation reaches `REJECTED` or `CANCELLED`, students cannot mutate it.
7. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation, `createdAt` is immutable on update, and `updatedAt` must equal `request.time` on update.
8. **Secure List Queries**: `allow list` on `/reservations` enforces `resource.data.userId == request.auth.uid || isAdmin()`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Role Escalation**: Student creates `/users/{uid}` with extra field `{ "role": "admin" }`.
2. **PII Cross-Read**: Student B attempts `get` on `/users/{studentAUid}`.
3. **Unverified Admin Email Spoof**: User with `email: "navneetraj533@gmail.com"` and `email_verified: false` attempts to write `/settings/reservation_policy`.
4. **Reservation Auto-Approve**: Student creates `/reservations/res_99` with `status: "APPROVED"`.
5. **Identity Spoofing on Reservation**: Student A creates `/reservations/res_100` with `userId: "studentB"`.
6. **Orphaned Favorite**: User attempts to create `/users/{uid}/favorites/101` when `/users/{uid}` does not exist.
7. **ID Poisoning**: Attacker writes to `/reservations/../../../etc/passwd` or 200-char ID.
8. **Value Poisoning on Update**: Student updates `/reservations/res_1` with `status: 12345` or oversized `purpose` (5000 chars).
9. **Terminal State Resurrection**: Student changes a `REJECTED` reservation back to `PENDING` or `APPROVED`.
10. **Forged Timestamp**: Client creates `/users/{uid}` with `createdAt` set to a backdated client timestamp instead of `request.time`.
11. **Blanket Reservation Scraping**: Student runs an unscoped `list` query on `/reservations` without filtering `userId == request.auth.uid`.
12. **Unauthorized Policy Edit**: Student attempts to update `/settings/reservation_policy` to set `maxReservationMinutes: 9999`.
