# Google Play Store Compliance & Security Report — SPS Academic

**Package ID:** `com.bhavik.sps`  
**App Name:** SPS Academic (`versionName: 1.0.0`, `versionCode: 1`)  
**Existing Build Audited:** `application-81ca08c1-bcdf-4de7-acfe-e27c0186e306.aab` (`70,019,173` bytes / `66.78 MB`, modified `2026-12-26 00:45:15`)  
**Audit Date:** December 26, 2026  
**Framework:** React Native `0.88.2` + Expo SDK `~58.1.5` + TypeScript `~6.0.3` (native Android build via EAS; **not** Flutter and **not** a WebView wrapper).

---

## 1. Existing Android Build (`.aab`) Validation Summary

| Check | Status | Verified Finding |
| :--- | :--- | :--- |
| File validity | **PASS** | Valid ZIP/AAB (`1,165` entries), contains `BundleConfig.pb`, `base/dex/classes.dex`, `base/assets/index.android.bundle`, `base/manifest/AndroidManifest.xml`. |
| Package ID | **PASS** | `com.bhavik.sps` (verified in both `mobile/app.config.ts` and compiled manifest). |
| App name & version | **PASS** | `SPS Academic`, `version: 1.0.0`, `versionCode: 1`. |
| Signing | **PASS** | Signed release bundle (`META-INF/33F40153.SF`, `META-INF/33F40153.RSA`, `META-INF/MANIFEST.MF`). Keystore not altered or exposed. |
| Native ABIs | **PASS** | `arm64-v8a`, `armeabi-v7a`, `x86`, `x86_64` (full 64-bit compliance). |
| Android SDK targets | **PASS** | `compileSdkVersion: 37`, `targetSdkVersion: 36` (Android 16), `minSdkVersion: 24` (Android 7.0+). |
| Release optimization | **PASS** | `enableProguardInReleaseBuilds: true`, `enableShrinkResourcesInReleaseBuilds: true`, Reanimated & TurboModule ProGuard keep rules set. |
| Cleartext HTTP disabled | **PASS** | `usesCleartextTraffic: false`; production API URL is HTTPS (`https://student-project-system-py2b.onrender.com/api/v1`). |
| Deep link / App Links | **PASS** | `https://student-project-system-beta.vercel.app/reset-password` with `autoVerify: true`. |
| EAS configuration | **PASS** | `mobile/eas.json` has `production` profile with `android.buildType: "app-bundle"` and `EXPO_PUBLIC_API_URL` configured; `appVersionSource: "local"`; project ID `fb65e6ca-9f26-4c3b-b513-50b08d940154` under `erbhaviiks-team`. |
| Keystore / Signing integrity | **UNCHANGED** | No APK/AAB regenerated, no keystore reset, no package ID changed. |

---

## 2. Permissions Audit (Declared vs. Merged `.aab` Manifest)

### Explicitly Declared in `mobile/app.config.ts`
- `android.permission.INTERNET` — HTTPS API communication (required)
- `android.permission.ACCESS_NETWORK_STATE` — Offline connectivity feedback (required)
- `android.permission.POST_NOTIFICATIONS` — Android 13+ local academic alerts (runtime prompt)

### Explicitly Blocked in `mobile/app.config.ts` (Updated Source)
- `android.permission.READ_EXTERNAL_STORAGE`
- `android.permission.WRITE_EXTERNAL_STORAGE`
- `android.permission.RECORD_AUDIO`
- `android.permission.CAMERA` *(newly added; unused `expo-image-picker` also uninstalled from `mobile/package.json`)*
- `android.permission.SYSTEM_ALERT_WINDOW` *(newly added; blocks Expo default base-manifest entry in release builds)*

*Note: The existing compiled `.aab` (`application-81ca08c1-bcdf-4de7-acfe-e27c0186e306.aab`) predates these source updates and was intentionally not regenerated per instructions. Rebuilding the `.aab` will apply these blocks plus the monochrome notification small icon.*

