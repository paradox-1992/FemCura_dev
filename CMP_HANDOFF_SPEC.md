# FemCura — Compose Multiplatform (CMP) Handoff Specification

This specification documents the complete architecture, visual design system, domain logic, screens, Firebase schema, and AWS backend integration of **FemCura** so it can be ported cleanly into a native **Kotlin Compose Multiplatform (Android + iOS)** project in Antigravity / Android Studio.

---

## 1. App Identity & Platform Targets

| Property | Value |
|---|---|
| **App Name** | FemCura |
| **Android Package / `applicationId`** | `com.eyeserv.period.tracker` |
| **iOS Bundle Identifier** | `com.eyeserv.period.tracker` |
| **Target Platforms** | Android (`minSdk 24`, `targetSdk 35`) & iOS (`iOS 15+`) via Compose Multiplatform |
| **Firebase Project (Production)** | `namcloudbackup` (Android: `google-services.json`, iOS: `GoogleService-Info.plist`) |
| **AWS Backend Base URL** | `https://0sez8z2d1a.execute-api.us-east-1.amazonaws.com/v1` |
| **AWS Auth Mode Switch** | `open` (`X-User-Id: <install-uuid>`) → `firebase` (`Authorization: Bearer <Firebase ID token>`) |
| **App Icon Source** | `public/assets/aistudio/ic_launcher-playstore_8771e0ca.png` |
| **Media Assets** | `src/lib/femcuraMedia.ts` & `public/assets/aistudio/` |

---

## 2. Recommended CMP Tech Stack

- **UI:** Compose Multiplatform (Material 3) + Compose Navigation (`org.jetbrains.androidx.navigation:navigation-compose`)
- **Networking:** Ktor Client (`ktor-client-okhttp` on Android, `ktor-client-darwin` on iOS) + `ktor-client-content-negotiation` + `kotlinx-serialization-json` (35s connect/request/socket timeout)
- **Local Storage:** `multiplatform-settings` (or DataStore Preferences) for install UUID, saved `conversation_id`, theme mode, onboarding state, reminders, and offline cache
- **Firebase (Auth + Firestore):** `dev.gitlive:firebase-auth` & `dev.gitlive:firebase-firestore` (wraps native Android Firebase SDK and native iOS Firebase SDK directly — no Web SDK config needed)
- **Google Sign-In:** Credential Manager (`androidx.credentials`) on Android + GoogleSignIn SDK on iOS (plus **Sign in with Apple** required for iOS App Store submission)
- **Camera / Gallery & Image Compression:** Platform `expect/actual` picker returning `ByteArray` downscaled to long edge `<= 1280px` JPEG quality `80` (auto-recompress to `960px` quality `65` if base64 length > `4_500_000`)
- **Date/Time:** `kotlinx-datetime` (`LocalDate` in `YYYY-MM-DD` ISO format)

---

## 3. Design System & Brand Tokens

### Typography
- **Display / Headings:** `DM Serif Display` (bundle `.ttf` in `composeResources/font/`)
- **Body / UI:** `Plus Jakarta Sans` (Regular 400, Medium 500, SemiBold 600, Bold 700)
- **Numeric / Timers / Calories:** `JetBrains Mono` (tabular numerals)

### Color Palette

#### Brand & Semantic Colors (Shared Light & Dark)
| Token | Hex | Usage |
|---|---|---|
| `BrandViolet` | `#8357E8` | Primary accent, Luteal phase, focus borders |
| `BrandPink` | `#C44B8F` | Brand gradient mid-stop, secondary accent |
| `BrandCoral` | `#EA5C36` | Brand gradient end-stop |
| `BrandGradient` | `135° LinearGradient(#8357E8 → #C44B8F → #EA5C36)` | Primary CTA buttons, active pills, user chat bubbles |
| `PhasePeriod` | `#E63946` | Menstrual phase, period days, destructive/error alerts |
| `PhaseFollicular` | `#FF9E6D` | Follicular phase, protein bar, warm warning tint |
| `PhaseFertile` | `#2BB3A3` | Fertile window, calories-on-track ring, carbs bar |
| `PhaseOvulation` | `#1E9E6A` | Ovulation peak, positive badges |
| `PhaseLuteal` | `#8357E8` | Luteal phase, fat bar |
| `Success` | `#2EAB66` | Completed tasks/meals |
| `Warning` | `#F2A93B` | Rate limit / caution banners |

