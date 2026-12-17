# FemCura — Android Studio Project (Jetpack Compose)

FemCura period + pregnancy tracker app ki UI, approved design board ki **exact replica**:
same colors, same font sizes, same buttons/icons, same placement. Kuch change nahi kiya gaya.

- **App name:** FemCura · **Premium:** FemCura+ · **Tagline:** Care for every cycle.
- **AI assistant:** Aria (your FemCura companion)
- **Package:** `com.femcura.app` · **minSdk 24** · **target/compileSdk 35**
- **Default theme:** Light (white), Dark + System bhi Settings > App Theme se milta hai.

## Android Studio mein kesy kholen / run karen

1. `femcura-android.zip` unzip karen.
2. Android Studio kholen → **Open** → unzip wala `femcura-android` folder select karen.
3. Pehli dafa **Gradle Sync** hoga — internet chahiye, dependencies download hongi
   (Compose BOM 2024.09.02, Kotlin 2.0.20, AGP 8.5.2, Gradle 8.9).
   Agar Android Studio Gradle Wrapper banane ka kahe to **OK** kar dein
   (wrapper jar is package mein shamil nahi hai; Studio khud bana lega).
4. Emulator ya real phone select karke **Run ▶** dabayen.
5. App Splash se shuru hogi → Welcome → Onboarding → Paywall → Home.
   Neeche floating pill tab bar hai: Home, Periods, Nutrition, Chat AI, Insights.

### Fonts note (ek chhota step)
Fonts downloadable Google Fonts se ate hain: **Plus Jakarta Sans** (body/UI) +
**DM Serif Display** (headings). Agar pehli run par font system wala dikhe to
Android Studio mein `res/font` par right-click → **New > Font resource file** →
"Downloadable fonts" wizard se certificates generate kar lein
(`res/values/font_certs.xml` update ho jayega). Us ke baad asal fonts load honge.
Tab tak app fallback font par chalti rahegi, crash nahi hogi.

## Project structure

```
app/src/main/java/com/femcura/app/
  MainActivity.kt              entry point, theme state (Light default)
  navigation/
    Routes.kt                  tamam 52 routes
    FemCuraNav.kt              NavHost + floating pill tab bar
  ui/theme/
    Color.kt                   brand gradient #8357E8 -> #EA5C36, light/dark, phase colors
    Type.kt                    Plus Jakarta Sans + DM Serif Display, board type scale
    Theme.kt                   FemCuraTheme (Light default / Dark / System)
  ui/components/
    Components.kt              GradientButton, cards, headers, rows, chips, ArticleCard...
    Charts.kt                  CycleRing, ProgressRing, MacroBar, FloatingPillTabBar, AriaOrb
  screens/
    OnboardingScreens.kt       Splash, Welcome, Goal, Age, calendars, Paywalls, Exit survey
    MainScreens.kt             Home, Periods, Calendar, Edit Period Dates
    NutritionChatInsights.kt   Nutrition onboarding + tab, Chat, Voice call, Insights
    SettingsScreens.kt         Settings + 9 sub-screens + mode sheets
    SubScreens.kt              Log Symptoms, Article, Search, Login, Add Food, Pregnancy...
  data/DummyData.kt            board wala dummy data (Dec 2026, Luteal Day 23...)
app/src/main/res/
  mipmap-*/                    final Feather Crescent launcher icon, tamam densities
  drawable-nodpi/img_*.webp    AI-generated FemCura images (neeche list)
  values/                      strings, colors, themes, font certs
```

## Screens (52 routes, koi dead button nahi)

Onboarding (12): Splash, Welcome, Goal, Age, Last Period, Period Length,
Cycle Length, Creating Plan, Notification Permission, FemCura+ Paywall,
Wellness Paywall, Exit Survey.
Main tabs (5): Home, Periods, Nutrition, Chat AI, Insights.
Main flow: Calendar, Edit Period Dates, Log Symptoms, Cycle Analysis,
Log Previous Cycle, Notifications, Search.
Nutrition: Onboarding (7 steps + plan), Add Food, Meal Plan, Macros, Logged Food.
Chat: Aria Intro, Chat, Voice Call, Chat History.
Insights: Article Detail, Category See-All, Tip Detail.
Settings: Settings, Edit Profile, Restore Purchases, My Reports,
Periods/General/Nutrition Settings, App Theme, Reminders, Rate Us,
Language, Privacy Policy, Terms, About, Health Connect, Pregnancy Home, Login/Signup.

## Images — AI-generated, FemCura ki apni (publish-safe)

Board ki mockup stock images copy **nahi** ki gayin. Ye 16 images AI se nayi
banayi gayi hain, ek hi soft violet-coral style mein, bina text ke.
Ye FemCura ki apni images hain — publish karne mein licensing ka masla nahi.

| File | Kahan use hai |
|---|---|
| img_onboarding_hero | Welcome hero |
| img_paywall_wellness | Wellness Paywall |
| img_wellness_plan | Wellness Paywall programs |
| img_daily_tip | Home tip card, Tip Detail |
| img_article_period | Article cards (Periods) |
| img_article_nutrition | Article cards (Nutrition), Meal Plan card |
| img_article_pregnancy | Article cards (Pregnancy) |
| img_article_sleep | Article cards (Wellness/Sleep) |
| img_meal_breakfast / lunch / dinner | Meal Plan, meals |
| img_pregnancy_home | Pregnancy Home |
| img_aria_avatar | Aria intro avatar |
| img_profile_avatar | Settings + Edit Profile (Ayesha Khan) |
| img_insights_cycle | Article (Fertility), Health Connect |
| img_insights_mind | Article (Health) |

App icon final **Feather Crescent** hai (exact approved artwork),
mdpi 48 / hdpi 72 / xhdpi 96 / xxhdpi 144 / xxxhdpi 192 + round +
adaptive icon + Play Store 512×512 (`app/src/main/ic_launcher-playstore.png`).

## Design locks (change na karen)

- Gradient: `#8357E8 -> #C44B8F -> #EA5C36`, buttons 56dp pill, white text.
- Screen padding 20dp, card radius 22dp, section gap 24dp.
- Titles max 2 lines + ellipsis; article image frames uniform.
- Prices: Yearly Rs458.33/mo (Rs5,500/year, 3 days free),
  Monthly Rs1,400/mo, 6 Months 1 week free then Rs5,500.
- Dummy data board wala hai: 16 Dec 2026, Luteal Day 23, last period 24 Nov,
  cycle 28 days, next period 22 Dec, ovulation 5 Jan, fertile 31 Dec–6 Jan,
  nutrition 1650 kcal, profile Ayesha Khan.

## Developer ke liye next steps

Ye UI project hai — functionality dummy data par hai. Asal app ke liye:
database (Room), auth, notifications (WorkManager), payments (Play Billing),
Aria AI backend, Health Connect API — ye sab isi UI ke neeche lagega,
UI change kiye baghair.
