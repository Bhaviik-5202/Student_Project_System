# Changelog

All notable changes to the **Student Project Management System (SPS)** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.4.0] - 2026-12-25

### Added
- **Native Mobile App (`mobile/`)**: React Native `0.88.2` + Expo SDK `58.1.5` + TypeScript `6.0.3` companion Android app (`com.bhavik.sps`) with React Navigation v7, Reanimated `4.7.1`, Secure Store JWT persistence, Light/Dark themes, offline detection, and EAS Build support.
- **`SPS3DLoader` Custom 3D Loader**: Reusable Reanimated 3D gyroscopic logo loader (`mobile/src/components/animations/SPS3DLoader.tsx`) using the official SPS logo (`assets/icon.png`), three counter-rotating tilted rings, specular sheen, and grounding shadow; integrated app-wide via `CircularLogoLoader` and `LoadingState`.
- **Automatic Unique Identifiers**: Backend-generated atomic **Enrollment Numbers** (`YY + DEPARTMENT_CODE + SEQUENCE`, e.g., `25CE001`, never reused after deletion) replacing Roll Number across Web, Mobile, and Backend, plus unique **Faculty IDs** (`FAC...`).
- **Permanent Account Deletion Workflow**: Authenticated in-app deletion requests (password verification + `DELETE` confirmation + pending cancellation), public web deletion request page (`/delete-account` with email OTP), real-time Admin notification/popup review, and 7-day automatic permanent deletion fallback.
- **Environment Templates**: Added `backend/.env.example`, `frontend/.env.example`, and `mobile/.env.example` placeholder templates.

### Changed
- **Strict Faculty RBAC Across Backend, Web & Mobile**:
  - Projects: Faculty see only assigned projects (`guide` / `coGuide`), may **add files** and evaluation reviews on assigned projects, and cannot create, edit, update progress, remove files, or delete projects.
  - Students: Faculty have read-only access to **all** students (no add, edit, delete, or project assignment).
  - Staff List: Restricted strictly to `admin` only (`GET /api/v1/staff` and UI routes/menus hidden from faculty).
  - Meetings: Faculty have read-only view of scheduled meetings (cannot create, edit, assign, or delete meetings).
- **Dynamic Project Options & Edit Project Parity**: Upgraded `GET /api/v1/projects/options` to aggregate all distinct normalized departments across `Project`, `ProjectType`, `User`, `Student`, and `Staff`, plus `meta` (`departments`, `categories`, `projectTypes`, `semesters`, `academicYears`, `statuses`). Synced Web (`ProjectProposal.jsx`) and Mobile (`ProjectFormScreen.tsx`) Edit modes with dynamic dropdowns, `status`, and `progress`.
- **Mobile Auth & Form Polish**: Removed back arrow from `RegisterScreen.tsx`, compacted layout so Create Account fits without scrolling in default view, enlarged the 3D `AnimatedLogo` to `md` with balanced spacing on `LoginScreen` and `RegisterScreen`, and added independent password visibility toggles.
- **Profile, Calendar & People Screens**: Fixed wrapping for long department names and roles on Web/Mobile Profile pages; removed header back arrows on `AddStudent`/`AddFaculty` and `Add` button on User Management; upgraded Mobile Edit Student/Faculty to open the full-detail form; fixed Meeting Calendar 7-column alignment with rounded blue square selection.
- **Documentation & `.gitignore`**: Updated all 12 Markdown docs and hardened root/frontend `.gitignore` files for Node, Vite, Expo, Android builds, keystores, and `.env.*` files.

### Fixed
- **Faculty Dashboard & Progress Analytics Crash**: Unwrapped `{ projects, pagination }` returned by `projectRepository.findAll()` in `backend/services/analytics.service.js` and `backend/services/student.service.js`.
- **Android Keyboard Blank Gap**: Replaced stale viewport height subtraction in `mobile/src/hooks/useKeyboard.ts` with live `measureInWindow` overlap detection wired through `ScreenContainer`, `KeyboardModalSheet`, `SelectPickerField`, `LoginScreen`, and `RegisterScreen`.
- **Duplicate Key Warning in `ProjectProposal.jsx`**: Removed duplicate `progress` property flagged by `vite build`.
- **GitHub Actions Mocha Failure (`tests/activity.test.js`)**: Updated test to authenticate as Admin for `200` and explicitly verify students receive `403` and unauthenticated callers receive `401`.

### Security
- **Removed Hardcoded Admin Password Fallback**: Eliminated the literal default password from `backend/config/validateEnv.js`, `backend/utils/seedAdmin.js`, and 6 Mocha test files; production startup now requires explicit `JWT_SECRET` and `SUPER_ADMIN_PASSWORD`.

---

## [1.3.0] - 2026-12-21

### App-Style Mobile Web UI & "All Menus" Launcher
- Replaced the mobile upper hamburger drawer on `< 768px` with a native-style identity header, floating bottom dock (`BottomNav.jsx`), spring-animated searchable `AllMenusModal.jsx`, centralized `mobileMenus.js`, and redesigned `MobileDashboard.jsx`.

---

## [1.2.1] - 2026-12-06

### Auth & Reset Password Polish
- Enhanced reset-password validation and success states with `FRONTEND_URL` resolution and production Vercel/Render URLs.

---

## [1.2.0] - 2026-08-10

### Student Academic Profile Flow & Performance
- Captured Department, Semester, and Academic Year during student signup (`GET /api/v1/auth/academic-options`) and preserved them through OTP verification.
- Added pooled Nodemailer transport, async OTP dispatch, compound MongoDB indexes, and in-memory domain MX caching.

---

## [1.1.0] - 2026-08-08

### UI/UX & Responsive Enhancements
- Introduced mobile-first responsive layouts, glassmorphic page headers, dropdown settings navigation, dynamic `BackToTop`, and `MobileFooter`.

---

## [1.0.0] - 2026-07-30

### Added
- Initial release with JWT authentication, OTP verification, bcrypt hashing, RBAC middleware, Admin/Faculty/Student dashboards, Projects, Meetings, Timelines, Resources, Analytics, Reports, Audit Logs, Settings, and Backups.