#### Light Theme (Default)
| Token | Hex |
|---|---|
| `Background` | `#F7F4FF` |
| `Surface` | `#FFFFFF` |
| `SurfaceMuted` | `#F0EAFB` |
| `SurfaceSubtle` | `#F4EFFC` |
| `TextPrimary` | `#2A1745` |
| `TextSecondary` | `#6E5F8A` |
| `Border` | `#E6DFF5` |
| `RingTrack` | `#EAE3F8` |

#### Dark Theme (Deep Plum)
| Token | Hex |
|---|---|
| `Background` | `#17102B` |
| `Surface` | `#241A40` |
| `SurfaceMuted` | `#2E2150` |
| `SurfaceSubtle` | `#20163A` |
| `TextPrimary` | `#FFFFFF` |
| `TextSecondary` | `#C9BEE3` |
| `Border` | `#3A2C5E` |
| `RingTrack` | `#352759` |

### Shapes, Motion & Navigation Bar Rules
- **Cards:** `RoundedCornerShape(22.dp)` with `1.dp` border (`Border`) and soft elevation
- **Hero Cards / Sheets:** `RoundedCornerShape(28.dp)`
- **Primary / Secondary Buttons:** Pill shape (`RoundedCornerShape(50)`), min height `44.dp`–`50.dp`
- **Page & Tab Transitions:**
  - Horizontal tab switching: directional slide (`±18.dp`, `280ms` fast-out-slow-in) + fade
  - Insights inner tabs (`For You`, `Periods`, `Nutrition`): directional slide + fade
  - Full-screen overlays (Settings, My Reports, Analytics, Meal Breakdown): rise in (`+14.dp`, `260ms`) and slide-down/fade exit (`200ms`) on Back press
  - Bottom sheets: scrim fade (`200ms`) + sheet slide up (`250ms`) / down (`180ms`)
- **Edge-to-Edge Bottom Navigation Bar:** Apply `WindowInsets.navigationBars` cleanly once at the bottom bar container (avoid double bottom padding or extra whitespace below the navigation bar; target compact `~58.dp` content height + exact system gesture inset).

---

## 4. Navigation & Complete Screen Map

### Primary Navigation Tabs (Bottom Bar)
1. **Home (`HomeDashboardView.tsx`)**
   - Greeting + active stage header, interactive week date strip, mode toggle (`Cycle` vs `Pregnancy`)
   - Cycle summary hero card (or Pregnancy milestone card), quick daily check-in widget, nutrition summary card, quick Aria prompt card, and curated insights preview
2. **Periods (`PeriodsHomeView.tsx` + `CycleRing.tsx` + `CycleCalendarView.tsx` + `PeriodCalendarSheet.tsx` + `CycleAnalysisSection.tsx` + `DailyCheckIn.tsx`)**
   - Interactive circular `CycleRing` showing current cycle day, phase color segments, ovulation & fertile window markers, and next-period countdown
   - Late-period banner when past expected start date with no flow logged
   - Monthly calendar with color-coded Period (red), Fertile (teal), Ovulation (emerald), and Predicted Period markers + `PeriodCalendarSheet` multi-day period date editor
   - Daily Check-In (flow level, 12 symptoms, 7 moods, energy 1–5, sleep hours, water ml, notes)
   - `CycleAnalysisSection` (average cycle/period length, cycle variation `±X days`, past cycle history)
3. **Aria Chat (`LunaAssistantView.tsx`)**
   - Connected directly to AWS `POST /v1/chat`
   - Empty state with animated breathing Aria orb portrait, personalized greeting, 3 phase/pregnancy starter prompt cards, and visible medical disclaimer
   - Active chat view with formatted markdown bubbles, `"Aria is typing..."` indicator, `"New"` button (clears saved `conversation_id`), History modal sheet, live `429` countdown banner, and `"Try again"` / `"Start fresh & resend"` error recovery
   - Voice Companion full-screen overlay (native SpeechRecognizer / TTS)
