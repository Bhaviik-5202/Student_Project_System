# Final Pre-Deployment Verification Report — SPS Academic

**Project:** Student Project System — **SPS Academic** (`com.bhavik.sps`)  
**Verification Date:** December 26, 2026 (Updated after resolving legacy API wrappers & CI/test audit)  
**Mode:** Code cleanup for unused legacy `deleteAccount()` wrappers + verification only. **No deploys executed, no APK/AAB built, no Git commits/pushes, and no production DB changes made.**  
**Git Working Tree:** 25 modified tracked files + `Google_Play_Store_Assets/` (untracked).

---

## 1. Overall Verification Matrix

| # | Check | Status | Key Evidence |
| :- | :--- | :--- | :--- |
| 1 | Review every modified source file (`git diff`) | **PASS** | Inspected all 25 modified tracked files (excluding lockfile noise). All edits are minimal, clean, consistent with email-only support (`er.bhavik5202@gmail.com`), and contain zero accidental secret leaks or broken imports. |
| 2 | Backend Mocha test suite on Node.js 20 or 22 LTS | **NEEDS ATTENTION** | Local environment has only **Node.js `v26.15.0`** (no `nvm`/`fnm`/`volta`/`gh` CLI) and no cached `mongod` binary (`%USERPROFILE%\.cache\mongodb-binaries`). `.github/workflows/ci.yml` is correctly configured for **Node `22` LTS** (`MONGO_URI: memory`, `npx mocha --file tests/setup.js "tests/**/*.test.js" --exit`). Programmatic `new Mocha()` bypassed `yargs@16.2.0` on Node 26 and loaded `tests/setup.js` + all 10 test files cleanly before hitting sandbox `MongoMemoryServer` `spawn EFTYPE`. Static audit of all 10 test files confirmed compatibility with every backend edit (`bypassOTP: true` runs with `NODE_ENV=test`, limiters allow `10000` in test mode, `project.test.js` matches UUID `/uploads/` paths, `resource.test.js` uses external HTTPS URL, `accountDeletion.test.js` tests `/deletion-request` and `/public*`). **Cannot trigger remote CI without pushing** (excluded by instructions). |
| 3 | Account deletion auth & confirmation behavior | **PASS** | Verified `authController.deleteAccount`: rejects `{}`, `{ password }`, `{ password, confirmationText: 'delete' }`, and `{ confirmationText: 'DELETE' }` with HTTP **`400`** (`0` service calls). Valid `{ password, confirmationText: 'DELETE' }` delegates to `requestAuthenticatedDeletion` (`source: 'in_app'`, HTTP **`201`**). Route `DELETE /api/v1/auth/account` also enforces `express-validator` checks. Production `bypassOTP` is locked to `NODE_ENV === 'test' && Boolean(req.body.bypassOTP)`. |
| 4 | CORS configuration & exact Render `CORS_ORIGIN` value | **PASS** | Tested with `NODE_ENV=production`: default `CORS_ORIGIN` resolves to `https://student-project-system-beta.vercel.app`; allowed origin receives `Access-Control-Allow-Origin: https://student-project-system-beta.vercel.app`; unlisted origin (`https://evil.example.com`) receives **no** `Access-Control-Allow-Origin` header; no-`Origin` mobile requests pass cleanly. Exact Render env var documented in Section 3 below. |
| 5 | Upload path traversal protection & legitimate downloads | **PASS** | Verified `upload.js` UUID filenames (e.g., `../../etc/passwd.pdf` → `f0e89859-cbbd-4d3d-b4af-848606dee599.pdf`), `fileFilter` rejects `.svg` (`image/svg+xml`) and accepts `.pdf`. Verified `downloadResource` serves legitimate temp file via `res.download`, `previewResource` sets `X-Content-Type-Options: nosniff` + `Content-Disposition: inline`, 3 traversal URLs (`../../../package.json`, `/uploads/../../backend/server.js`, `C:\Windows\win.ini`) return HTTP **`404`**, and missing valid file returns HTTP **`404` JSON** (not fake `text/plain`). |
| 6 | SMTP TLS configuration | **PASS** | Verified via `nodemailer.createTransport` capture: unset `SMTP_ALLOW_SELF_SIGNED` yields `tls.rejectUnauthorized === true` in production; `SMTP_ALLOW_SELF_SIGNED=true` cleanly opts out (`false`) for local self-signed mock SMTP servers. Brevo & Resend HTTPS `fetch` calls use standard Node TLS verification. |
| 7 | Android `CAMERA` & `SYSTEM_ALERT_WINDOW` blocked in manifest config | **PASS** | Verified via `npx expo config --type public --json`: `android.blockedPermissions` includes `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `RECORD_AUDIO`, **`CAMERA`**, and **`SYSTEM_ALERT_WINDOW`**. Confirmed `mobile/node_modules/expo-image-picker` no longer exists (`False`). *Note: Existing `.aab` artifact predates this config change until rebuilt.* |
| 8 | Monochrome notification icon configuration | **PASS** | Verified resolved Expo config: `expo-notifications` plugin sets `icon: "./assets/android-icon-monochrome.png"`, `color: "#2563eb"`. Verified PNG bytes: `1024×1024`, 8-bit RGBA (`colorType: 6`), corner pixel `[0, 0, 0, 0]` (transparent background silhouette). *Note: Needs a new `.aab` build to apply in Play Store.* |
| 9 | Frontend lint/build & Mobile typecheck/Jest tests | **PASS** | Re-run after removing unused `deleteAccount()` wrappers — **Frontend:** `eslint .` passed (`0` errors); `vite build && node scripts/prerender-public.mjs` passed (`Prerendered 9 public SEO pages + dist/app.html`). **Mobile:** `tsc --noEmit` passed; Jest passed (`4/4` suites, `14/14` tests). |
| 10 | Frontend, backend & mobile API compatibility | **PASS** | All active UI flows match backend routes (`GET/POST/DELETE /auth/deletion-request`, public `/auth/deletion-request/public*`, admin `/admin/deletion-requests*`, `/resources/:id/download?token=...`, `/help/overview` optional `phone`). All **4 unused legacy `deleteAccount()` wrappers** (which sent empty `DELETE /auth/account`) were safely removed from `authService.js`, `AuthContext.jsx`, `authService.ts`, and `AuthContext.tsx` after confirming zero UI/test callers across `frontend/` and `mobile/`. |

---

## 2. Modified Files Reviewed (25 Tracked Files)

- **Backend (8 files):** `backend/config/validateEnv.js`, `backend/controllers/auth.controller.js`, `backend/controllers/help.controller.js`, `backend/controllers/resource.controller.js`, `backend/routes/auth.route.js`, `backend/server.js`, `backend/utils/email.js`, `backend/utils/upload.js`
- **Frontend (9 files):** `frontend/src/components/pages/help/HelpCenter.jsx`, `frontend/src/components/pages/public/AboutUs.jsx`, `frontend/src/components/pages/public/ContactUs.jsx`, `frontend/src/components/pages/public/Landing.jsx`, `frontend/src/components/pages/public/PrivacyPolicy.jsx`, `frontend/src/components/pages/public/TermsAndConditions.jsx`, `frontend/src/context/AuthContext.jsx`, `frontend/src/services/authService.js`, `frontend/src/utils/constants.js`
- **Mobile (8 files):** `mobile/PLAY_STORE_READINESS.md`, `mobile/app.config.ts`, `mobile/package.json`, `mobile/package-lock.json`, `mobile/src/config/env.ts`, `mobile/src/context/AuthContext.tsx`, `mobile/src/screens/profile/ProfileAndHelpScreens.tsx`, `mobile/src/services/authService.ts`

*Minor observation during diff review:* `mobile/src/screens/profile/ProfileAndHelpScreens.tsx` still keeps `Phone` imported only for the user's editable profile Phone Number field (unrelated to Support Desk — expected). `npx expo config --type public --json` emitted the full valid config JSON, followed by a sandbox-only `EPERM` telemetry write warning on `C:\Users\erbha\.expo\state.json` (no effect on app config).

---

## 3. Exact Required Render `CORS_ORIGIN` Value

Set this environment variable on the **Render backend service** (`https://student-project-system-py2b.onrender.com`):

