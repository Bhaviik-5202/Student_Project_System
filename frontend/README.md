# Student Project System – Frontend Web Application

![React](https://img.shields.io/badge/React-19.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.x-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-12.x-0055FF?style=for-the-badge&logo=framer&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-3.x-22B5BF?style=for-the-badge&logo=react&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7.x-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)

Responsive **React 19** web application built with **Vite 6** and **Tailwind CSS 4**, serving both Desktop and app-style Mobile Web (`< 768px`) interfaces for **Admins**, **Faculty**, and **Students**.

- **Live Web App**: https://student-project-system-beta.vercel.app

---

## Core Highlights

- **App-Style Mobile Web (`< 768px`)**: Identity header, translucent animated `BottomNav.jsx` dock, spring-animated searchable `AllMenusModal.jsx` (9 exact ordered categories in `config/mobileMenus.js`), and redesigned `MobileDashboard.jsx`.
- **Desktop Workspace (`>= 768px`)**: Full `Header`, `TopNav` dropdown bar, dashboards, data tables, and responsive forms.
- **Unique Academic IDs & Profiles**: Displays backend-generated **Enrollment Number** (`YY+DEPT+SEQ`) and **Faculty ID** across `StudentsList.jsx`, `Staff.jsx`, `UserManagement.jsx`, and `Profile.jsx` (with clean text wrapping for long department names and roles).
- **Dynamic Project Forms (`ProjectProposal.jsx`)**: Loads **Department**, **Domain Category**, **Project Type**, **Semester**, **Academic Year**, and **Project Status** dynamically from `GET /api/v1/projects/options` (including `meta`), with full Edit mode support (`status` + `progress` slider) and preselected saved values.
- **Meeting Calendar & Details (`MeetingCalendar.jsx`, `MeetingDetails.jsx`)**: Month, Week, and Day views with rounded blue square date selection and `notes` / `outcomes` fields.
- **Account Deletion & Legal Compliance**: Authenticated deletion request under Settings and public `/delete-account` web portal (`DeleteAccount.jsx`) with email OTP verification.
- **Role-Based Help Center**: `roleHelpContent.js` ensures students never see admin/system details; includes `SupportTicket.jsx` and removes the legacy Knowledge Base page.

---

## Role-Based Access (`config/roles.js` & `routes/AppRoutes.jsx`)

- **Admin**: Full access to all management, analytics, system configuration, backups, batch operations, deletion request review, Staff List, User Management (no Add button — use Add Student / Add Faculty), Projects, and Meetings.
- **Faculty**: Faculty dashboard, **assigned projects only** (read-only + attach files & add reviews; no Update Progress or Delete), **all students read-only**, **meetings read-only** (`/meetings/new` & `/meetings/:id/edit` restricted to Admin), and **no Staff List access**.
- **Student**: Student dashboard, assigned projects (read-only + reviews), meetings, timeline/milestones, resources, profile, role-scoped help, and account deletion requests.

---

## Directory Structure

```text
frontend/
├── src/
│   ├── assets/
│   │   ├── images/          # Logos & visual assets
│   │   └── styles/          # global.css, theme.css, projects.css, admin.css, meetings.css, mobile.css
│   ├── components/
│   │   ├── common/          # Header, TopNav, BottomNav, AllMenusModal, Footer, MobileFooter, Mobile3DLoader, PageHeader, ProtectedRoute, PublicRoute, SplashScreen, ErrorBoundary, etc.
│   │   ├── layout/          # MainLayout.jsx, AuthLayout.jsx, AnimatedBackground.jsx
│   │   ├── pages/
│   │   │   ├── admin/       # AdminDashboard, UserManagement, UserForm, PermissionsManager, SystemSettings, BackupRestore, AuditLog, BatchOperations
│   │   │   ├── analytics/   # AnalyticsDashboard, GradeDistribution, PerformanceMetrics, ProgressAnalytics, UsageStatistics, Visualizations
│   │   │   ├── auth/        # Login, Register, VerifyOTP, ForgotPassword, ResetPassword
│   │   │   ├── dashboard/   # Dashboard, MobileDashboard, RecentActivity, UpcomingMeetings, ProgressVisualization, SystemMetrics
│   │   │   ├── help/        # HelpCenter, FAQ, roleHelpContent.js, SupportTicket, UserGuide
│   │   │   ├── meetings/    # MeetingList, MeetingCalendar, MeetingForm, MeetingDetails
│   │   │   ├── notifications/
│   │   │   ├── projects/    # ProjectDashboard, ProjectList, ProjectDetails, ProjectProposal, ProjectTypes, ProjectArchitectureForm, ProjectGroups, GuideAllocation
│   │   │   ├── public/      # Landing, AboutUs, ContactUs, DeleteAccount, Documentation, Feedback, PrivacyPolicy, SystemStatus, TermsAndConditions
│   │   │   ├── reports/     # Reports, ExportOptions
│   │   │   ├── resources/   # ResourceBrowser, DocumentLibrary, ResourceDetails, ResourceUpload, TemplateLibrary, TutorialVideos, ResourceModals
│   │   │   ├── settings/    # Profile, ProfileSettings, Settings
│   │   │   ├── students/    # StudentsList, StudentForm, StudentFilters, Staff, StaffForm
│   │   │   └── timeline/    # ProjectTimeline, MilestoneTracker, GanttChart, RoadmapViewer, SprintPlanner, TimelineEditor
│   │   └── ui/              # Badge, Button, Calendar, Card, Input, Modal, SearchInput, Select, StudentSelector, Table, etc.
│   ├── config/              # mobileMenus.js, navigation.js, roles.js
│   ├── context/             # AuthContext, MobileMenuContext, NotificationContext, ThemeContext, themeContextUtils
│   ├── hooks/               # useAuth, useNotification, useProjects, useScreenSize, useTheme
│   ├── routes/              # AppRoutes.jsx
│   ├── services/            # 12 API service modules
│   ├── utils/               # api.js, constants.js, eventBus.js, exportUtils.js, helpers.js, preferences.js, toast.js
│   ├── App.jsx
│   └── index.css
├── .env.example             # VITE_API_URL & VITE_APP_NAME template
├── vite.config.js
└── package.json
```

---

## Getting Started

```bash
cd frontend
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
# Set VITE_API_URL=http://localhost:5000/api/v1
npm run dev -- --port 5173
```

Other scripts:
```bash
npm run lint      # ESLint check
npm run build     # Production build to dist/
npm run preview   # Preview built bundle
npm run format    # Prettier + Tailwind plugin
```

---

## License

Distributed under the MIT License. See [LICENSE](../LICENSE) for details.