4. **Insights (`InsightsView.tsx` + `ArticleCoverArt.tsx`)**
   - Segmented tabs (`For You`, `Periods`, `Nutrition` — or `Pregnancy` when in pregnancy mode) with smooth directional transitions
   - Rich editorial articles from `src/data/articles.ts` with custom cover art, full article reader overlay, and `"Ask Aria about this"` deep-link button
5. **Nutrition (`NutritionView.tsx` + `NutritionAnalyticsView.tsx` + `NutritionBreakdownView.tsx` + `NutritionProgramsView.tsx` + `NutritionSettingsScreens.tsx` + `NutritionPlanProgressScreen.tsx`)**
   - Scrollable date strip, circular calorie gauge (remaining vs exceeded calories), Carbs/Fats/Protein progress bars, Logged Food list with inline delete confirmation
   - Personalized Daily Meal Plan (`src/data/nutritionPrograms.ts`) with check-off logging, recipe breakdown overlay, and local `"Fresh Plan"` rotation
   - Tips of the Day carousel & Curated Nutrition Programs horizontal carousel
   - `"What are you eating?"` bottom sheet with 4 meal slots (`Breakfast`, `Lunch`, `Snacks`, `Dinner`) and 3 flows:
     1. **Scan Meal Photo** → AWS `POST /v1/food`
     2. **Scan Packaged Food / Label** → AWS `POST /v1/food`
     3. **Log Meal Manually** → Name, Calories, optional Protein/Carbs/Fat
6. **Pregnancy Mode (`PregnancyView.tsx` + `PregnancyGrowthExplorer.tsx`)**
   - Available when `trackingMode == "pregnancy"` (replaces/augments period view)
   - Gestational week/day counter, trimester progress, baby size/length milestone explorer, kick counter timer & history (`kickSessions`), and due date calculator

### Secondary Flows & Overlays
- **Onboarding Wizard (`OnboardingFlow.tsx` + `OnboardingWheelPickers.tsx` + `HorizontalRulerPicker.tsx`)**: Goal selection (`Track Periods`, `Get Pregnant`, `Track Pregnancy`), display name, last period date / cycle length / period length wheel pickers, nutrition preferences (diet, height/weight horizontal ruler pickers, activity level, allergies, meals/day, cuisine), and Google Sign-In / guest entry
- **Settings (`SettingsView.tsx`)**: Profile & cycle settings, Light/Dark theme switcher, reminder toggles (local notifications via WorkManager / UNUserNotificationCenter), Nutrition preferences editor, Google account sign-in/out, and `MyReportsView.tsx` (medical reports log)

---

## 5. Exact Domain Logic & Algorithms

### Cycle Prediction (`src/lib/cycleMath.ts`)
Given `lastPeriodStart` (`YYYY-MM-DD`), `cycleLength` (clamped `20..45`, default `28`), `periodLength` (clamped `2..10`, default `5`), and `targetDate`:
```kotlin
val delta = daysBetween(lastPeriodStart, targetDate)
val zeroIndexed = ((delta % safeCycle) + safeCycle) % safeCycle
val dayInCycle = zeroIndexed + 1
val daysUntilNextPeriod = if (dayInCycle == 1) 0 else safeCycle - dayInCycle + 1

val ovulationDay = maxOf(safePeriod + 2, safeCycle - 14)
val fertileWindowStart = maxOf(safePeriod + 1, ovulationDay - 4)
val fertileWindowEnd = minOf(safeCycle - 2, ovulationDay + 1)

val phase = when {
    dayInCycle <= safePeriod -> CyclePhaseId.MENSTRUAL
    dayInCycle < ovulationDay - 1 -> CyclePhaseId.FOLLICULAR
    dayInCycle <= ovulationDay + 1 -> CyclePhaseId.OVULATION
    else -> CyclePhaseId.LUTEAL
}
```
- **Fertility Chance:**
  - `dayInCycle == ovulationDay || dayInCycle == ovulationDay - 1` → `Peak (~75-80%)`
  - `dayInCycle in fertileWindowStart until (ovulationDay - 1)` → `Medium / High (~35-40%)`
  - `dayInCycle == ovulationDay + 1` → `Medium / Moderate (~20-25%)`
  - `dayInCycle in (safePeriod + 1) until fertileWindowStart` → `Low (~5-10%)`
  - Otherwise → `Low (<1%)`