```env
CORS_ORIGIN=https://student-project-system-beta.vercel.app
```

- If you later attach a custom domain or actively test a fixed Vercel preview URL, supply a **comma-separated** list with no trailing slashes:
  ```env
  CORS_ORIGIN=https://student-project-system-beta.vercel.app,https://your-custom-domain.com
  ```
- Native Android requests (`SPS Academic`) send no `Origin` header and continue to pass regardless of `CORS_ORIGIN`.
- Confirm `NODE_ENV=production` is set on Render (note: earlier Render startup logs showed `Environment : development` — verify that in Render env vars, because the strict CORS whitelist and `validateEnv.js` production checks enforce strictly when `NODE_ENV === 'production'`).

---

## 4. Remaining Blockers & Exact Recommended Actions

### Blockers Before **Play Store Submission**
1. **Run full Backend Mocha test suite on Node 22 LTS** *(currently `NEEDS ATTENTION`)*
   - **Action:** Run the suite via GitHub Actions CI (`.github/workflows/ci.yml` uses `node-version: '22'`) OR install Node 22 LTS locally and execute:
     ```bash
     cd backend && NODE_ENV=test npx mocha --file tests/setup.js "tests/**/*.test.js" --exit
     ```
2. **Generate a new production `.aab` (`versionCode: 2`)** *(existing `.aab` predates source fixes)*
   - **Action:** Bump `android.versionCode` to `2` in `mobile/app.config.ts` (if `versionCode: 1` was already uploaded to Play Console), run `eas build --platform android --profile production`, and verify the rebuilt `.aab` manifest no longer lists `CAMERA` or `SYSTEM_ALERT_WINDOW`.
