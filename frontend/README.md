# Student Project System – Frontend Application

![React](https://img.shields.io/badge/React-19.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.x-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-12.x-0055FF?style=for-the-badge&logo=framer&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-3.x-22B5BF?style=for-the-badge&logo=react&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7.x-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)

The **Student Project System** frontend is a responsive **React 19** web application built with **Vite 6** and **Tailwind CSS 4**. It serves both a full desktop workspace and a native-feeling app-style mobile web interface (`< 768px`) for **Admins**, **Faculty**, and **Students**.

- **Live Web App**: https://student-project-system-beta.vercel.app

---

## ✨ Core Highlights

### 📱 App-Style Mobile View (`< 768px`)
- **Clean Mobile Header (`Header.jsx`)**: Upper hamburger menu and slide-out drawer removed on mobile. Shows the user's circular avatar (links to `/profile`), full name, academic subtitle (`rollNumber • department • semester` / faculty ID & designation / admin label), circular theme toggle, and notifications bell.
- **Floating Bottom Dock (`BottomNav.jsx`)**: Compact dock with `Home`, `Projects`, `Meetings`, `Library`, and a highlighted **All Menus** (`LayoutGrid`) pop trigger accessible from every page.
- **Pop-Animated Full-Screen Menus (`AllMenusModal.jsx`)**: Triggered with a spring pop animation (`motion/react` `AnimatePresence`), featuring a live **Search Menu** bar, role-filtered **3-column pastel-tinted icon grid** across every authorized route (`config/mobileMenus.js`), active-route ring highlights, `Escape` & scroll-lock support, and Sign Out button.
- **Redesigned Mobile Dashboard (`MobileDashboard.jsx`)**:
  - Search Menu pill launcher bar
  - Horizontally scrollable circular quick-access shortcuts with a hairline divider and pinned **All Menus** button
  - Vertical connected timeline **Today's Schedule** card with date header, progress pill, and collapsible **Show More** toggle
  - Role-aware **Spotlight Card** with a 3-column metrics strip
  - Compact Updates & Alerts, Project Progress, Admin System Metrics, Recent Activity, and a Refresh pill

### 🖥️ Desktop Workspace (`>= 768px`)
- Preserves the full `Header` (with quick actions, calendar dropdown, global search shortcut `Ctrl+K`, theme toggle, notifications, and user menu), secondary `TopNav` dropdown navigation bar, rich dashboards, data tables, and full/minimal footers.

### 🎓 Student Academic Profile & Core Workflows
- Captures **Department**, **Semester**, and **Academic Year** during Student registration via `GET /api/v1/auth/academic-options` and preserves them through OTP verification.
- Displays academic badges across `StudentsList.jsx`, `UserForm.jsx`, `Profile.jsx`, and the mobile header.
- Complete modules for Projects, Project Groups, Guide Allocation, Project Types, Timelines/Gantt/Milestones/Roadmaps/Sprints, Meetings & Calendar, Resources/Documents/Templates/Tutorials, Analytics/Grades/Reports/Export, Audit Logs, Backups, Batch Operations, Permissions, System Settings, Help Center, FAQ, Knowledge Base, User Guide, Feedback, Status, Contact, Privacy, and Terms.

### ⚡ Performance & Theme System
- Route-level lazy loading in `src/routes/AppRoutes.jsx` and lazy-loaded Three.js `AnimatedBackground.jsx`.
- Dark & Light theme switching with Tailwind CSS v4 `@variant dark` support.
- Toast notifications via `react-hot-toast` and custom `ErrorBoundary` + skeletons.

---

## 🛠️ Technology Stack

| Category | Library | Purpose |
| :--- | :--- | :--- |
| **Core Framework** | **React 19** (`^19.0.1`) | UI components and hooks |
| **Build Tool** | **Vite 6** (`^6.2.3`) | Dev server HMR and production bundling |
| **Styling** | **Tailwind CSS 4** (`@tailwindcss/vite`) | Utility styling and dark mode |
| **Routing** | **React Router DOM 7** (`^7.18.1`) | Client routing & role-guarded routes |
| **Animations** | **Motion 12** (`motion/react`) | Pop-animated mobile menus & page transitions |
| **Charts** | **Recharts 3** (`^3.10.0`) | Analytics & dashboard visualizations |
| **3D Background** | **Three.js / R3F / Drei** | Lazy-loaded `AnimatedBackground` |
| **Icons** | **Lucide React** (`^0.546.0`) | Vector icon library |
| **HTTP Client** | **Axios** (`^1.18.1`) | REST client with JWT interceptors |
| **Notifications & Export** | **react-hot-toast**, **xlsx**, **nprogress** | Toasts, spreadsheet exports, route progress |

---

## 📁 Directory Structure

```text
frontend/
├── src/
│   ├── assets/
│   │   ├── images/              # Logos & illustrations
│   │   └── styles/              # global.css, theme.css, projects.css, admin.css, meetings.css, mobile.css
│   ├── components/
│   │   ├── common/              # Header, TopNav, BottomNav, AllMenusModal, Footer, MobileFooter, BackToTop, PageHeader, PageTransition, ProtectedRoute, PublicRoute, Skeleton, SplashScreen, ErrorBoundary, CustomToaster, header/*
│   │   ├── layout/              # MainLayout.jsx, AuthLayout.jsx, AnimatedBackground.jsx
│   │   ├── pages/
│   │   │   ├── admin/           # AdminDashboard, UserManagement, UserForm, PermissionsManager, SystemSettings, BackupRestore, AuditLog, BatchOperations
│   │   │   ├── analytics/       # AnalyticsDashboard, GradeDistribution, PerformanceMetrics, ProgressAnalytics, UsageStatistics, Visualizations
│   │   │   ├── auth/            # Login, Register, VerifyOTP, ForgotPassword, ResetPassword
│   │   │   ├── dashboard/       # Dashboard, MobileDashboard, RecentActivity, UpcomingMeetings, ProgressVisualization, SystemMetrics
│   │   │   ├── help/            # HelpCenter, FAQ, KnowledgeBase, UserGuide
│   │   │   ├── meetings/        # MeetingList, MeetingCalendar, MeetingForm, MeetingDetails
│   │   │   ├── notifications/   # NotificationsPage
│   │   │   ├── projects/        # ProjectDashboard, ProjectList, ProjectDetails, ProjectProposal, ProjectTypes, ProjectArchitectureForm, ProjectGroups, GuideAllocation
│   │   │   ├── public/          # Landing, AboutUs, ContactUs, Documentation, SystemStatus, Feedback, PrivacyPolicy, TermsAndConditions
│   │   │   ├── reports/         # Reports, ExportOptions
│   │   │   ├── resources/       # ResourceBrowser, DocumentLibrary, ResourceDetails, ResourceUpload, TemplateLibrary, TutorialVideos, ResourceModals
│   │   │   ├── settings/        # Profile, ProfileSettings, Settings
│   │   │   ├── students/        # StudentsList, StudentForm, StudentFilters, Staff, StaffForm
│   │   │   └── timeline/        # ProjectTimeline, MilestoneTracker, GanttChart, RoadmapViewer, SprintPlanner, TimelineEditor
│   │   └── ui/                  # Badge, Button, Calendar, Card, EmptyState, ErrorState, FormComponents, Input, LoadingSpinner, Modal, PageHeader, SearchInput, SectionHeader, Select, StatisticsCard, StatusBadge, Table
│   ├── config/
│   │   ├── mobileMenus.js       # Role-filtered mobile full-menu catalog & dashboard shortcuts
│   │   ├── navigation.js        # Desktop TopNav configuration
│   │   └── roles.js             # Role constants & combinations
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── MobileMenuContext.jsx
│   │   ├── NotificationContext.jsx
│   │   ├── ThemeContext.jsx
│   │   └── themeContextUtils.jsx
│   ├── hooks/                   # useAuth, useTheme, useProjects, useNotification, useScreenSize
│   ├── routes/
│   │   └── AppRoutes.jsx        # Route definitions & ProtectedRoute RBAC guards
│   ├── services/                # admin, analytics, auditlog, auth, meeting, project, report, resource, setting, staff, student, timeline
│   ├── utils/                   # api.js, constants.js, helpers.js, eventBus.js, exportUtils.js
│   ├── App.jsx                  # SplashScreen, ScrollToTop, RouteProgressBar, AppRoutes
│   └── index.css                # Tailwind v4 entry point & CSS imports
├── vite.config.js               # Vite 6 & Tailwind v4 plugin config
└── package.json                 # Dependencies & scripts
```

---

## 🚦 Getting Started

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_APP_NAME=Student Project System
```

Run locally (pass `--port 5173` when running alongside the backend on port `5000`, since `vite.config.js` defaults to `port: 5000, strictPort: true`):

```bash
npm run dev -- --port 5173
```

Other scripts:
```bash
npm run build     # Build production bundle to dist/
npm run preview   # Preview built bundle locally
npm run lint      # Run ESLint
npm run format    # Format with Prettier + Tailwind plugin
```

---

## 🔒 Authentication & RBAC

- JWT tokens are attached to protected requests via Axios interceptors (`Authorization: Bearer <token>`).
- Routes in `src/routes/AppRoutes.jsx` and menus in `src/config/mobileMenus.js` / `src/config/navigation.js` respect `admin`, `faculty`, and `student` role boundaries (authoritative enforcement lives in the Express backend).

---

## 📝 License

Distributed under the MIT License. See [LICENSE](../LICENSE) for details.