- **Late Period Check:** Expected start = `lastPeriodStart + safeCycle days`. If `today >= expectedStart` and no `DailyLog` with `flow != none` exists between `expectedStart..today`, mark `isLate = true`, `lateDays = daysBetween(expectedStart, today) + 1` (capped at `1..45`).

### Pregnancy Stage Calculation (`src/lib/cycleMath.ts`)
- `effectiveDueDate = dueDate.ifEmpty { lastPeriodStart + 280 days }`
- `daysRemaining = daysBetween(targetDate, effectiveDueDate)`
- `elapsedDays = (280 - daysRemaining).coerceIn(7, 294)`
- `gestationalWeek = (elapsedDays / 7).coerceIn(1, 42)`
- `gestationalDay = elapsedDays % 7`
- `trimester = when { week <= 13 -> 1; week <= 27 -> 2; else -> 3 }`

### Macro Targets (`src/data/nutritionPrograms.ts`)
Port `calculateMacroTargets(prefs)` (Mifflin-St Jeor female BMR + activity multiplier + wellness goal adjustment + diet macro split) and `buildPersonalizedDailyMealPlan(...)` directly from `src/data/nutritionPrograms.ts`.

---

## 6. AWS Production Backend Contract

Full reference: `public/assets/aistudio/android-integration-guide_70dc85fd.md` and `src/lib/periodBackendApi.ts`.

### Base URL & Identity Header
- **Base URL:** `https://0sez8z2d1a.execute-api.us-east-1.amazonaws.com/v1` (single constant / BuildConfig)
- **Timeout:** `35 seconds` for connect, read, and call
- **Open Mode (now):** `X-User-Id: <persisted per-install UUID, [A-Za-z0-9_-], max 64 chars>`
- **Firebase Mode (production switch):** `Authorization: Bearer <Firebase ID token from namcloudbackup>`
  - Fetch with `getIdToken(forceRefresh = false)`; on `401`, retry **once** with `getIdToken(forceRefresh = true)`, then prompt re-sign-in if still `401`.

### `POST /v1/chat`
- **Request:** `{ "message": "string (1..2000)", "conversation_id": "string? (omit for new chat)" }`
- **Response (`200`):** `{ "conversation_id": "c_...", "message_id": "m_...", "reply": "...", "request_id": "..." }`
- **Behavior:** Non-streaming JSON. Persist `conversation_id` locally across launches; clear it on **"New chat"** or **`404`**. Server remembers last 10 messages and expires conversations after 90 days.
- **Errors:**
  - `401` → refresh token once (Firebase mode) / sign in again
  - `404` → clear saved `conversation_id`, show friendly expired-chat notice with `"Start fresh & resend"` button
  - `422` → show server `error` message
  - `429` → parse `Retry-After` header (default 60s), disable Send with live countdown, **never auto-retry**
  - `503` → `"Aria is temporarily unavailable. Nothing was lost — please try again."` + Try again button
  - `500` → show `ref <request_id>` when present

### `POST /v1/food`
- **Request:** `{ "image_base64": "<raw base64, no data: prefix>", "media_type": "image/jpeg|image/png|image/webp", "note": "string? (<= 200 chars)" }`
- **Client Pre-Processing:** Resize long edge `<= 1280px`, encode JPEG quality `80`, reject/re-compress if base64 > `5,000,000` chars (~3.5 MB decoded).
- **Response (`200`):**
  ```json
  {
    "food_detected": true,
    "items": [{ "name": "...", "portion": "...", "calories_low": 220, "calories_best": 280, "calories_high": 340 }],
    "total": { "low": 510, "best": 680, "high": 880 },
    "confidence": "low" | "medium" | "high",
    "notes": "...",
    "disclaimer": "...",
    "request_id": "..."
  }
  ```
