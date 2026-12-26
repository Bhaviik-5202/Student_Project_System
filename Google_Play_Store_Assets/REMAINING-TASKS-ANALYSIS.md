# Remaining Google Play Store Requirements — Technical Analysis & Implementation Status

**Project:** Student Project System — **SPS Academic** (`com.bhavik.sps`)  
**Analysis Date:** December 26, 2026  
**Implementation Status (Updated December 26, 2026):** All code-level **REQUIRED**, **RECOMMENDED**, and safe **OPTIONAL** items have been implemented using **email-only support (`er.bhavik5202@gmail.com`)**; all `1234567890` and `+91 6353712057` phone references were removed from source files. **Still pending owner action / excluded by instructions:** genuine Android screenshots (no `adb`/emulator), provisioning the live isolated Student demo account, redeploying Render + Vercel, regenerating the `.aab` (`versionCode: 2`), persistent cloud storage for `/uploads`, and retiring `?token=` query auth (actively used by resource download links).  
**Reference Reports Read:** [`FINAL-REPORT.md`](./FINAL-REPORT.md), [`compliance/play-store-compliance-report.md`](./compliance/play-store-compliance-report.md), [`privacy/data-safety-report.md`](./privacy/data-safety-report.md)

---

## Executive Classification Summary

| # | Area / Issue | Classification | Code Change Required? | Redeploy / New AAB Needed? |
| :- | :--- | :--- | :--- | :--- |
| 1 | **Student Reviewer Demo Account** (Play Console App Access) | **REQUIRED** | No (data provisioning only) | Neither (unless guarding `DELETE /auth/account` too — see 1B) |
| 1B | Protect demo account / guard unverified `DELETE /api/v1/auth/account` | **RECOMMENDED** | Yes (backend) | Render backend redeploy |
| 2A | **Privacy Policy** (`PrivacyPolicy.jsx`) — Faculty directory, service providers, pickers, phone | **REQUIRED** | Yes (frontend) | Vercel frontend redeploy |
| 2B | **Support Phone Number `1234567890` Consistency** (8 locations across all 3 tiers) | **REQUIRED** | Yes (backend + frontend + mobile) | Render + Vercel redeploy (and next AAB for mobile hardcoded `tel:` fallback) |
| 3A | **`SYSTEM_ALERT_WINDOW` Permission** in merged `.aab` manifest | **REQUIRED** (strongly recommended before first review) | Yes (`mobile/app.config.ts`) | **Yes — New EAS `.aab` build** (`versionCode: 2`) |
| 3B | **`CAMERA` Permission & Unused `expo-image-picker` Dependency** | **RECOMMENDED** (clean fix before review) | Yes (`mobile/package.json` + `app.config.ts`) | **Yes — New EAS `.aab` build** (`versionCode: 2`) |
| 3C | **Notification Small Icon** (`./assets/icon.png` white square issue) | **OPTIONAL** (polish; recommended if bundling with 3A/3B) | Yes (`mobile/app.config.ts`) | **Yes — New EAS `.aab` build** (`versionCode: 2`) |
| 3D | **`DUMP` Permission** in merged `.aab` manifest | **NOT ACTUALLY NEEDED** | No | No |
| 4A | **Backend CORS Fallback** (`backend/server.js:65-80`) | **RECOMMENDED** (high security value) | Yes (backend + Render env var) | Render backend redeploy |
| 4B | **Nodemailer SMTP TLS `rejectUnauthorized: false`** (`backend/utils/email.js:62-63`) | **RECOMMENDED** | Yes (backend) | Render backend redeploy |
| 4C | **`/uploads` Persistence, Path Handling & Unauthenticated Serving** | **RECOMMENDED** (for reliability & security) | Yes (backend + storage choice) | Render backend redeploy |
| 4D | **Auth Rate Limiting & `?token=` Query Auth** (bonus findings) | **OPTIONAL** | Yes (backend) | Render backend redeploy |

*(Note: Genuine Android screenshots remain **REQUIRED** in Play Console but are blocked by missing `adb`/emulator locally — capture from an Android device before submitting.)*

---

## 1. Student Demo Account (Google Play App Access)

### 1A. Creating & Providing a Non-Admin Student Reviewer Account — **REQUIRED**

- **Current implementation:**
  - The Android app opens directly to Login (`LoginScreen.tsx`); no dashboard or project data is visible without signing in.
  - Self-registration (`POST /api/v1/auth/register` in `backend/routes/auth.route.js:24-43` and `backend/controllers/auth.controller.js:101-120`) allows **only** `student` accounts (`rejectAdminCreation` + explicit `403` for `faculty` / `admin`), requires a 6-digit email OTP (`POST /api/v1/auth/verify-otp`), and auto-assigns a unique Enrollment Number (`YY+DEPT+SEQ`).
  - Backend RBAC is enforced on key routes:
    - `backend/routes/staff.route.js:20-76`: **Admin only** for all `POST/GET/PUT/DELETE /api/v1/staff`.
    - `backend/routes/student.route.js:21-99`: **Admin only** for `POST/PUT/DELETE`; `admin` + `faculty` for `GET`. Students cannot list other students.
    - `mobile/src/config/roles.ts:53-92`: Students hold only `review_project` permission (read-only access to assigned projects, groups, timelines, meetings, resources, notifications, and self profile/password/deletion).
  - Login (`backend/controllers/auth.controller.js:278-335`) checks `OTP.findOne({ email })` first and returns `403` if unverified; otherwise delegates to `userService.login`, logs an audit entry, and returns a signed JWT validated against `activeUser.tokenVersion` (`backend/middleware/auth.middleware.js:48-77`).

