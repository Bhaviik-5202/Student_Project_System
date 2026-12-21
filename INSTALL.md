# 📦 Local Development & Installation Guide

Step-by-step instructions to set up and run the **Student Project Management System** locally.

---

## 📋 Prerequisites

- **Node.js**: `v18.0.0` or higher (LTS recommended)
- **npm**: `v9.0.0` or higher
- **MongoDB**: Local MongoDB server (`mongodb://127.0.0.1:27017`) or MongoDB Atlas connection string *(if unset in dev, tests use `mongodb-memory-server`)*
- **Git**

---

## 🛠️ Step-by-Step Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Bhaviik-5202/Student_Project_System.git
cd Student_Project_System
```

---

### 2. Backend API Setup

```bash
cd backend
npm install
```

Create `backend/.env` manually (no `.env.example` template is currently committed):

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/student_projects_db
JWT_SECRET=replace_with_a_strong_local_secret
JWT_EXPIRES_IN=1d
CORS_ORIGIN=http://localhost:5173
FRONTEND_URL=http://localhost:5173

# Optional: Initial Super Admin seeding overrides
SUPER_ADMIN_EMAIL=admin@example.com
SUPER_ADMIN_PASSWORD=replace_with_strong_password

# Email Transport (Nodemailer SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
FROM_EMAIL=no-reply@studentproject.edu
FROM_NAME=Student Project System
```

> **Note**: The backend reads **`MONGO_URI`** (not `MONGODB_URI`). If `FRONTEND_URL` is omitted or points to `localhost`, `backend/config/validateEnv.js` falls back password-reset links to `https://student-project-system-beta.vercel.app`.

---

### 3. Frontend SPA Setup

In a new terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_APP_NAME=Student Project System
```

---

### 4. Running Both Servers Locally

#### Start Backend (port `5000`):
```bash
cd backend
npm run dev
```
*API base: `http://localhost:5000/api/v1` • Swagger docs: `http://localhost:5000/api-docs`*

#### Start Frontend (port `5173`):
```bash
cd frontend
npm run dev -- --port 5173
```
> **Important**: `frontend/vite.config.js` defaults to `port: 5000` with `strictPort: true`, which conflicts with the backend server on port `5000`. Always pass `-- --port 5173` when running both locally (and match `CORS_ORIGIN=http://localhost:5173`).

---

## 🧪 Verification & Build Commands

### Backend Integration Tests (Mocha / Chai / Supertest)
```bash
cd backend
npm test
```

### Frontend ESLint & Production Build
```bash
cd frontend
npm run lint
npm run build
npm run preview
```

---

## ❓ Troubleshooting Common Issues

- **Frontend shows `Failed to fetch dynamically imported module` on port `5000`**: Both Vite and Express defaulted to port `5000`; start the frontend with `npm run dev -- --port 5173`.
- **`api/v1/auth/login: 404 (Not Found)` in browser**: `frontend/.env` is missing `VITE_API_URL=http://localhost:5000/api/v1`, so requests hit Vite instead of Express.
- **`MongoMemoryServer` startup timeout**: Ensure `backend/.env` defines a reachable `MONGO_URI` (local `mongod` running or Atlas cluster IP whitelisted).
- **SMTP Authentication Failed**: For Gmail, generate an App Password rather than using your account password. In development, OTP dispatch falls back to console logging if SMTP fails.
- **Mobile View Preview**: Open Chrome DevTools (`F12`), toggle Device Toolbar (`Ctrl+Shift+M`), and select a viewport `< 768px` to preview the mobile header, floating dock, and **All Menus** pop animation.
