# 📜 Changelog

All notable changes to the **Student Project Management System** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.3.0] - 2026-12-21

### 📱 App-Style Mobile Web UI & "All Menus" Launcher
- **Clean Mobile Header (`Header.jsx`)**: Removed the mobile upper hamburger menu button and `MobileSidebar` drawer on viewports `< 768px`, replacing them with a native-style user identity header (avatar linking to `/profile`, full name, academic subtitle, circular theme toggle, and notifications bell). Desktop header and `TopNav` remain unchanged.
- **Pop-Animated Full-Screen Menus Overlay (`AllMenusModal.jsx`)**: Added a full-screen searchable menu overlay powered by `motion/react` spring pop animations (`AnimatePresence`), 3-column pastel-tinted rounded icon tiles, active route highlight rings, `Escape` / body scroll lock handling, and Sign Out button.
- **Centralized Mobile Menu Catalog (`mobileMenus.js` & `MobileMenuContext.jsx`)**: Added role-filtered menu definitions covering all authorized routes across Workspace, Projects & Teams, Timeline & Progress, Meetings & Schedule, Resources & Library, People & Access, Analytics & Reports, System Administration, and Help & Support.
- **Floating Bottom Dock Update (`BottomNav.jsx`)**: Replaced the 5th slot with a highlighted **All Menus** (`LayoutGrid`) launcher button so the full menu is one tap away on every mobile screen.
- **Mobile Dashboard Redesign (`MobileDashboard.jsx`)**: Added a Search Menu launcher pill, horizontally scrollable circular quick-access shortcuts with a pinned **All Menus** pop button, a vertical connected timeline **Today's Schedule** card with collapsible **Show More**, a role-aware **Spotlight Card** with a 3-column metrics strip, compact Alerts, Project Progress, Admin System Metrics, Recent Activity, and a Refresh pill.
- **Mobile CSS Polish (`mobile.css`)**: Added `.no-touch-target` and `.all-menus-search` exemptions so compact pill buttons and search icon padding render cleanly on mobile.

### 🧹 Repository Cleanup
- **Removed `mobile/` Directory (`dd17829`)**: Removed the unused standalone Expo / React Native `mobile/` folder in favor of the responsive mobile web experience inside `frontend/` (retaining the root `.aab` artifact).

### 📝 Documentation Sync
- **Updated All Markdown Files**: Synchronized `README.md`, `CHANGELOG.md`, `INSTALL.md`, `DEPLOYMENT.md`, `CONTRIBUTING.md`, `frontend/README.md`, `backend/README.md`, `backend/ARCHITECTURE.md`, and `backend/STRUCTURE.md` with exact package versions (React 19, Vite 6, Tailwind 4, Express 5, Mongoose 9), real file structures, environment variable names (`MONGO_URI`), local dev port guidance, and the new mobile web navigation architecture.

---

## [1.2.1] - 2026-12-06

### 🔐 Auth & Reset Password Polish
- **Reset Password Flow**: Added strength validation, improved success state handling, and updated `auth` service / environment validation (`validateEnv.js`) for reliable reset links using `FRONTEND_URL`.
- **Production URL Integration**: Configured production frontend (`https://student-project-system-beta.vercel.app`) and backend (`https://student-project-system-py2b.onrender.com`) URLs.

---

## [1.2.0] - 2026-08-10

### 🎓 Student Academic Profile Flow
- **Student Signup Integration**: Added required **Department**, **Semester** (`Semester 1`–`Semester 8`), and **Academic Year** fields to Student registration.
- **Dynamic Academic Options Endpoint**: Added public `GET /api/v1/auth/academic-options` endpoint to serve dynamic database departments and academic terms.
- **OTP Academic Persistence**: Updated OTP verification model and services to preserve student academic details through verification and user creation.
- **Admin Student Management**: Integrated Department, Semester, and Academic Year fields in `UserForm.jsx`.
- **Academic Badges & Profile**: Rendered Academic Year and Semester badges across Student Directory (`StudentsList.jsx`) and Profile Settings (`Profile.jsx`).

### ⚡ System Performance & Sub-200ms API Optimization
- **Nodemailer Singleton Transporter Pool**: Refactored email utility to cache and reuse a pooled SMTP transporter (`pool: true`).
- **Asynchronous OTP Email Dispatch**: Persists 6-digit OTP in MongoDB before returning fast HTTP response and dispatching email in the background.
- **Fast Admin Dashboard**: Added pagination (`limit: 5`) and projections to avoid fetching full collections on initial render.
- **Compound MongoDB Indexing**: Added compound indexes on `User`, `Project`, and `Notification`.
- **In-Memory Domain MX Cache**: Added MX caching to eliminate redundant DNS lookups during email validation.

---

## [1.1.0] - 2026-08-08

### ✨ UI/UX & Responsive Enhancements
- **Mobile-First Layout Redesign**: Introduced tailored mobile layouts, glassmorphic PageHeaders, dropdown settings navigation on small viewports, dynamic `BackToTop` footer-clearance logic, and `MobileFooter`.

---

## [1.0.0] - 2026-07-30

### 🎉 Added
- **Authentication & Security**: JWT Bearer auth, OTP verification, bcrypt hashing, and RBAC middleware.
- **Admin, Faculty & Student Modules**: Dashboards, User/Staff/Student management, Projects, Guide Allocation, Meetings, Timelines, Resources, Analytics, Reports, Audit Logs, System Settings, and Backups.
- **Interactive UI**: Dark/Light theme system, responsive styling, and loading/empty/error states.
