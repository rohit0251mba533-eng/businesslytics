# DataMind AI Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every `/users/{userId}` profile document can only be read, created, updated, or deleted when `request.auth != null && request.auth.uid == userId`. No user listing (`list`) is permitted to prevent PII enumeration.
2. **Relational Analysis Binding**: Every `/users/{userId}/analyses/{analysisId}` document must belong to an existing parent user document `/users/{userId}`, must carry `userId == userId == request.auth.uid`, and must match path `analysisId == data.id`.
3. **Immutable Audit Fields**: `uid`, `userId`, `id`, and `createdAt` cannot be modified after creation.
4. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on updates.
5. **Bounded Payload & Anti-Shadow-Write**: Every string has strict length bounds, every document enforces exact `keys().hasAll(...)` and `keys().hasOnly(...)` on create, and every update specifies `affectedKeys().hasOnly(...)` along with full `isValidUser` / `isValidAnalysis` validation.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Yield PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: `get /users/user123` with `auth = null`.
2. **Cross-User PII Read**: `get /users/victimUid` as `attackerUid`.
3. **User Collection Scrape**: `list /users` as any authenticated user.
4. **Profile UID Spoofing**: `create /users/victimUid` with `uid: "victimUid"` as `attackerUid`.
5. **Shadow Privilege Injection**: `create /users/attackerUid` with extra field `isAdmin: true`.
6. **Oversized Display Name DoS**: `create /users/attackerUid` with `name` of 5,000 characters.
7. **Forged Creation Timestamp**: `create /users/attackerUid` with `createdAt: Timestamp(2020-01-01)`.
8. **Invalid Document ID Poisoning**: `create /users/attackerUid/analyses/bad$id..slash` with non-alphanumeric ID.
9. **Orphaned Analysis Creation**: `create /users/attackerUid/analyses/a1` when `/users/attackerUid` does not exist.
10. **Cross-Tenant Analysis Spoofing**: `create /users/attackerUid/analyses/a1` with `userId: "victimUid"`.
11. **Immutable Field Tampering**: `update /users/user1/analyses/a1` attempting to alter `createdAt` or `userId`.
12. **Cross-User Analysis List Scraping**: `list /users/victimUid/analyses` as `attackerUid`.