### Additional Permissions Present in Merged `.aab` Manifest (Transitive Dependencies)
Inspection of `base/manifest/AndroidManifest.xml` inside `application-81ca08c1-bcdf-4de7-acfe-e27c0186e306.aab` revealed **14 total permissions**:

| Permission | Likely Source | Policy / Review Impact | Recommendation |
| :--- | :--- | :--- | :--- |
| `INTERNET`, `ACCESS_NETWORK_STATE`, `POST_NOTIFICATIONS` | `app.config.ts` | Expected & justified. | Keep. |
| `ACCESS_WIFI_STATE` | `@react-native-community/netinfo` | Normal permission; benign. | Keep. |
| `VIBRATE`, `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED`, `BIND_JOB_SERVICE`, `READ_APP_BADGE` | `expo-notifications` / AndroidX WorkManager | Normal/library permissions for local notification scheduling & badge support. | Keep (note in internal review). |
| `USE_BIOMETRIC`, `USE_FINGERPRINT` | `expo-secure-store` (or AndroidX biometric transitive dep) | Normal permission; unused unless biometric auth enabled. | Safe to keep or audit. |
| **`CAMERA`** | `expo-image-picker` | **Sensitive runtime permission.** Play reviewers may ask why Camera is requested if only gallery picking is used. | Verify whether camera capture is used in avatar upload; if gallery-only, add `android.permission.CAMERA` to `blockedPermissions` before a future build. |
| **`SYSTEM_ALERT_WINDOW`** | React Native core library manifest | **High-scrutiny permission** (`Display over other apps`). Normally used only for dev overlays, **not** needed in release builds. | Add `android.permission.SYSTEM_ALERT_WINDOW` to `blockedPermissions` (or confirm it is stripped/not requested at runtime) before next release build. |
| **`DUMP`** | AndroidX/library manifest entry (signature/privileged) | Not grantable to normal third-party apps on Android, harmless unless flagged, still worth confirming origin. | Confirm during Play Console pre-launch report. |

*Good news:* Legacy broad storage permissions (`READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`), `RECORD_AUDIO`, `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `ACCESS_FINE_LOCATION`, `READ_CONTACTS`, and `REQUEST_INSTALL_PACKAGES` are **absent**.

---

## 3. Compliance Findings by Area

### A. Privacy Policy & Contact Consistency — **Fixed in Source (Pending Redeploy)**
All discrepancies previously identified in live web, backend, and mobile source files have been resolved using **email-only support (`er.bhavik5202@gmail.com`)**:
1. **Faculty Directory Description (`PrivacyPolicy.jsx`):** Corrected to match both `backend/routes/staff.route.js` and `mobile/src/config/roles.ts` (Faculty have read-only Student Directory access and no Staff Directory access).
2. **Phone Numbers Removed Everywhere:** All dummy `1234567890` references and unpublished personal phone references were removed across `backend/controllers/help.controller.js`, `frontend/src/components/pages/public/{PrivacyPolicy,ContactUs,AboutUs,TermsAndConditions,Landing}.jsx`, `frontend/src/components/pages/help/HelpCenter.jsx`, `frontend/src/utils/constants.js`, `mobile/src/config/env.ts`, and `mobile/src/screens/profile/ProfileAndHelpScreens.tsx`.
3. **Full Disclosures Added:** `PrivacyPolicy.jsx` and `ProfileAndHelpScreens.tsx` now accurately name **MongoDB Atlas**, **Render**, **Vercel**, **Brevo/Resend/SMTP**, `expo-secure-store`, `expo-document-picker`, zero ads/analytics, hard deletion + SHA-256 audit redaction, target audience 16+, and Last Updated date (`December 26, 2026`).

### B. Account Deletion Security & Completeness — **Verified & Hardened**
- Real permanent **hard deletion** (not soft delete) implemented in `backend/services/accountDeletion.service.js` and `backend/utils/cascadeCleanup.js`.
- Accessible both **in-app** (`Profile → Delete Account`) and on the **web without installing the app** (`https://student-project-system-beta.vercel.app/delete-account`).
- Legacy `DELETE /api/v1/auth/account` (`backend/routes/auth.route.js`, `backend/controllers/auth.controller.js`) was hardened to require `password` + `confirmationText === 'DELETE'` and route through `requestAuthenticatedDeletion` (preventing single-call unverified wipes).
- Production `bypassOTP` hole closed in `auth.controller.js:173` (`NODE_ENV === 'test' && Boolean(req.body.bypassOTP)`).

