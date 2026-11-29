# Security Specification (`security_spec.md`)

## Phase 0: Core Data Invariants
1. **Default-Deny Catch-All**: All unmatched paths in `/databases/{database}/documents` must deny read and write operations.
2. **Verified Identity Enforcement**: Standard user writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation (`users`)**: User documents contain email and phone PII; only the owning user (`uid == request.auth.uid`) or a verified Admin may `get` a user profile. Self-registration is strictly locked to `role == 'student'` and `isPremium == false`.
4. **Owner Integrity & Immutability**: User-owned records (`mock_tests`, `mock_test_attempts`, `bookmarks`, `purchases`) must set `userId`/`creatorUserId` to `request.auth.uid` on creation and cannot transfer ownership or modify `createdAt` on updates.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on document creation; `updatedAt` must equal `request.time` on creation and update.
6. **Official Content Protection**: Only verified Administrators (`admins/{uid}` or verified `sobhadhanaraju1@gmail.com`) may publish or mutate official content (`apps`, `questions`, `current_affairs`, `posters`, `login_carousel_configs`, `content_versions`, official `mock_tests`, `admins`).
7. **Terminal State Locking**: Submitted/completed `mock_test_attempts` and `purchases` cannot be mutated by non-admin users once finalized.
8. **Immutable Audit Logs**: `audit_logs` are append-only for admins and deny all updates and deletes.
9. **Zero-Cost Bounded List Queries**: All `allow list` rules explicitly evaluate `resource.data` against `request.auth.uid` or published status without `get()` or `exists()` lookups.
10. **Live Content Version Integrity (`content_versions`)**: Only verified Admins can create, update, or delete live R2 bundle version manifests; versions must be monotonic (`>= existing().version`) on update, and students can only read `isActive == true` manifests.

## Phase 0: The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection (Users)**: `{ uid, email, displayName, role: "student", isPremium: false, isVerified: true, createdAt: request.time, updatedAt: request.time }` -> Expected: `PERMISSION_DENIED` (`hasOnly` rejects ghost key `isVerified`).
2. **Self-Assigned Admin Escalation**: `{ uid, email, displayName, role: "admin", isPremium: true, createdAt: request.time, updatedAt: request.time }` -> Expected: `PERMISSION_DENIED` (`role == 'student' && isPremium == false`).
3. **Spoofed Admin Email with `email_verified: false`**: Request where `request.auth.token.email == 'sobhadhanaraju1@gmail.com'` and `email_verified == false` -> Expected: `PERMISSION_DENIED` (`email_verified == true` check blocks spoof).
4. **Cross-User Bookmark Theft (Read/Write)**: User B requests `get /bookmarks/userA_mcq_q1` or creates bookmark with `userId: "userA"` -> Expected: `PERMISSION_DENIED`.
5. **Cross-User PII Snooping**: User B requests `get /users/userA` or `list /users` without `uid == userB` filter -> Expected: `PERMISSION_DENIED`.
6. **ID Poisoning / Resource Exhaustion**: Write to `/mock_tests/<1500-char-invalid-id!@#>` -> Expected: `PERMISSION_DENIED` (`isValidId` regex + max length 128).
7. **Privilege Elevation via Profile Update**: User A updates `/users/userA` with `{ role: "admin", isPremium: true, updatedAt: request.time }` -> Expected: `PERMISSION_DENIED` (`affectedKeys().hasOnly(['displayName', 'phoneNumber', 'updatedAt'])`).
8. **Forged Client Timestamp**: Create `/bookmarks/b1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> Expected: `PERMISSION_DENIED`.
9. **Unauthorized Official Mock Test Creation**: Non-admin creates `/mock_tests/mt1` with `isOfficial: true, creatorType: "admin"` -> Expected: `PERMISSION_DENIED`.
10. **Terminal State Tampering**: User A updates `/mock_test_attempts/att1` (`status: 'completed'`) to inflate `score` -> Expected: `PERMISSION_DENIED` (terminal state lock).
11. **Value Poisoning on Update**: User A updates `/mock_tests/mt1` with `title: 12345` or 5000-char string -> Expected: `PERMISSION_DENIED` (`isValidMockTest` checks types and size bounds).
12. **Audit Log Erasure**: Admin or User attempts `update` or `delete` on `/audit_logs/log1` -> Expected: `PERMISSION_DENIED`.
