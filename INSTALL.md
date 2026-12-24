# Local Development & Installation Guide

Step-by-step instructions to set up and run the **Student Project Management System (SPS)** locally across Backend, Web Frontend, and Expo Mobile App.

---

## Prerequisites

- **Node.js**: `v18.0.0` or higher (Node 22 LTS recommended)
- **npm**: `v9.0.0` or higher
- **MongoDB**: Local MongoDB server (`mongodb://127.0.0.1:27017`) or MongoDB Atlas connection string
- **Git**
- **Expo Go** (optional, for testing the mobile app on Android)

---

## Step-by-Step Setup

### 1. Clone the Repository
```bash
git clone https://github.com/Bhaviik-5202/Student_Project_System.git
cd Student_Project_System
```

### 2. Backend API Setup (`backend/`)
```bash
cd backend
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
```

Edit `backend/.env` using the placeholders from [backend/.env.example](backend/.env.example):
- `MONGO_URI` (note: **not** `MONGODB_URI`)
- `JWT_SECRET` (random string; mandatory in `NODE_ENV=production`)
- `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` (mandatory in `NODE_ENV=production` to seed the Super Admin account)
- `CORS_ORIGIN=http://localhost:5173` and `FRONTEND_URL=http://localhost:5173`
- At least one email provider: `BREVO_API_KEY` (HTTPS API, recommended on cloud hosts), `RESEND_API_KEY`, or SMTP (`EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`)

### 3. Web Frontend Setup (`frontend/`)
```bash
cd frontend
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
```

Ensure `frontend/.env` defines:
```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_APP_NAME=Student Project System
```

### 4. Mobile App Setup (`mobile/`)
```bash
cd mobile
npm install
cp .env.example .env   # Optional — only needed to point Expo Go at your local backend
```

If testing against your **local** backend on a physical Android phone over Wi-Fi, set your computer's LAN IP (not `localhost`):
```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:5000/api/v1
EXPO_PUBLIC_WEB_APP_URL=https://student-project-system-beta.vercel.app
```
Leave `EXPO_PUBLIC_API_URL` unset to connect to the deployed Render API.

---

## Running Locally

### Start Backend (port `5000`)
```bash
cd backend
npm run dev
```
*API base: `http://localhost:5000/api/v1` • Swagger docs: `http://localhost:5000/api-docs`*

### Start Web Frontend (port `5173`)
```bash
cd frontend
npm run dev -- --port 5173
```
> **Important**: `frontend/vite.config.js` defaults to port `5000`, which conflicts with the backend server. Always pass `-- --port 5173` when running both locally.

### Start Mobile App (Expo Go)
```bash
cd mobile
npx expo start
```
Scan the QR code in Expo Go on Android.

---

## Verification & Build Commands

```bash
# Backend syntax & Mocha tests (Linux/macOS; Windows uses backend package.json script)
cd backend && node --check server.js && npm test

# Frontend lint & production build
cd frontend && npm run lint && npm run build && npm run preview

# Mobile TypeScript check & Jest unit tests
cd mobile && npm run typecheck && npm test -- --ci
```

---

## Troubleshooting

- **Port `5000` conflict / module fetch error**: Pass `-- --port 5173` when starting `frontend`.
- **`api/v1/auth/login: 404`**: Check that `frontend/.env` has `VITE_API_URL=http://localhost:5000/api/v1`.
- **Render backend returning old errors in Expo Go**: Ensure the latest `backend/` changes are deployed to Render, or point `mobile/.env` to your local backend LAN IP.
- **Email OTP fallback**: In development, if no email provider credentials are valid, OTP codes fall back to backend console logs so local testing is not blocked.
- **Backend tests on Windows sandbox**: `MongoMemoryServer` may fail with `spawn EFTYPE` in restricted sandboxes; start a local `mongod` and set `MONGO_URI` when running tests manually.