- **Exact files and code locations:**
  - `backend/routes/auth.route.js:24-106`, `:186-291`
  - `backend/controllers/auth.controller.js:101-120`, `:278-335`, `:679-706`
  - `backend/middleware/auth.middleware.js:48-77`
  - `backend/routes/staff.route.js:20-76`
  - `backend/routes/student.route.js:21-99`
  - `mobile/src/config/roles.ts:53-92`

- **Problem and technical reason:**
  - Google Play Console requires working login credentials under **App content → App access** when core app functionality sits behind a login wall. Reviewers will not register via email OTP themselves reliably and must NOT receive Admin credentials.
  - Because `Student` accounts only display **assigned** projects, meetings, and timelines, an empty newly-registered Student account would make the app look blank/broken to reviewers (risking rejection for "minimum functionality" or "incomplete app").

- **Safest approach & required sample data (do NOT execute in production yet):**
  1. Provision **one dedicated `student` account** using a separate email inbox you control (never an existing student's email or your Admin email), e.g., an institutional/project alias dedicated to Play review.
  2. Assign strictly **non-personal, synthetic academic sample data**:
     - **1–2 sample projects** (e.g., *"Campus Library Seat Tracker"*) with `status: in_progress`, milestones/progress populated, and 1 sample review.
     - **1 sample faculty guide** (using synthetic name/email, NOT a real staff member's personal contact info) linked to the sample project so the guide card renders cleanly.
     - **1–2 sample meetings** (1 upcoming, 1 completed) with sample agenda/location.
     - **2–3 sample shared resources** (e.g., template PDF link hosted safely over HTTPS — avoid relying solely on ephemeral `/uploads`, see Section 4C!).
     - **1–2 sample notifications** so the bell/Notifications screen isn't empty.
  3. Verify the account has **no pending `OTP` document** (otherwise `login` returns `403`).
  4. Enter the email & password **only inside Play Console's encrypted App Access form** — never commit credentials to GitHub or store them inside `Google_Play_Store_Assets/`.
  5. Note in App Access: *"Do not delete this shared review account; deletion flow may be viewed under Profile → Delete Account or at `/delete-account`."*

- **Security risks identified:**
  - **Shared demo account deletion risk (see 1B):** A reviewer or automated test could submit a deletion request or hit `DELETE /api/v1/auth/account` — triggering the 7-day auto-deletion timer or instant wipe!
  - **No per-account login brute-force lockout:** `backend/server.js:116-122` allows `2000` requests per `15 min` globally (`POST /api/v1/auth/login` has no dedicated tighter limiter). Use a strong random password (`16+` chars) for the reviewer account.
  - **Real data exposure if assigned carelessly:** If the demo Student account is placed in a real project team or group, reviewers could view real students' names, emails, or enrollment numbers. Keep the sample project completely isolated to synthetic users.
  - **OTP email leakage / spam:** Reviewer credentials are kept in Play Console, so disable any personal PII on the demo inbox; keep password changes off until review completes.

- **Google Play policy relevance:** **Mandatory** — Google Play **App Access** policy rejects apps behind authentication without working reviewer credentials (or instructions that let reviewers fully explore the app without external manual approval).
- **Risk of changing existing functionality:** **None** (creating an isolated non-admin Student record doesn't alter code).
- **New deployment or AAB build required?** **No.**

### 1B. Legacy Instant Account Deletion Endpoint (`DELETE /api/v1/auth/account`) — **RECOMMENDED**

- **Current implementation:** `backend/routes/auth.route.js:287` exposes `DELETE /api/v1/auth/account`, wired to `authController.deleteAccount` (`backend/controllers/auth.controller.js:679-706`), which executes `accountDeletionService.executePermanentDeletion(...)` **immediately** with **no current password check, no `DELETE` text confirmation, no admin alert, and no 7-day grace period** (unlike `/api/v1/auth/deletion-request`).
- **Problem and technical reason:** Any valid JWT holder (including anyone holding a shared demo account token or a stolen session) can bypass the entire deletion-confirmation workflow and instantly wipe the account.
- **Recommended solution:** Either remove/deprecate `DELETE /api/v1/auth/account` (if no client calls it) or require `password` + `confirmationText === 'DELETE'` and route it through `requestAuthenticatedDeletion`.
- **Google Play policy relevance:** Indirect — strengthens user data protection and prevents accidental loss of the Play reviewer account.
- **Risk of changing existing functionality:** **Low** (verify no web/mobile button calls `DELETE /auth/account` before removing; current deletion UI uses `/auth/deletion-request`).
- **New deployment or AAB build required?** **Render backend redeploy** only (no new AAB).

---

## 2. Privacy Policy & Contact Us Discrepancies

### 2A. Live `PrivacyPolicy.jsx` Content Mismatches — **REQUIRED**

- **Current implementation vs. actual mobile/backend behavior:**

| Item | Live Web (`PrivacyPolicy.jsx`) | Actual Codebase Reality |
| :--- | :--- | :--- |
| **Faculty directory scope** (`PrivacyPolicy.jsx:59`) | States: *"Faculty see guided projects, assigned timelines, **student/staff directories**, and meetings"* | **FALSE on both backend and mobile:** `backend/routes/staff.route.js:33-38` restricts `GET /api/v1/staff` to `roleMiddleware(['admin'])` only, and `mobile/src/config/roles.ts:86-90` gives Faculty only `view_students` (read-only), `review_project`, `attach_project_file`, `manage_timelines`. Also Faculty has read-only meeting view in mobile, not meeting CRUD. |
| **Support phone** (`PrivacyPolicy.jsx:93-94`) | Shows `1234567890` | Placeholder dummy number. Does **not** match `mobile/src/config/env.ts:36` (`+91 6353712057`) or `frontend/src/utils/constants.js:81` (`+91 6353712057`). |
| **Third-party service providers** (`PrivacyPolicy.jsx:39-44`) | Says only *"platform MongoDB database and configured server storage"* | Omits named infrastructure/service providers actually used: **MongoDB Atlas**, **Render** (API host), **Vercel** (web host), **Brevo / Resend / Nodemailer SMTP** (outbound OTP, reset & deletion emails in `backend/utils/email.js`), and web-only Google Fonts / Font Awesome CDN (`frontend/index.html:100-108`). |
| **Mobile storage & file pickers** (`PrivacyPolicy.jsx:46-52`) | Mentions *"platform secure storage"* generically | Omits `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`), `AsyncStorage` theme preference only, `expo-document-picker` (file/link uploads), `expo-file-system` / `expo-sharing`, `POST_NOTIFICATIONS` local alerts, and explicit statement of **zero ads / zero behavioral analytics SDKs**. *(Note: Do **not** mention `expo-image-picker` once removed in Section 3B!)* |
| **Deletion wording** (`PrivacyPolicy.jsx:64-73`) | Says *"Settings → Account → Delete Account"* | Mobile path is **Profile → Delete Account**; should also clearly state **hard deletion** (not soft deletion), immediate JWT `tokenVersion` revocation, and SHA-256 redaction of `AuditLog` email addresses. |
| **Target audience & Last Updated date** | Missing | Should state **ages 16+ / college & university users (not directed at children under 13)** and include a **Last Updated** date. |
| **Email delivery / security logs** | Omitted | Should note IP addresses logged on security audits and account deletion requests (`deletionRequest.model.js` / `auditlog.model.js`). |

- **Exact files and code locations:**
  - `frontend/src/components/pages/public/PrivacyPolicy.jsx:39-99` (entire content)
  - `backend/routes/staff.route.js:33-49` (proof Faculty cannot access staff directory)
  - `mobile/src/config/roles.ts:86-90` (proof of Faculty permissions)
  - `backend/utils/email.js:11-260` (Brevo / Resend / SMTP providers)
  - `mobile/src/utils/secureStorage.ts:7-10` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`)
  - `frontend/index.html:100-108` (Google Fonts & Font Awesome CDN on web)

- **Problem and technical reason:** Google Play's **Privacy Policy & Data Safety** review cross-checks the live URL registered in Play Console (`https://student-project-system-beta.vercel.app/privacy`) against your Data Safety form and actual app behavior. Inaccurate role disclosures, missing service-provider disclosures, or a dummy phone number (`1234567890`) risk rejection under **User Data / Deceptive Behavior** policies.
- **Recommended solution:** Update `frontend/src/components/pages/public/PrivacyPolicy.jsx` to match the verified standalone [`privacy/privacy-policy.html`](./privacy/privacy-policy.html) (removing any reference to `expo-image-picker` if you remove that unused dependency in 3B).
- **Google Play policy relevance:** **High / Required** — Play Console links directly to `/privacy` for policy verification.
- **Risk of changing existing functionality:** **None** (static JSX text only; keep one `<h1>` via `PageHeader` for Bing/SEO prerendering!).
- **New deployment or AAB build required?** **Vercel frontend redeploy** required so the live `/privacy` URL reflects the updates. No new AAB required.

### 2B. Placeholder Support Phone `1234567890` Across All 3 Tiers — **REQUIRED**

- **Current implementation:** The dummy phone number `1234567890` is hardcoded in **8 locations across backend, web, and mobile**, conflicting with **`+91 6353712057`** already defined in `frontend/src/utils/constants.js:81` and `mobile/src/config/env.ts:36`:
  1. `backend/controllers/help.controller.js:121` (`supportContact.phone: '1234567890'`) and line `:273` (FAQ text)
  2. `frontend/src/components/pages/public/PrivacyPolicy.jsx:93-94`
  3. `frontend/src/components/pages/public/ContactUs.jsx:115-118`
  4. `frontend/src/components/pages/public/AboutUs.jsx:123-126`
  5. `frontend/src/components/pages/public/TermsAndConditions.jsx:94-95`
  6. `frontend/src/components/pages/help/HelpCenter.jsx:279-282`
  7. `mobile/src/screens/profile/ProfileAndHelpScreens.tsx:1841` (`Linking.openURL('tel:1234567890')` — **ignores `supportContact.phone` even when returned by API!**) and line `:1847` (fallback `'1234567890'`)

- **Problem and technical reason:** Publishing `1234567890` as a live helpline violates Google Play's requirement for accurate, reachable developer contact details and breaks user trust (tapping the phone link dials a fake number). Note: **owner must confirm** whether `+91 6353712057` should be published publicly or omitted in favor of email-only (`er.bhavik5202@gmail.com`)!
- **Recommended solution:** Choose one canonical option:
  - **Option A (recommended if comfortable publishing phone):** Replace all 8 occurrences of `1234567890` with the confirmed `+91 6353712057` (and reference `APP_CONFIG.SUPPORT_PHONE` / `SUPPORT_CONTACT.PHONE` constants so they cannot drift again; fix `ProfileAndHelpScreens.tsx:1841` to dial `supportContact.phone || APP_CONFIG.SUPPORT_PHONE`).
  - **Option B (privacy-preserving):** Remove the phone row from public web legal/contact pages and keep `er.bhavik5202@gmail.com` as the sole published support contact.
- **Google Play policy relevance:** **High** — Play Console and privacy policy must list valid, functional contact information.
- **Risk of changing existing functionality:** **None.**
- **New deployment or AAB build required?** **Render + Vercel redeploy** for backend/web; **new AAB** only to fix the hardcoded `tel:1234567890` in `ProfileAndHelpScreens.tsx:1841` (updating `help.controller.js` immediately fixes the *displayed* text on mobile, line `:1847`, even before a new AAB, though tapping it still dials `1234567890` until rebuilt).

### Prepared Corrected Copy (Ready to Apply Upon Approval)

#### A. Corrected `PrivacyPolicy.jsx` Sections (matching `roles.ts`, `staff.route.js`, `email.js`, `cascadeCleanup.js`)

```text
Section 1 — Information We Collect
- Account & Authentication: Full name, email address, salted bcrypt password hash (never plaintext), role, account status, session version counter, and temporary OTP verification hashes.
- Students: Department, year, semester, academic year, automatically generated unique Enrollment Number (YY + DEPT + SEQ), optional phone and bio, assigned projects, and grades.
- Faculty & Staff: Department, designation, qualification, specialization, joining date, backend-assigned Faculty ID, and optional phone.
- Administrators: Full name, email address, administrator identifier, configuration updates, and administrative audit activity.
- Academic Content & Files: Project proposals, milestones, timelines, reviews, meetings, shared resources, uploaded documents/links, notifications, and feedback/contact inquiries.
- Security & Operational Logs: Audit logs, activity entries, and IP addresses recorded on security events and account deletion requests.
- Local Device Preferences (Android): Theme mode (light/dark/system) in AsyncStorage; network connectivity status checked via NetInfo.

Section 3 — Infrastructure, Service Providers & Storage
SPS uses the following providers strictly to operate the service (no ads, no data resale, no third-party behavioral analytics SDKs):
- MongoDB Atlas: Cloud database storing account and academic records.
- Render: Hosts the Node.js/Express REST API (https://student-project-system-py2b.onrender.com/api/v1).
- Vercel: Hosts the React web portal (https://student-project-system-beta.vercel.app).
- Transactional Email Providers: Brevo REST API, Resend REST API, and/or Nodemailer SMTP for OTP codes, password resets, and account deletion notices.
- File Attachments: Uploaded project/resource attachments are stored in configured server storage (and linked references).
- Web Only: Google Fonts and Font Awesome CSS CDN are loaded on the web portal only (not in the native Android app).

Section 4 — Authentication, Security & On-Device Permissions
Passwords are stored as salted bcrypt hashes. API traffic uses HTTPS/TLS (cleartext HTTP disabled in Android release builds). Signed JWT sessions are validated against a server-side tokenVersion counter and stored on Android in hardware-backed expo-secure-store (WHEN_UNLOCKED_THIS_DEVICE_ONLY). Optional document selection uses Android's system document picker (expo-document-picker), downloads/sharing use expo-file-system and expo-sharing, and local alerts use POST_NOTIFICATIONS. Broad legacy storage permissions and RECORD_AUDIO are blocked.

Section 5 — Role-Based Access & Data Sharing
SPS does not sell personal data or display ads. Access is enforced by backend API role checks:
- Students: View only their assigned projects, team details, meetings, timelines, notifications, and shared resources, and submit reviews. Students cannot self-edit department, semester, academic year, or enrollment number.
- Faculty Guides: View their assigned projects, attach files and reviews, manage timelines, browse a read-only student directory, and view meetings/resources. Faculty do not have access to the Staff Directory or user/project/meeting administration.
- Administrators: Manage faculty/student accounts, projects, meetings, resources, backups, system settings, audit logs, and account deletion reviews.

Section 6 — Permanent Account Deletion & Retention
Request permanent deletion in-app (Profile → Delete Account) or without installing the app at https://student-project-system-beta.vercel.app/delete-account. Requests verify identity (password in-app; password or 6-digit email OTP on web), require typing DELETE, notify Administrators in real time, can be cancelled while pending, and execute automatically after 7 days if not processed earlier. Deletion performs permanent database removal (hard delete) of User/Student/Staff accounts, notifications, activities, OTPs, draft resources, solo meetings, and solo draft/proposed/rejected projects, scrubs PII from the completed deletion request, and invalidates active JWT sessions via tokenVersion. Shared collaborative projects, meetings, active shared resources, and reports remain unlinked/anonymized; security audit logs replace plaintext emails with a non-reversible SHA-256 prefix ([redacted:...]).

Section 7 — Privacy Rights & Target Audience
Intended for college/university students, faculty, and administrators (ages 16+); not directed at children under 13. Users may update editable profile fields, change passwords, cancel pending deletion requests, or contact support for record corrections. Last updated: December 26, 2026.
```

#### B. Corrected `ContactUs.jsx` / Support Block

```text
Email: er.bhavik5202@gmail.com  (mailto:er.bhavik5202@gmail.com)
Phone: [CONFIRM: +91 6353712057  — OR omit phone row for email-only support]
Hours: Mon - Fri, 9:00 AM - 5:00 PM
Web Contact Form: https://student-project-system-beta.vercel.app/contact
```

---

## 3. Android Permissions & Notification Small Icon

### 3A. `SYSTEM_ALERT_WINDOW` in Release `.aab` Manifest — **REQUIRED**

- **Current implementation:**
  - Verified inside `application-81ca08c1-bcdf-4de7-acfe-e27c0186e306.aab` (`base/manifest/AndroidManifest.xml`): `android.permission.SYSTEM_ALERT_WINDOW` **is present**.
  - **Exact origin verified:**
    1. `mobile/node_modules/@expo/config-plugins/build/plugins/withAndroidBaseMods.js:59` — Expo's default CNG Android prebuild base manifest template hardcodes `<uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW"/>`.
    2. `mobile/node_modules/react-native/ReactAndroid/src/debug/AndroidManifest.xml:8` and `debugOptimized/AndroidManifest.xml:9` (debug/dev overlay only; should **not** be in release builds).
  - `mobile/app.config.ts:69-73` only blocks `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, and `RECORD_AUDIO`. It does **not** block `SYSTEM_ALERT_WINDOW`.

- **Problem and technical reason:** `SYSTEM_ALERT_WINDOW` grants **"Display over other apps"** — a high-scrutiny special-access permission reserved for apps like floating chat heads or screen recorders. SPS Academic never displays floating overlays in production.
- **Impact of removing it:** **Zero impact on production functionality.** (In development/Expo Go/dev-client, Expo Go itself handles dev overlays; only standalone release builds generated via `app.config.ts` get stripped. If you ever use a custom `development` client APK and want the React Native redbox overlay, you can keep it conditionally when `APP_VARIANT === 'development'` or note Expo's debug manifest still merges it for debug builds!)
- **Recommended solution:** Add `'android.permission.SYSTEM_ALERT_WINDOW'` to `android.blockedPermissions` in `mobile/app.config.ts:69-73` (which emits `tools:node="remove"` during EAS CNG prebuild).
- **Google Play policy relevance:** **High** — Google Play flags `SYSTEM_ALERT_WINDOW` during automated manifest inspection and manual review; removing it eliminates unnecessary policy scrutiny and improves user trust.
- **Risk of changing existing functionality:** **None** for release builds.
- **New deployment or AAB build required?** **Yes — requires a new EAS `.aab` build** (bump `versionCode` to `2` if the old build was already uploaded to Play Console; otherwise rebuild with the same or bumped `versionCode`).

### 3B. `CAMERA` Permission & Unused `expo-image-picker` — **RECOMMENDED**

- **Current implementation:**
  - Verified inside `application-81ca08c1-bcdf-4de7-acfe-e27c0186e306.aab`: `android.permission.CAMERA` **is present**.
  - **Exact origin verified:** `mobile/node_modules/expo-image-picker/android/src/main/AndroidManifest.xml:4` declares `<uses-permission android:name="android.permission.CAMERA" />`.
  - **Critical finding:** Recursive search of the entire `mobile/` workspace (excluding `node_modules`) confirmed **`expo-image-picker` is NOT imported or called anywhere in `mobile/src/`!** It appears **only** in `mobile/package.json:18` and `mobile/package-lock.json`.
  - Actual file picking in the app uses **`expo-document-picker`** (`ProjectDetailsScreen.tsx:14,222` and `ResourcesListScreen.tsx:15,114`), which uses Android's Storage Access Framework system picker and does **not** require `CAMERA` or storage permissions.

- **Problem and technical reason:** Including an unused native dependency (`expo-image-picker`) bloats the binary slightly and silently injects the sensitive runtime `CAMERA` permission into the Play Store app listing and Data Safety/review surface.
- **Impact of removing it:** **Zero impact on existing functionality** (nothing in `mobile/src/` imports or calls `expo-image-picker`). If you plan to add camera avatar capture later, keep/re-add it *at that time* with proper permission prompts and privacy-policy disclosure.
- **Recommended solution:** Remove `expo-image-picker` from `mobile/package.json` (`npm --prefix mobile uninstall expo-image-picker`) **or** add `'android.permission.CAMERA'` to `android.blockedPermissions` in `mobile/app.config.ts`. Uninstalling the unused package is cleaner because it also removes the unnecessary native module and Android 11+ `<queries>` intent entries (`expo-image-picker` manifest lines 49 & 53).
- **Google Play policy relevance:** **Medium-High** — Avoids unnecessary sensitive `CAMERA` permission disclosure and reviewer questions about unused features.
- **Risk of changing existing functionality:** **None** (verified zero references in `mobile/src/`).
- **New deployment or AAB build required?** **Yes — requires a new EAS `.aab` build** (can be bundled into the exact same rebuild as 3A, 3C, and 2B!).

### 3C. Notification Small Icon Configuration — **OPTIONAL** (Bundle with 3A/3B Rebuild)

- **Current implementation:**
  - `mobile/app.config.ts:20-25` configures `expo-notifications` with `icon: './assets/icon.png'` and `color: '#2563eb'`.
  - Verified raw PNG corner pixels (`RGBA` byte check):
    - `mobile/assets/icon.png` (`1024×1024`, `colorType: 6`): corner pixel **`[255, 255, 255, 255]`** (**100% opaque white background!**)
    - `mobile/assets/android-icon-monochrome.png` (`1024×1024`, `colorType: 6`): corner pixel **`[0, 0, 0, 0]`** (**transparent background with clean white SPS silhouette!**)

- **Problem and technical reason:** On Android 5.0+ (including API 24–36 targeted here), notification small icons in the status bar are tinted strictly from the PNG's **alpha channel**. Passing an opaque white-background square (`icon.png`) renders as a **solid blue/white square box** instead of the crisp SPS logo silhouette.
- **Recommended solution:** Change `icon: './assets/icon.png'` to `icon: './assets/android-icon-monochrome.png'` in `mobile/app.config.ts:22` (no new image creation needed — `android-icon-monochrome.png` is already a crisp white-on-transparent PNG!). Verify visually on Android notification shade after building. *(Note: `expo-notifications` currently drives **local** notifications only via `NotificationContext.tsx:83,128`.)*
- **Google Play policy relevance:** **Low** (UX/visual polish, not a policy blocker).
- **Risk of changing existing functionality:** **Very low** (visual change to notification tray icon only).
- **New deployment or AAB build required?** **Yes — native resource baked into `.aab`.** Zero extra build cost if combined with 3A + 3B + 2B in a single rebuild.

### 3D. `DUMP` Permission in Merged `.aab` Manifest — **NOT ACTUALLY NEEDED**

- **Technical explanation:** `android.permission.DUMP` is an Android `signature|privileged|development` permission that the OS **never grants** to regular third-party Play Store apps (it typically leaks in from an AndroidX testing/diagnostics manifest or library metadata). It does not trigger a runtime prompt and cannot be abused by normal apps.
- **Action:** No code change required. Check Play Console's Pre-Launch Report after uploading; block only if Play Console specifically flags it.

### Is a New `.aab` Build Necessary?

- **Technically uploadable as-is?** **Yes** — `application-81ca08c1-bcdf-4de7-acfe-e27c0186e306.aab` is signed, 64-bit, `targetSdk 36`, `minSdk 24`, ProGuard-enabled, and structurally valid.
- **Strongly recommended to do ONE consolidated rebuild?** **Yes** — combining **3A** (block `SYSTEM_ALERT_WINDOW`), **3B** (remove unused `expo-image-picker` / `CAMERA`), **3C** (switch notification icon to `./assets/android-icon-monochrome.png`), and **2B** (fix hardcoded `tel:1234567890` in `ProfileAndHelpScreens.tsx:1841`) into a **single** new EAS production `.aab` eliminates both sensitive/high-scrutiny permissions, removes the dummy phone dialer bug, and polishes notification visuals in one clean release.

---

## 4. Backend Hardening Analysis

### 4A. Permissive CORS Fallback — **RECOMMENDED**

- **Current implementation:**
  - `backend/config/validateEnv.js:31`: defaults `process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || '*'`.
  - `backend/server.js:65-88`: splits `CORS_ORIGIN` into `allowedOrigins`, checks `if (!origin)` (allows mobile apps / curl), checks `allowedOrigins.includes('*') || allowedOrigins.includes(origin)`, **and then on line 77 executes `return callback(null, true);` anyway** — while `credentials: true` is enabled on line 79!

- **Exact files and code locations:**
  - `backend/server.js:65-88` (especially line `:77`)
  - `backend/config/validateEnv.js:31`
  - *(Note: `backend/services/user.service.js:565-566` also reads `CORS_ORIGIN` to pick a frontend URL.)*

- **Problem and technical reason:** Because line 77 unconditionally returns `callback(null, true)` with `credentials: true`, **any arbitrary website origin** is echoed back as allowed with credentials. Even though SPS authenticates with `Authorization: Bearer <JWT>` headers (not browser cookies — so automatic cookie CSRF isn't triggered), permissive CORS violates defense-in-depth, weakens browser origin isolation, and fails automated security audits.
- **Recommended solution:**
  1. Ensure Render's `CORS_ORIGIN` environment variable explicitly lists: `https://student-project-system-beta.vercel.app` (plus any custom domains or staging URLs; add localhost only in non-production).
  2. In `backend/server.js:77`, reject unlisted origins in production (`return callback(new Error('Origin not allowed by CORS'));` or `return callback(null, false);`), keeping `!origin` allowed so **native Android requests (`SPS Academic`) continue working unaffected**.
  3. *(Bonus hygiene)* Avoid setting `CORS_ORIGIN=*` in production (`validateEnv.js:31` should only default to `*` when `NODE_ENV !== 'production'`).
- **Google Play policy relevance:** Low/indirect (security best practice for API protecting user data).
- **Risk of changing existing functionality:** **MEDIUM if misconfigured** — if Render's `CORS_ORIGIN` env var does **not** currently list `https://student-project-system-beta.vercel.app` (or any preview Vercel URL you actively test), tightening CORS **will immediately break the web frontend** until `CORS_ORIGIN` is set correctly in Render! **Android mobile app is unaffected** (mobile sends no browser `Origin` header).
- **Impact on deployed backend & redeploy needed?** Yes — set `CORS_ORIGIN` in Render first, then redeploy backend. Zero AAB rebuild needed.

### 4B. Nodemailer SMTP TLS Verification Disabled — **RECOMMENDED**

- **Current implementation:**
  - `backend/utils/email.js:62-63`: `createSmtpTransporter()` sets `tls: { rejectUnauthorized: false }`.
  - Note: Brevo (`email.js:96,188`) and Resend (`email.js:250`) use native Node `fetch('https://...')`, which **already enforces full TLS certificate verification**. Therefore `rejectUnauthorized: false` affects **only** the Nodemailer SMTP fallback path.

- **Exact files and code locations:**
  - `backend/utils/email.js:50-66` (specifically lines `:62-63`)

- **Problem and technical reason:** Disabling certificate verification exposes SMTP login credentials, email OTP verification codes, password reset links, and account deletion confirmations to man-in-the-middle (MITM) interception when SMTP fallback is active.
- **Recommended solution:** Set `rejectUnauthorized: process.env.NODE_ENV === 'production'` (or unconditionally `true`, since Gmail/Brevo/standard SMTP hosts all present valid CA-signed TLS certificates). Keep an opt-out env flag only if testing against a self-signed local mock SMTP server.
- **Google Play policy relevance:** Indirect — supports Play's *"encrypted in transit"* security integrity claim.
- **Risk of changing existing functionality:** **Very low** (only breaks if using a private SMTP server with an expired/self-signed cert). Does not affect Brevo/Resend HTTPS APIs.
- **Impact on deployed backend & redeploy needed?** **Render backend redeploy** only. No AAB rebuild needed.

### 4C. `/uploads` Persistence, Path Handling & Unauthenticated Access — **RECOMMENDED**

- **Current implementation (4 distinct issues found!):**
  1. **Ephemeral disk storage (`backend/utils/upload.js:10,35`):** `multer.diskStorage` writes files to `path.join(__dirname, '../uploads')` inside the Render container. On Render instances without a mounted Persistent Disk, **every redeploy or container spin-down wipes all uploaded project files and resources**.
  2. **Silent fake-file fallback (`backend/controllers/resource.controller.js:329-349`):** When an uploaded file is missing on disk, `downloadResource` generates a synthetic plain-text notice with `Content-Type: text/plain` while naming the attachment with the original extension (e.g., `.pdf`), causing broken PDF viewers on Android/web!
  3. **Absolute path & path-traversal inconsistencies:**
     - `backend/controllers/project.controller.js:225` stores relative `/uploads/${req.file.filename}`.
     - `backend/controllers/resource.controller.js:76` stores the **full OS path** `file.path.replace(/\\/g, '/')` (breaks across container moves/OSes).
     - `resource.controller.js:322,380` calls `path.resolve(resource.url.replace(/^\//, ''))` without verifying the resolved path starts with `uploadDir` (path-traversal hazard if a crafted `url` is ever saved).
     - `backend/utils/upload.js:41` builds filenames via `file.originalname.replace(/\s+/g, '_')` without `path.basename()` or stripping special characters.
  4. **Unauthenticated static exposure (`backend/server.js:164`):** `app.use('/uploads', express.static(path.join(__dirname, 'uploads')))` serves **every uploaded file publicly without `authMiddleware`**. Anyone who obtains or guesses a file URL (note predictable `${Date.now()}-${safeName}` pattern) can download student project submissions without logging in.

- **Exact files and code locations:**
  - `backend/utils/upload.js:10`, `:35-44`, `:46-76`
  - `backend/server.js:164`
  - `backend/controllers/project.controller.js:225`
  - `backend/controllers/resource.controller.js:76`, `:103` (dead `/uploads/sample_document.pdf` default), `:322-349`, `:380-405`

- **Problem and technical reason:** Academic attachments uploaded by Admin/Faculty vanish on Render redeploys, missing files download as corrupt `.pdf` text files, and direct `/uploads/*` URLs bypass RBAC/authentication.
- **Recommended solution (staged):**
  - **Quick low-risk fixes (before launch):**
    1. Sanitize upload filenames in `upload.js:41` using `crypto.randomUUID()` + validated lowercase extension (eliminates traversal & predictable timestamps).
    2. Normalize `resource.controller.js:76` to store `/uploads/${file.filename}` consistently, and enforce `resolved.startsWith(path.resolve(uploadDir) + path.sep)` before `res.download` / `res.sendFile`.
    3. Return an explicit `404` JSON error when a stored local file is missing instead of returning `text/plain` disguised as `.pdf`.
    4. For `app.use('/uploads', ...)`, either gate behind `authMiddleware` (note: `<img src>` or external links need signed/authenticated download calls or object storage URLs) OR migrate to private/signed cloud object storage.
  - **Long-term reliability fix:** Migrate file storage from Render local disk to **cloud object storage** (Cloudinary, Cloudflare R2, or AWS S3) or attach a **Render Persistent Disk** mounted at `/opt/render/project/src/backend/uploads` (and configure `UPLOAD_DIR` env var).
- **Google Play policy relevance:** **Medium** — Broken downloads hurt app quality/review experience, and unauthenticated file exposure weakens user data protection claims.
- **Risk of changing existing functionality:**
  - Filename sanitization + path guard + normalizing `resource.url`: **Low risk** (existing records with full paths remain supported if guarded safely).
  - Adding `authMiddleware` straight onto `app.use('/uploads', ...)` **will break direct `<img src>` / unauthenticated browser link clicks** on web/mobile unless frontend/mobile fetch files via authenticated endpoints or signed URLs — plan that change carefully!
  - Switching to S3/R2/Cloudinary requires adding credentials, migrating upload logic, and testing both web and mobile download flows.
- **Impact on deployed backend & redeploy needed?** **Render backend redeploy** (and env vars/disk attachment if adding persistent storage). No AAB rebuild needed for quick fixes (verify existing mobile download paths still work).

### 4D. Bonus Security Observations — **OPTIONAL**

1. **Query-string JWT (`backend/middleware/auth.middleware.js:18-30`):** Accepts `?token=...` in URL query parameters. URLs get logged in Render/proxy access logs and browser history/referers. Only remove after checking that web/mobile file downloads use `Authorization` headers exclusively.
2. **Auth-specific rate limiting (`backend/routes/auth.route.js:97`):** Add a stricter `express-rate-limit` (e.g., `20 req / 15 min` per IP) specifically on `/login`, `/verify-otp`, `/resend-otp`, `/forgot-password`, and `/deletion-request/public*` instead of relying only on the global `2000 req / 15 min` limiter (`server.js:121`).
3. **Pending OTP password encryption (`backend/controllers/auth.controller.js:13-46`):** Uses `aes-256-cbc` with `JWT_SECRET.padEnd(32).slice(0, 32)` to temporarily encrypt pending signup passwords in `OTP`. Prefer hashing the password with `bcrypt` immediately at registration time so plaintext password decryption is never needed on verification.

---

## 5. Prioritized Action Plan (Execute After Your Approval)

### Priority 1 — Must Complete Before Google Play Submission
1. **Confirm official support phone number decision:** Confirm whether to publish `+91 6353712057` everywhere OR switch to email-only (`er.bhavik5202@gmail.com`).
2. **Fix all `1234567890` occurrences & update live `PrivacyPolicy.jsx`:**
   - Update `PrivacyPolicy.jsx` (Faculty directory scope, named service providers, `expo-secure-store`, deletion details, age 16+, Last Updated date).
   - Update `ContactUs.jsx`, `AboutUs.jsx`, `TermsAndConditions.jsx`, `HelpCenter.jsx`, `backend/controllers/help.controller.js:121,273`, and `mobile/src/screens/profile/ProfileAndHelpScreens.tsx:1841,1847`.
   - Deploy **Render** (for `help.controller.js`) and **Vercel** (for live `/privacy` & `/contact`).
3. **Apply ONE consolidated mobile config cleanup & rebuild `.aab` (`versionCode: 2`):**
   - Block `android.permission.SYSTEM_ALERT_WINDOW` in `mobile/app.config.ts`.
   - Uninstall unused `expo-image-picker` from `mobile/package.json` (removes `CAMERA` permission cleanly).
   - Switch `expo-notifications` icon in `mobile/app.config.ts:22` to `./assets/android-icon-monochrome.png`.
   - Include the `ProfileAndHelpScreens.tsx:1841` `tel:` fix.
   - Verify manifest permissions inside the new `.aab`!
4. **Capture genuine Android screenshots** on a physical Android phone or emulator (`adb`) into `Google_Play_Store_Assets/screenshots/` (`login.png`, `dashboard.png`, `projects.png`, `meetings.png`, `resources.png`, `all-menus.png`).
5. **Provision isolated non-admin Student demo account** with synthetic sample data (no real PII, verified email, pre-assigned sample project + guide + meeting + HTTPS resources). Provide credentials **only** inside Play Console App Access.

### Priority 2 — High-Value Backend Security Hardening (One Render Redeploy)
6. **Set `CORS_ORIGIN`** in Render env vars to `https://student-project-system-beta.vercel.app`, then tighten `backend/server.js:77` and `backend/config/validateEnv.js:31`.
7. **Enable SMTP TLS validation** (`rejectUnauthorized: true` in production) in `backend/utils/email.js:62-63`.
8. **Guard or remove unverified `DELETE /api/v1/auth/account`** (`backend/routes/auth.route.js:287`, `auth.controller.js:679`) to protect accounts (including the reviewer demo account) from single-call instant wipe.
9. **Fix `/uploads` hygiene** (`crypto.randomUUID()` filenames, normalized `/uploads/${filename}` URL in `resource.controller.js:76`, path-traversal containment check, honest `404` when missing instead of fake `.txt`/`.pdf`).

### Priority 3 — Post-Launch / Optional Improvements
10. **Persistent file storage** — attach a Render Persistent Disk or migrate uploads to S3 / Cloudflare R2 / Cloudinary, and gate file access behind signed URLs or authenticated downloads.
11. **Auth-specific rate limiters**, hashing signup passwords before OTP storage (removing reversible AES-CBC), and retiring `?token=` query auth once confirmed unused.
