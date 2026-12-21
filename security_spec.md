# Security Spec — Firestore Rules (Zé Pelintra Carioca)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny `read` and `write`.
2. **PII Isolation (`users/{userId}`)**: Only the authenticated owner (`request.auth.uid == userId`) or a verified admin may `get` a user profile; `list` is forbidden to non-admins.
3. **Zero Client Privilege Escalation**: Clients creating their own `users/{userId}` document (e.g., first Google Sign-In) MUST set `uid == request.auth.uid`, `role == 'user'`, `credits == 0`, `isBlocked == false`, `antiFraudScore == 0`, and `createdAt == request.time`. They can NEVER update `credits`, `role`, `isBlocked`, `antiFraudScore`, `mfaEnabled`, `deviceFingerprint`, `lastPlanId`, `createdAt`, or `uid`.
4. **Private Diary (`diary/{entryId}`)**: Every diary document MUST have a valid ID (`^[a-zA-Z0-9_-]+$`, `<= 128`), `userId == request.auth.uid`, bounded `title` (`1..200`), bounded `content` (`1..10000`), allowed `category` (`sonho`, `sinal`, `intuicao`, `acontecimento`), and server timestamps (`createdAt == request.time` on create; `updatedAt == request.time` on update, with `createdAt` and `userId` immutable).
5. **Server-Authoritative Collections**: `readings`, `credit_ledger`, `payment_orders` allow owner/admin read (`get`/`list` strictly constrained to `resource.data.uid == request.auth.uid`) and deny ALL client writes. `admins`, `reading_idempotency`, `credit_operations`, `oracle_operations`, `special_orders`, `security_logs`, `rate_limits` deny ALL client reads and writes.
6. **Bootstrapped Admin Verification**: Any email-based admin check strictly requires `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Creation**: `POST /users/u1` with `{ role: "admin", credits: 9999 }` → `PERMISSION_DENIED`.
2. **Free Credits Injection**: `POST /users/u1` with `{ role: "user", credits: 50 }` → `PERMISSION_DENIED`.
3. **Shadow Field Injection**: `POST /users/u1` with `{ ..., isAdmin: true }` → `PERMISSION_DENIED`.
4. **Owner Spoofing on Diary Create**: `POST /diary/d1` as `u1` with `{ userId: "u2", ... }` → `PERMISSION_DENIED`.
5. **ID Poisoning on Diary**: `POST /diary/bad$id%20with%20spaces` → `PERMISSION_DENIED`.
6. **Oversized Content DoS**: `POST /diary/d1` with `content` > 10,000 chars → `PERMISSION_DENIED`.
7. **Forged Client Timestamp**: `POST /diary/d1` with `createdAt: "2099-01-01T00:00:00Z"` → `PERMISSION_DENIED`.
8. **Cross-User Profile Read (PII Leak)**: `GET /users/u2` as `u1` → `PERMISSION_DENIED`.
9. **Unscoped Diary List**: `LIST /diary` without `where('userId', '==', u1)` → `PERMISSION_DENIED`.
10. **Client Write to Credit Ledger**: `POST /credit_ledger/l1` as `u1` → `PERMISSION_DENIED`.
11. **Client Write to Readings**: `POST /readings/r1` as `u1` → `PERMISSION_DENIED`.
12. **Unverified Admin Email Spoof**: `GET /users/u2` with `email: "brasilportalvip@gmail.com"`, `email_verified: false` → `PERMISSION_DENIED`.
