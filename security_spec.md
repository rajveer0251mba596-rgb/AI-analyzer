# Security Specification — DataMind AI

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every `users/{userId}` document and every `users/{userId}/analyses/{analysisId}` document belongs strictly to `request.auth.uid == userId`. Cross-user reads, lists, updates, or deletes are unconditionally denied.
2. **Master Gate Parent Integrity**: An `AnalysisRecord` under `/users/{userId}/analyses/{analysisId}` cannot be created unless the parent `/users/{userId}` document already exists (`exists(/databases/$(database)/documents/users/$(userId))`) or is created atomically in the same batch (`existsAfter(...)`).
3. **Immutable Audit Fields**: `uid`, `ownerId`, `createdAt`, `createdAtIso`, and `authProvider` are immutable after document creation.
4. **Server Timestamp Integrity**: `createdAt` and `updatedAt` must equal `request.time`.
5. **Bounded Payloads**: Strings (`fileName`, `fullName`, `email`, `selectedObjective`, etc.) and optional `savedSampleRows` (max 20 items) enforce strict length/size bounds to prevent resource exhaustion.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/userA`.
2. Unauthenticated write to `/users/userA/analyses/rec1`.
3. Cross-user read: User B reading `/users/userA`.
4. Cross-user list: User B listing `/users/userA/analyses`.
5. Identity spoofing on create: User B creating `/users/userB/analyses/rec1` with `ownerId: "userA"`.
6. Shadow field injection: User A creating `/users/userA` with an extra field `isAdmin: true`.
7. Path ID poisoning: User A writing `/users/userA/analyses/invalid$id` (fails regex `^[a-zA-Z0-9_\-]+$`).
8. Timestamp forgery: User A writing `createdAt` with a past client timestamp instead of `request.time`.
9. Immortal field mutation: User A updating `createdAt` or `uid` on `/users/userA`.
10. Oversized sample array: User A creating an `AnalysisRecord` with `savedSampleRows.size() > 20`.
11. Invalid `fileType` enum: User A creating an `AnalysisRecord` with `fileType: "exe"`.
12. Unrelated update key: User A updating `totalAnalyses` via an invalid type (string instead of int) or negative integer.
