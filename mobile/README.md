# SPS Academic — Mobile Application (`com.bhavik.sps`)

Official Android mobile application for the **Student Project Management System**, built with **React Native**, **TypeScript**, **Expo SDK 58**, and **React Navigation**. Connects directly over HTTPS to the existing production REST API and MongoDB database without duplicating backend logic or creating a separate database.

---

## 1. Project Overview

**SPS Academic** converts the web platform (`https://student-project-system-beta.vercel.app/`) into a native Android experience tailored for **Administrators**, **Faculty Guides**, and **Students**.

### Core Capabilities
- **Authentication & Security**: Email/password sign-in, Student self-registration with dynamic academic options (`GET /api/v1/auth/academic-options`), 6-digit email OTP verification & resend cooldown, forgot/reset password, and encrypted JWT credential storage via Android Keystore / `EncryptedSharedPreferences` (`expo-secure-store`).
- **Role-Based Access Control (RBAC)**:
  - **Admin (`admin`)**: Institutional dashboard, project CRUD, archive/restore, student & guide allocation, project types/classifications, user management, staff directory, analytics & grade distribution, audit logs, system settings, and database backups.
  - **Faculty (`faculty`)**: Faculty dashboard, assigned project tracking, progress & status updates, evaluation reviews, milestone management, student & staff directories, meeting scheduling/editing, and resource access.
  - **Student (`student`)**: Student dashboard, assigned project details, milestone progress, file/link attachments, meeting schedule & attendance confirmation, academic resource downloads, and profile/theme preferences.
- **Native File Handling**: Authenticated downloads with progress indicator and Android share/open sheet (`expo-file-system` + `expo-sharing`), device document picking (`expo-document-picker`), and avatar photo upload (`expo-image-picker`).
- **Notifications & Network Resilience**: Foreground notification polling, unread badges, mark-read/delete/clear-all actions, local notification alerts (`expo-notifications`), offline detection banner (`@react-native-community/netinfo`), cold-start tolerant timeouts, and friendly error handling (401, 403, 404, 422, 429, 500+, offline).

---

## 2. Mobile Architecture

```text
SPS Academic Mobile App (React Native + TypeScript)
        │  Authorization: Bearer <JWT> (HTTPS)
        ▼
Centralized Axios Client (mobile/src/services/api.ts)
        │  https://student-project-system-py2b.onrender.com/api/v1
        ▼
Existing Express.js REST API (backend/)
        │
        ▼
Existing MongoDB Atlas Database
```

- **No direct database access** from the mobile app.
- **No hardcoded `localhost` or `127.0.0.1` URLs** anywhere in the mobile source.
- **No secrets or admin credentials** bundled inside the mobile binary.

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| Framework | React Native (`0.88.1`) + Expo SDK (`~58.1.1`) + TypeScript (`~6.0.3`) |
| Navigation | React Navigation v7 (`native-stack`, `bottom-tabs`) |
| HTTP Client | Axios (`1.x`) with request/response interceptors |
| Secure Storage | `expo-secure-store` (JWT & user session) + `AsyncStorage` (UI theme preference) |
| Native Modules | `expo-file-system`, `expo-sharing`, `expo-document-picker`, `expo-image-picker`, `expo-notifications`, `expo-splash-screen`, `@react-native-community/netinfo` |
| Icons | `lucide-react-native` + `react-native-svg` |
| Testing | Jest + `jest-expo` + `@testing-library/react-native` |

---

## 4. Folder Structure

```text
mobile/
├── android/                     # Native Android Gradle project (generated via expo prebuild)
├── assets/                      # Brand launcher icons, adaptive icons, and splash assets
├── __tests__/                   # Automated Jest unit & integration tests
├── src/
│   ├── components/              # Reusable UI kit (AppHeader, ScreenContainer, Cards, Modals, Pickers)
│   ├── config/                  # Centralized env/API URLs, RBAC permission matrix, Light/Dark theme tokens
│   ├── context/                 # AuthContext, ThemeContext, NotificationContext, NetworkContext
│   ├── navigation/              # AuthStack, MainTabs, Role-guarded AppStack, Deep Linking
│   ├── screens/                 # Auth, Dashboard, Projects, Timelines, Meetings, Resources, People, Admin, Profile, Help
│   ├── services/                # Modular REST API clients matching backend /api/v1 routes
│   ├── types/                   # Strict TypeScript interfaces for all API & DB entities
│   └── utils/                   # SecureStore wrapper, error normalizer, date/URL formatters
├── app.config.ts                # Expo & Android API 36 native configuration
├── eas.json                     # EAS Build profiles (development, preview APK, production AAB)
├── jest.config.js               # Jest configuration
├── package.json                 # Dependencies & scripts
├── PLAY_STORE_READINESS.md      # Google Play Console submission checklist & Data Safety details
└── README.md                    # This documentation
```

---

## 5. Environment Variables & API Configuration

Create `mobile/.env` from `mobile/.env.example`:

```env
EXPO_PUBLIC_API_URL=https://student-project-system-py2b.onrender.com/api/v1
```

Centralized in `mobile/src/config/env.ts`:
- `API_BASE_URL`: Defaults to `https://student-project-system-py2b.onrender.com/api/v1` and appends `/api/v1` automatically if omitted.
- `API_TIMEOUT_MS`: `45000` (45 seconds to accommodate Render cloud cold starts).

