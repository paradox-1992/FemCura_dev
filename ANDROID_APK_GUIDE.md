# Building the FemCura Android APK (GitHub + Capacitor + Android Studio)

This repository is pre-configured for **Capacitor** (`com.eyeserv.period.tracker` / `FemCura`) and connected to the company **AWS production backend** for Aria chat (`/v1/chat`) and food photo calorie estimation (`/v1/food`).

Inside the Android APK, requests go **directly to AWS** over native `CapacitorHttp` (zero CORS restrictions and no AI Studio server dependency). In web browsers, requests pass through the built-in Express proxy (`/api/backend/*`) so AWS API Gateway CORS does not block browser requests.

## Prerequisites
- **Node.js 20+**
- **Android Studio** (with Android SDK & JDK 17+)

## Step-by-Step Instructions

### 1. Clone from GitHub & Install Dependencies
```bash
git clone <your-github-repo-url>
cd <your-repo-folder>
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android
```

### 2. Configure Backend & Auth Mode (`.env`)
By default, FemCura points to the live AWS backend in **Open Mode** (sending a stable per-install `X-User-Id` UUID header):
```env
VITE_BACKEND_BASE_URL="https://0sez8z2d1a.execute-api.us-east-1.amazonaws.com/v1"
VITE_BACKEND_AUTH_MODE="open"
```

When switching to **Production Firebase Mode** (after the backend switches from Open Mode to Firebase Auth verification):
1. Set `VITE_BACKEND_AUTH_MODE="firebase"` in `.env` before running `npm run build`.
2. FemCura will automatically attach `Authorization: Bearer <Firebase ID token>` and refresh expired tokens once on `401`.
3. Update `firebase-applet-config.json` (web SDK config) and `android/app/google-services.json` (Android SDK config) to use the company Firebase project **`namcloudbackup`** so issued ID tokens match the AWS backend verifier.

> **Note for static web hosting (without `server.ts`):** If you host the web `dist/` bundle statically without Node/Express, ask the backend team to enable CORS headers on AWS API Gateway (`OPTIONS` + `Access-Control-Allow-Origin` + `X-User-Id, Authorization, Content-Type`) and set `VITE_BACKEND_DIRECT="true"`. Android APKs do not need CORS.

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
2. In **Firebase Console** (project **`namcloudbackup`** for production):
   - Go to **Project Settings → Add app → Android** with package name `com.eyeserv.period.tracker`.
   - Add your Android debug/release **SHA-1 fingerprint** (in Android Studio: Gradle → `android/app/Tasks/android/signingReport`).
   - Download `google-services.json` and place it at `android/app/google-services.json`.
3. Under **Authentication → Sign-in method**, ensure **Google** is enabled, then rebuild the APK in Android Studio.