### C. Backend Security Hardening — **Implemented in Source (Pending Render Redeploy)**
1. **CORS Tightened (`backend/server.js`, `backend/config/validateEnv.js`):** Removed unconditional `callback(null, true)` fallback; production defaults to `https://student-project-system-beta.vercel.app` and rejects unlisted browser origins while keeping `!origin` native mobile clients working. *Verify `CORS_ORIGIN` on Render includes all required frontend domains before deploying.*
2. **SMTP TLS Validation Enabled (`backend/utils/email.js`):** `rejectUnauthorized` now defaults to `true` (opt-out only via `SMTP_ALLOW_SELF_SIGNED=true`).
3. **Auth Rate Limiting (`backend/routes/auth.route.js`):** Added dedicated rate limiters (`30/15m` for auth endpoints, `15/15m` for public deletion endpoints; `10000` in test mode).
4. **Upload Hygiene (`backend/utils/upload.js`, `backend/controllers/resource.controller.js`, `backend/server.js`):** UUID filenames with sanitized extensions, normalized `/uploads/<filename>` URLs, `resolveSafeUploadPath` path-traversal guard, explicit `404` JSON when local files are missing (no more fake `text/plain` `.pdf`), `dotfiles: 'deny'`, and `X-Content-Type-Options: nosniff`.
5. **Remaining Architectural Items (Deferred to Avoid Breaking Existing Clients):** Persistent object storage (S3/R2/Cloudinary or Render Persistent Disk) for `/uploads`, gating static `/uploads` behind auth/signed URLs, retiring `?token=` query auth (actively used by resource download links), and replacing reversible AES-CBC pending-OTP password storage with pre-hash.

### D. Mobile Branding Polish — **Fixed in Source (Needs New `.aab`)**
- **`expo-notifications` Icon (`mobile/app.config.ts:22`):** Switched from opaque white-background `./assets/icon.png` to white-on-transparent `./assets/android-icon-monochrome.png`.
- **`mobile/PLAY_STORE_READINESS.md`:** Synced to reflect current assets, email-only support, and updated permission blocks.

### E. Authentication & App Access — **Action Required Before Submission**
- App requires sign-in before displaying dashboards or core features.
- A non-admin **Student reviewer demo account** with sample non-personal data should be approved and created before completing Play Console's **App access** form (see [`../demo/demo-account-instructions.md`](../demo/demo-account-instructions.md)).

### F. Target Audience, Content Rating & Ads
- **Target Audience Recommendation:** Ages **16+** / **18+** (College & University students, faculty, and academic administrators). **Not** directed at children under 13 (avoids Families Policy obligations).
- **Content Rating Recommendation:** Educational Utility / Everyone (no violence, gambling, mature themes, public social feed, or location sharing).
- **Advertising:** **Verified NO ads** and **NO in-app purchases** in `mobile/package.json` and `mobile/src/`.

### G. Store Graphics & Screenshots
- **App Icon (`512×512`):** **PASS** — [`../app-icon-512x512.png`](../app-icon-512x512.png) copied verbatim from `mobile/assets/app-icon-512.png`.
- **Feature Graphic (`1024×500`):** **PASS** — [`../feature-graphic-1024x500.png`](../feature-graphic-1024x500.png) created using exact `frontend/src/assets/images/logo.png`.
- **Genuine Android Screenshots:** **BLOCKED BY TECHNICAL LIMITATION** — `adb` and Android Emulator are not installed in this environment; no fake screenshots were generated.
