# FemVerse Security Specification

## 1. Data Invariants

1. **Private Ownership Boundary**: Every `UserProfile`, `DailyLog`, `MealEntry`, `KickSession`, and `LunaMessage` belongs strictly to a single authenticated, email-verified user (`request.auth.uid == userId`). No cross-user reads or writes are permitted.
2. **Parent Existence (Master Gate)**: Subcollection records under `/users/{userId}/dailyLogs`, `/users/{userId}/meals`, `/users/{userId}/kickSessions`, and `/users/{userId}/lunaMessages` can only be created or updated when the parent `/users/{userId}` document exists.
3. **Immutable Lineage & Temporal Integrity**: `userId` and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
4. **Volumetric & Schema Strictness**: Every string has an explicit `.size()` ceiling, `symptoms` is strictly bounded to `<= 12` strings, `hasAll` + `hasOnly` prevents shadow fields on create, and `affectedKeys().hasOnly(...)` constrains every update action.
5. **No Directory Scraping**: `/users/{userId}` disallows `list`, and every subcollection `allow list` validates `resource.data.userId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Unauthenticated Profile Read**: Anonymous `get` on `/users/alice`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creating `/users/alice`.
3. **Cross-User Profile Hijack**: `bob` attempting to `get` or `update` `/users/alice`.
4. **Shadow Field Injection on Profile**: `alice` creating `/users/alice` with extra ghost field `isAdmin: true`.
5. **Identity Spoofing in Subcollection**: `alice` creating `/users/alice/meals/m1` with `userId: "bob"`.
6. **Orphaned Subcollection Write**: `alice` creating `/users/alice/dailyLogs/2026-12-16` when `/users/alice` does not exist.
7. **ID Poisoning**: `alice` creating `/users/alice/meals/bad$id$with$spaces$and$1500chars`.
8. **Client-Forged Timestamp**: `alice` creating `/users/alice/meals/m2` with a backdated `createdAt` instead of `request.time`.
9. **Immutable Field Mutation**: `alice` updating `/users/alice/dailyLogs/2026-12-16` attempting to alter `createdAt` or `date`.
10. **Unbounded Symptom Array Flooding**: `alice` writing 20 entries in `dailyLogs.symptoms` (exceeding max 12).
11. **Value Poisoning on Allowed Update Field**: `alice` updating `/users/alice` with `calorieGoal: "not-a-number"` or `displayName` > 100 chars.
12. **Blanket Directory Listing**: `alice` attempting `list` on `/users` or `list` on `/users/bob/meals`.