3. **Capture 6 genuine Android screenshots** *(blocked locally — no `adb`/emulator)*
   - **Action:** Install the build (or run in Expo Go / Android device) and save `login.png`, `dashboard.png`, `projects.png`, `meetings.png`, `resources.png`, and `all-menus.png` into `Google_Play_Store_Assets/screenshots/`.
4. **Provision isolated non-admin Student demo account** *(for Play Console App Access)*
   - **Action:** Create a dedicated `student` account with synthetic sample project/guide/meeting/HTTPS-resource data (no real PII, verified email / no pending OTP doc), and paste credentials **only** inside Play Console's encrypted **App access** field.

### Operational / Non-Blocking Follow-Ups
5. **Confirm `NODE_ENV=production` & `CORS_ORIGIN` on Render**, then deploy Render (backend) and Vercel (frontend) so live `/privacy`, `/contact`, `/help`, CORS, TLS, upload hardening, and rate limits take effect.
6. **Unused legacy `deleteAccount()` helpers:** **Resolved** — removed from `frontend/src/services/authService.js`, `frontend/src/context/AuthContext.jsx`, `mobile/src/services/authService.ts`, and `mobile/src/context/AuthContext.tsx`. No active deletion flows were affected.
7. **Post-launch architecture items:** Persistent object storage (S3 / Cloudflare R2 / Cloudinary or Render Persistent Disk) for `/uploads`, authenticated/signed file download URLs, retiring `?token=` query auth (currently used by web & mobile resource download links), and replacing reversible AES-CBC pending-OTP password storage with pre-hash.

---

## 5. Final Deployment-Readiness Decision

> **DECISION: `CONDITIONAL GO` FOR WEB/BACKEND DEPLOY — `HOLD` FOR GOOGLE PLAY SUBMISSION UNTIL 4 STEPS COMPLETE**

- **Web (Vercel) & Backend (Render):** **Ready to deploy** once you set **`CORS_ORIGIN=https://student-project-system-beta.vercel.app`** (and confirm **`NODE_ENV=production`**) in Render, and confirm the **Node 22 LTS Mocha suite** passes in CI or locally (`0` syntax errors, `0` frontend lint/build errors, `0` mobile TS/Jest errors, and all targeted runtime security checks passed).
- **Google Play Store submission:** **Hold** until you (1) rebuild the production `.aab` so the `CAMERA` / `SYSTEM_ALERT_WINDOW` blocks, monochrome notification icon, and mobile Support Desk fix are included, (2) verify the live `/privacy` page after Vercel deploy, (3) capture the 6 genuine Android screenshots, and (4) create the isolated Student reviewer demo account for Play Console App Access.