- **UI Rules:**
  - Lead with calorie range: `About {total.best} kcal` + `Range: {total.low}–{total.high} kcal`
  - Wrap long item names/portions cleanly (up to 80 chars, no single-line truncation)
  - Show `confidence` badge; when `"low"`, suggest adding a portion/ingredient note and re-scanning
  - When `food_detected == false`, show `"I couldn't see any food in this photo"` + `notes` + `"Try Another Photo"` (never show `0 kcal` or Save button)
  - Always display `disclaimer`
  - On `429`, show a **food-specific** limit message with `Retry-After` countdown (never display the server's `"messages"` text)
  - Treat `413` **or** `500` without `request_id` as photo too large

---

## 7. Firebase Auth & Firestore Data Schema

Deploy `firestore.rules` (included in repo root) to Firebase project **`namcloudbackup`**. All documents are strictly scoped under `/users/{uid}` (owner-only read/write, verified email).

| Firestore Path | Key Fields |
|---|---|
| `users/{uid}` | `userId`, `displayName`, `trackingMode` (`cycle`\|`pregnancy`), `lastPeriodStart`, `cycleLength` (20..45), `periodLength` (2..10), `dueDate`, `calorieGoal` (1000..4500), `ironGoalMg`, `folateGoalMcg`, `magnesiumGoalMg`, `waterGoalMl`, `dietaryPreference`, `createdAt`, `updatedAt` |
| `users/{uid}/dailyLogs/{YYYY-MM-DD}` | `userId`, `date`, `flow` (`none`\|`spotting`\|`light`\|`medium`\|`heavy`), `symptoms` (max 12), `mood`, `energy` (1..5), `sleepHours`, `waterMl`, `notes`, `createdAt`, `updatedAt` |
| `users/{uid}/meals/{mealId}` | `userId`, `date`, `mealType` (`breakfast`\|`lunch`\|`dinner`\|`snack`), `name`, `calories` (0..4000), `proteinG`, `carbsG`, `fatG`, `ironMg`, `folateMcg`, `magnesiumMg`, `calciumMg`, `cycleNote`, `createdAt`, `updatedAt` |
| `users/{uid}/kickSessions/{sessionId}` | `userId`, `date`, `gestationalWeek` (1..42), `kickCount` (1..100), `durationMinutes`, `notes`, `createdAt` |
| `users/{uid}/lunaMessages/{messageId}` | `userId`, `role` (`user`\|`assistant`), `content` (1..4000), `phaseContext`, `createdAt` |

### Platform Setup Checklist for `namcloudbackup`
- **Android:** Place `google-services.json` (`com.eyeserv.period.tracker`) in `composeApp/google-services.json` + add debug & release SHA-1 fingerprints in Firebase Console.
- **iOS:** Register iOS app (`com.eyeserv.period.tracker`), download `GoogleService-Info.plist` into `iosApp/iosApp/`, configure URL scheme for Google Sign-In, and enable **Sign in with Apple** in Firebase Auth & Xcode capabilities.

---

## 8. Reference Files in This Repository

Use these existing files as the source of truth when porting each module to Kotlin/CMP:
- **Models:** `src/types.ts`
- **Cycle & Pregnancy Math:** `src/lib/cycleMath.ts`
- **AWS Client & Error Mapping:** `src/lib/periodBackendApi.ts` + `public/assets/aistudio/android-integration-guide_70dc85fd.md`
- **Nutrition Programs & Macro Formula:** `src/data/nutritionPrograms.ts`
- **Editorial Articles Catalog:** `src/data/articles.ts`
- **Visual Design Tokens & Animations:** `src/index.css`
- **Firestore Security Rules:** `firestore.rules`
- **Screens:** `src/components/*.tsx` (27 modular screens/components)