---

## 6. Authentication Flow & Session Persistence

1. User signs in via `POST /api/v1/auth/login` (or completes Student Registration `POST /api/v1/auth/register` -> 6-digit OTP via `POST /api/v1/auth/verify-otp`).
2. JWT token + user profile + role + timestamp are encrypted and stored using `expo-secure-store`.
3. On app launch or foreground resume, `AuthContext` validates JWT `exp` and `24h` session TTL, restores state, and syncs latest profile via `GET /api/v1/auth/profile`.
4. Every protected request attaches `Authorization: Bearer <token>`.
5. Any expired JWT or `401 Unauthorized` response clears `SecureStore` credentials and returns the user to the Login screen.

---

## 7. Role & Permission System

Frontend route/action guards live in `mobile/src/config/roles.ts` and `mobile/src/navigation/AppNavigator.tsx`, while the **existing Express backend** (`authMiddleware` + `roleMiddleware` + `adminGuard`) remains the authoritative enforcement layer:

- `admin`: Access to all modules, including User Management (`/api/v1/users`), Staff CRUD (`/api/v1/staff`), Project CRUD & Allocations (`/api/v1/projects`), Project Types (`/api/v1/projects/types`), Analytics (`/api/v1/analytics/*`), Audit Logs (`/api/v1/auditlogs`), System Settings (`/api/v1/settings`), and Backups (`/api/v1/admin/backups`).
- `faculty`: Faculty dashboard, assigned projects, progress/status updates, evaluation reviews, milestone edits, student/staff directory read access, meeting scheduling/editing, and resource browsing/downloads.
- `student`: Student dashboard, assigned project details, milestone progress, project link attachments, meeting list & attendance confirmation, resource downloads, and profile/settings.

---

## 8. Android Setup Prerequisites (for Local Builds)

To compile the signed `.aab` locally on Windows:
1. Install **JDK 17** (recommended for Android Gradle Plugin) and set `JAVA_HOME`.
2. Install **Android Studio** with **Android SDK Platform 36**, **Android SDK Build-Tools 36.0.0**, and **Android SDK Platform-Tools**.
3. Set `ANDROID_HOME` (e.g., `C:\Users\<user>\AppData\Local\Android\Sdk`) and add `platform-tools` to `PATH`.

Alternatively, use **Expo EAS Build** (`eas build --platform android --profile production`) to generate the signed `.aab` in the cloud without requiring a local Android SDK.

---

## 9. Development, Testing & Production Commands

```bash
cd mobile

# Install dependencies
npm install

# Run TypeScript type checking
npm run typecheck

# Run automated Jest test suite
npm test

# Start Metro dev server
npm start

# Run on connected Android device / emulator
npm run android
```

---

## 10. Signed Android App Bundle (`.aab`) Generation

### Option A: Local Gradle Release Build

1. Generate a production upload keystore (do **not** commit `.keystore` or passwords to Git):
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore sps-release.keystore -alias sps-key -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Place `sps-release.keystore` in `mobile/android/app/` and configure signing properties in `mobile/android/gradle.properties` (or via environment variables):
   ```properties
   SPS_UPLOAD_STORE_FILE=sps-release.keystore
   SPS_UPLOAD_KEY_ALIAS=sps-key
   SPS_UPLOAD_STORE_PASSWORD=YOUR_STORE_PASSWORD
   SPS_UPLOAD_KEY_PASSWORD=YOUR_KEY_PASSWORD
   ```
3. Build the signed release App Bundle:
   ```bash
   cd mobile/android
   ./gradlew bundleRelease
   ```
   Output `.aab` path:
   `mobile/android/app/build/outputs/bundle/release/app-release.aab`

### Option B: Cloud EAS Build (Recommended if Android SDK is not installed locally)

```bash
cd mobile
npx eas-cli login
npx eas-cli build --platform android --profile production
```
EAS automatically manages or prompts for your Android keystore and outputs a Play Store-ready signed `.aab`.

---

## 11. Google Play Console Deployment Steps

1. Create app **SPS Academic** (`com.bhavik.sps`) in Google Play Console.
2. Complete Store Listing, App Icon (`512x512`), Feature Graphic (`1024x500`), and Phone Screenshots (see `PLAY_STORE_READINESS.md`).
3. Complete **Data Safety**, **Content Rating**, **Target Audience**, and **App Access** (provide reviewer test credentials).
4. Upload `app-release.aab` to **Internal Testing** track first, verify login/OTP/projects/downloads on real devices, then promote to **Production**.

---

## 12. Known Limitations & Backend Notes

1. **Render Free-Tier Cold Start**: The production backend on Render may take 25–40 seconds to wake after inactivity; the mobile client configures a 45s timeout and automatic retry for `GET` requests.
2. **Backend Stateless JWT**: The backend does not expose a `/auth/refresh-token` endpoint; tokens expire after 24 hours (`1d`), after which the user is safely signed out to re-authenticate.
3. **Ephemeral Server Uploads**: On serverless/ephemeral backend hosts, locally uploaded files not stored on persistent object storage trigger the backend's built-in text summary fallback on `/resources/:id/download`.
4. **Push Notifications**: Remote FCM push tokens are not persisted on the current Express backend; instead, the mobile app uses authenticated polling + native Android local notifications (`expo-notifications`) while active.
