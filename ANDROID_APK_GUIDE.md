# Building the FemCura Android APK (GitHub + Capacitor + Android Studio)

This repository is pre-configured for **Capacitor** (`com.femcura.app` / `FemCura`) with CORS support on the Express API and `VITE_API_BASE_URL` support so Aria AI chat and meal scanning work inside the Android APK.

## Prerequisites
- **Node.js 20+**
- **Android Studio** (with Android SDK & JDK 17+)
- **Published FemCura backend URL** (publish the app in AI Studio first so `/api/luna/chat`, `/api/nutrition/analyze-meal`, and `/api/nutrition/meal-plan` stay live for the APK)

## Step-by-Step Instructions

### 1. Clone from GitHub & Install Dependencies
```bash
git clone <your-github-repo-url>
cd <your-repo-folder>
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android
```

### 2. Live Backend URL (Already Configured)
Packaged Capacitor APK builds automatically connect to your published FemCura backend at `https://femcura.ai.studio` for Aria AI chat, meal photo scanning, and AI meal plans.
If you ever want to point a build at a different server, create a `.env` file in the project root:
```env
VITE_API_BASE_URL="https://femcura.ai.studio"
```

### 3. Build the Web Bundle & Create the Android Project
```bash
npm run build
npx cap add android
npx cap sync android
```

### 4. Set the FemCura App Icon
Your Feather Crescent Play Store icon is already included at:
`public/assets/aistudio/ic_launcher-playstore_8771e0ca.png`

In Android Studio:
1. Run `npx cap open android`.
2. Right-click `app/src/main/res` → **New → Image Asset**.
3. Choose **Launcher Icons (Adaptive and Legacy)**, select `ic_launcher-playstore_8771e0ca.png` as the source image, and click **Finish**.

### 5. Build Your APK in Android Studio
- **Debug APK (for testing on your phone):**
  In Android Studio, go to **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
  Output: `android/app/build/outputs/apk/debug/app-debug.apk`
- **Release APK / Play Store AAB:**
  Go to **Build → Generate Signed Bundle / APK**, choose **APK** or **Android App Bundle**, create/select your keystore, and build.

### 6. Enable Native Google Sign-In inside the Android APK
Google blocks browser popups inside Android WebViews (`403 disallowed_useragent`), so FemCura automatically uses native Google Sign-In when running inside a Capacitor APK:

1. Install the native Firebase Auth plugin in your local project:
   ```bash
   npm install @capacitor-firebase/authentication
   npx cap sync android
   ```
2. In **Firebase Console** (project `prefab-cycling-fc43l` or your own Firebase project):
   - Go to **Project Settings → Add app → Android** with package name `com.femcura.app`.
   - Add your Android debug/release **SHA-1 fingerprint** (in Android Studio: Gradle → `android/app/Tasks/android/signingReport`).
   - Download `google-services.json` and place it at `android/app/google-services.json`.
3. Under **Authentication → Sign-in method**, ensure **Google** is enabled, then rebuild the APK in Android Studio.
