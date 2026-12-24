# Student Project Management System (SPS)

![React](https://img.shields.io/badge/react-19.x-20232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![Vite](https://img.shields.io/badge/vite-6.x-646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-4.x-06B6D4.svg?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-SDK_58-000020.svg?style=for-the-badge&logo=expo&logoColor=white)
![NodeJS](https://img.shields.io/badge/node.js-18+-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/express.js-5.x-404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Local-4ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue.svg?style=for-the-badge)

A full-stack academic platform for managing student project lifecycles, teams, faculty guides, meetings, timelines, resources, analytics, and user access across **Web (React 19 + Vite 6 + Tailwind 4)**, **Backend API (Express 5 + MongoDB)**, and **Native Mobile (React Native 0.88 + Expo SDK 58 + TypeScript)**.

- **Live Web Frontend**: https://student-project-system-beta.vercel.app
- **Live Backend API**: https://student-project-system-py2b.onrender.com/api/v1

---

## Key Features

- **Unique Academic Identifiers**: Automatic, atomic, backend-generated **Enrollment Numbers** (`YY + DEPARTMENT_CODE + SEQUENCE`, e.g., `25CE001`, never reused after deletion) and unique **Faculty IDs** (`FAC...`).
- **Role-Based Access Control (RBAC)** enforced on Backend, Web, and Mobile:
  - **Admin (`admin`)**: Full system administration — users, students, faculty/staff, projects & assignments, project types, meetings/calendar, timelines/milestones, resources, analytics, reports, audit logs, system settings, backups, batch operations, and account deletion review.
  - **Faculty (`faculty`)**: Faculty dashboard, **read-only view of assigned projects** (can **add files** and evaluation reviews on assigned projects; cannot create, edit, update progress, remove files, or delete projects), **read-only view of all students** (no add/edit/delete/assign; no Staff List access), and **read-only view of scheduled meetings** (cannot create, edit, assign, or delete meetings).
  - **Student (`student`)**: Student dashboard, assigned projects (read-only + evaluation reviews), meetings, timelines & milestones, resources, notifications, profile, and account deletion request submission.
- **Dynamic Project Options API**: `GET /api/v1/projects/options` dynamically aggregates all departments, categories, project types, semesters, academic years, and status values from MongoDB.
- **Authentication & Compliance**: Email OTP verification, password reset, live current-password verification, change password, **permanent account deletion request workflow** (with user cancellation, admin review popup, and automatic deadline fallback), and public deletion request page.
- **Native Expo Mobile App (`mobile/`)**: Direct Login/Register flow (with no-scroll Create Account and simultaneous field validation), custom **`SPS3DLoader`** Reanimated 3D gyroscopic logo loader, animated tab bar, smart Android keyboard overlap handling, dedicated Profile/Notifications screens, Light/Dark themes, and Expo Secure Store JWT persistence.

---

## Technology Stack

- **Web (`frontend/`)**: React 19, Vite 6, Tailwind CSS 4, React Router 7, Motion 12, Recharts 3, Lucide React, Three.js (lazy), Axios, `xlsx`
- **Mobile (`mobile/`)**: React Native 0.88, Expo SDK 58, TypeScript 6, React Navigation 7, Reanimated 4, Gesture Handler, Expo Linear Gradient / Secure Store / Document Picker / Notifications
- **Backend (`backend/`)**: Node.js 18+, Express 5, Mongoose 9, JWT, Bcrypt (12 rounds), Helmet, Compression, CORS, Express Rate Limit, Express Validator, Multer, Nodemailer / Brevo / Resend, Swagger, Winston
- **Database**: MongoDB (Local or MongoDB Atlas)

---

## Repository Structure

```text
Student_Project_System/
├── backend/       # Express 5 REST API (controllers, services, repositories, models, tests)
├── frontend/      # React 19 + Vite 6 + Tailwind CSS 4 web app
├── mobile/        # React Native + Expo SDK 58 TypeScript mobile app
├── .github/       # CI workflow (frontend, backend, mobile)
├── INSTALL.md     # Local setup & troubleshooting
├── DEPLOYMENT.md  # Deployment instructions
├── CHANGELOG.md   # Release history
└── README.md
```

---

## Local Setup & Database Configuration

### Prerequisites
- Node.js `>= 18` (LTS recommended) and npm `>= 9`
- MongoDB running locally (`mongodb://127.0.0.1:27017`) **or** a MongoDB Atlas cluster URI

### 1. Backend API
```bash
cd backend
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
# Edit backend/.env and set MONGO_URI, JWT_SECRET, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD
npm run dev
```
- API base URL: `http://localhost:5000/api/v1`
- Swagger API docs: `http://localhost:5000/api-docs`
- Required production variables: `MONGO_URI`, `JWT_SECRET`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` (see [backend/.env.example](backend/.env.example)).

### 2. Web Frontend
```bash
cd frontend
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
# Set VITE_API_URL=http://localhost:5000/api/v1
npm run dev -- --port 5173
```
*(Pass `-- --port 5173` so Vite does not collide with the backend on port `5000`.)*

### 3. Mobile App (Expo Go)
```bash
cd mobile
npm install
cp .env.example .env   # Optional: set EXPO_PUBLIC_API_URL=http://<LAN_IP>:5000/api/v1 for local backend
npx expo start
```

---

## API Route Modules (`/api/v1`)

`/auth` • `/users` • `/students` • `/staff` • `/projects` • `/timelines` • `/meetings` • `/resources` • `/notifications` • `/activities` • `/analytics` • `/reports` • `/admin` • `/settings` • `/auditlogs` • `/faqs` • `/help` • `/contact` • `/health`

---

## Testing, Linting & Builds

```bash
# Backend syntax & Mocha tests
cd backend && node --check server.js && npm test

# Frontend lint & production build
cd frontend && npm run lint && npm run build

# Mobile TypeScript check & Jest unit tests
cd mobile && npm run typecheck && npm test -- --ci
```

---

## Documentation

- [Installation Guide](INSTALL.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Changelog](CHANGELOG.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Frontend README](frontend/README.md)
- [Backend README](backend/README.md)
- [Backend Architecture](backend/ARCHITECTURE.md)
- [Backend Structure](backend/STRUCTURE.md)
- [Mobile README](mobile/README.md)
- [Play Store Readiness Checklist](mobile/PLAY_STORE_READINESS.md)
- [Mobile Agent Guide](mobile/AGENTS.md)

---

## Security Notes

- Never commit `.env` files, API keys, SMTP passwords, database URIs, keystores, or build binaries (`.aab`/`.apk`).
- All secrets are ignored via [.gitignore](.gitignore); copy the `.env.example` templates in each directory for local setup.
- On startup in `NODE_ENV=production`, the backend refuses to boot unless `JWT_SECRET` and `SUPER_ADMIN_PASSWORD` are explicitly provided via environment variables.
