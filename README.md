# 🎓 Student Project Management System

![React](https://img.shields.io/badge/react-19.x-20232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![Vite](https://img.shields.io/badge/vite-6.x-646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-4.x-06B6D4.svg?style=for-the-badge&logo=tailwindcss&logoColor=white)
![NodeJS](https://img.shields.io/badge/node.js-18+-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/express.js-5.x-404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Local-4ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue.svg?style=for-the-badge)

A full-stack web application designed for academic institutions to manage student project lifecycles, team allocations, faculty guide assignments, evaluations, meetings, resources, and administrative oversight. Built with **React 19**, **Vite 6**, **Tailwind CSS 4**, **Node.js / Express 5**, and **MongoDB (Mongoose 9)**.

- **Live Frontend**: https://student-project-system-beta.vercel.app
- **Live Backend API**: https://student-project-system-py2b.onrender.com/api/v1

---

## 🌟 Key Features

### 🎓 End-to-End Student Academic Profile Flow
- **Registration Integration**: Captures required **Department**, **Semester** (`Semester 1`–`Semester 8`), and **Academic Year** during student signup.
- **Dynamic Academic Options**: Serves active database departments and academic terms via `GET /api/v1/auth/academic-options`.
- **OTP Verification Flow**: Preserves student academic details across 6-digit email OTP verification (`POST /api/v1/auth/verify-otp` / `resend-otp`).
- **Academic Profile Visibility**: Displays department, semester, and academic year across Student Directory (`StudentsList.jsx`), Admin User Management (`UserForm.jsx`), Profile (`Profile.jsx`), and the mobile identity header.

### 📱 App-Style Responsive Mobile Experience (`< 768px`)
- **Clean Mobile Header**: Replaces the upper hamburger drawer with a native-style user identity header (avatar linking to `/profile`, full name, academic subtitle, theme toggle, and notifications bell).
- **Floating Bottom Navigation Dock**: Compact bottom dock (`Home`, `Projects`, `Meetings`, `Library`) with a highlighted **All Menus** trigger button.
- **Pop-Animated Full-Screen "All Menus" Overlay (`AllMenusModal.jsx`)**: Spring pop animation powered by `motion/react`, live **Search Menu** bar, and a 3-column pastel-tinted icon grid covering every route authorized for the user's role.
- **Mobile Dashboard (`MobileDashboard.jsx`)**: Includes a Search Menu pill bar, horizontally scrollable circular quick-access shortcuts with a pinned **All Menus** button, a vertical connected timeline **Today's Schedule** card with collapsible **Show More**, a role-aware **Spotlight Card** with a 3-column metrics strip, compact alerts, project progress, and recent activity.
- **Desktop Layout (`>= 768px`)**: Preserves the full `Header`, secondary `TopNav` dropdown bar, rich dashboards, and full/minimal footers.

### ⚡ Performance & Security Architecture
- **Asynchronous Email & SMTP Pooling**: Singleton pooled Nodemailer transport (`pool: true`) with background OTP dispatch and in-memory domain MX caching.
- **Fast Queries & Compound Indexes**: Paginated endpoints and compound MongoDB indexes on key `User`, `Project`, and `Notification` queries.
- **Lazy-Loaded Chunks**: Route-level code splitting plus lazy-loaded Three.js `AnimatedBackground` so the initial bundle stays lightweight.
- **Hardened API**: JWT authentication, RBAC middleware, `helmet`, `compression`, `express-rate-limit`, `express-validator`, Winston logging, and immutable Super Admin protection.

---

## 👥 User Roles & Access Control (RBAC)

1. **Admin (`admin`)**: System oversight, user & staff management, project CRUD, groups, guide allocation, project types, timelines/Gantt/sprints, analytics & reports, permissions, audit logs, system settings, backups, and batch operations.
2. **Faculty (`faculty`)**: Faculty dashboard, assigned project tracking, progress updates, evaluation reviews, student directory read access, meetings, reports, and resource access.
3. **Student (`student`)**: Student dashboard, assigned project view, milestones & timelines, meetings, resource library/templates/tutorials, notifications, feedback, and profile/settings.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), React Router DOM 7, Motion 12 (`motion/react`), Recharts 3, Lucide React, Three.js (lazy background), Axios, React Hot Toast, `xlsx`
- **Backend**: Node.js 18+, Express 5, Mongoose 9, JWT, Bcrypt, Helmet, Compression, CORS, Express Rate Limit, Express Validator, Multer, Nodemailer, Swagger (`swagger-jsdoc` / `swagger-ui-express`), Winston
- **Database**: MongoDB (Atlas or Local)
- **Testing & Linting**: Mocha, Chai, Supertest, `mongodb-memory-server` (`backend/tests/`), ESLint & Prettier

---

## 📁 Repository Structure

```text
Student_Project_System/
├── backend/                  # Express 5 REST API (Standalone Node & Vercel Serverless)
│   ├── config/               # db.js, swagger.js, validateEnv.js
│   ├── controllers/          # 19 HTTP request controllers
│   ├── middleware/           # auth, role RBAC, adminGuard, validator, errorHandler, logger
│   ├── models/               # 16 Mongoose schemas & indexes
│   ├── repositories/         # 12 data access repositories
│   ├── routes/               # /api/v1 route loader & 19 route modules
│   ├── scripts/              # Utility & diagnostic scripts
│   ├── services/             # 15 business logic services
│   ├── tests/                # Mocha / Chai / Supertest integration tests
│   ├── utils/                # Email pool, templates, JWT, upload, response, logger, seeders
│   ├── server.js             # Express app entry & server listener
│   ├── vercel.json           # Serverless deployment config
│   ├── ARCHITECTURE.md       # System architecture & diagrams
│   ├── STRUCTURE.md          # Layered folder breakdown
│   └── README.md             # Backend API documentation
├── frontend/                 # React 19 Single Page Application (Vite 6)
│   ├── src/
│   │   ├── assets/           # Stylesheets (global, theme, mobile, modules) & images
│   │   ├── components/       # common/, layout/, pages/, ui/
│   │   ├── config/           # navigation.js, mobileMenus.js, roles.js
│   │   ├── context/          # Auth, Theme, Notification, MobileMenu contexts
│   │   ├── hooks/            # useAuth, useTheme, useProjects, useNotification, useScreenSize
│   │   ├── routes/           # AppRoutes.jsx
│   │   ├── services/         # Axios API service modules
│   │   └── utils/            # API instance, constants, helpers, exportUtils, eventBus
│   ├── vite.config.js        # Vite 6 build & dev server config
│   └── README.md             # Frontend application documentation
├── application-04df9c07-ee21-4b57-a8d5-53b65abd1e4c.aab  # Retained Android App Bundle artifact
├── README.md                 # Project overview
├── INSTALL.md                # Local setup & troubleshooting guide
├── DEPLOYMENT.md             # Production deployment guide
├── CHANGELOG.md              # Release & change history
├── CONTRIBUTING.md           # Contribution guidelines
└── LICENSE                   # MIT License
```

> **Note**: The standalone React Native / Expo `mobile/` directory was removed in commit `dd17829` in favor of the responsive mobile web experience inside `frontend/`. The previously built `.aab` file remains in the repository root as an archive artifact.

---

## 🌐 Key API Modules (`/api/v1`)

All REST endpoints are mounted under `/api/v1` via [backend/routes/index.js](backend/routes/index.js):

`/auth` • `/users` • `/students` • `/staff` • `/projects` • `/timelines` • `/meetings` • `/resources` • `/notifications` • `/activities` • `/analytics` • `/reports` • `/admin` • `/settings` • `/auditlogs` • `/faqs` • `/help` • `/contact` • `/health`

---

## ⚡ Quick Start

### 1. Backend
```bash
cd backend
npm install
# Create backend/.env (see INSTALL.md for variables)
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
# Create frontend/.env with VITE_API_URL=http://localhost:5000/api/v1
npm run dev -- --port 5173
```
*(Passing `--port 5173` avoids conflicting with the backend on port `5000`, since `frontend/vite.config.js` defaults to `port: 5000`.)*

---

## 🧪 Testing & Quality Checks

```bash
# Backend integration tests
cd backend && npm test

# Frontend lint & production build
cd frontend && npm run lint
cd frontend && npm run build
```

---

## 📄 Documentation Links

- [Frontend README](frontend/README.md)
- [Backend README](backend/README.md)
- [Backend Architecture](backend/ARCHITECTURE.md)
- [Backend Structure](backend/STRUCTURE.md)
- [Installation Guide](INSTALL.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Changelog](CHANGELOG.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [MIT License](LICENSE)
