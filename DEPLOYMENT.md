# 🚀 Production Deployment Guide

This guide covers deploying the **Student Project Management System** in production.

### Live Production Environment
- **Frontend (Vercel)**: https://student-project-system-beta.vercel.app
- **Backend API (Render)**: https://student-project-system-py2b.onrender.com/api/v1

---

## 🏗️ Deployment Architecture

```text
  [ Client Browser (Desktop & Mobile Web) ]
         │
         ├──► Frontend: Vercel (React 19 / Vite 6 Static Assets)
         │
         └──► Backend: Render / Railway / Vercel Serverless (Express 5 REST API)
                    │
                    └──► Database: MongoDB Atlas (Managed Cloud Cluster)
```

---

## 🌐 1. Database Deployment (MongoDB Atlas)

1. Create a cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user with read/write permissions.
3. Configure Network Access IP rules for your hosting provider.
4. Copy the connection string for `MONGO_URI`:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>`

---

## 🖥️ 2. Backend Deployment (Render / Railway / Vercel)

1. Connect your repository and set Root Directory to `backend`.
2. **Build Command**: `npm install`
3. **Start Command**: `node server.js` *(for serverless Vercel, `backend/vercel.json` handles routing automatically)*
4. Configure Environment Variables (do **not** commit real secrets):

```env
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>
JWT_SECRET=<use-a-long-random-64-char-secret>
JWT_EXPIRES_IN=1d
CORS_ORIGIN=https://student-project-system-beta.vercel.app
FRONTEND_URL=https://student-project-system-beta.vercel.app
RATE_LIMIT_MAX=2000

# Super Admin initial seeding credentials
SUPER_ADMIN_EMAIL=<admin-email>
SUPER_ADMIN_PASSWORD=<strong-admin-password>

# Email / OTP transport
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_USER=<smtp-user>
EMAIL_PASS=<smtp-app-password>
FROM_EMAIL=<sender-email>
FROM_NAME=Student Project System
```

> **Note**: In `production`, `backend/config/validateEnv.js` throws a fatal error if `JWT_SECRET` is missing or left on the development fallback value. Also note that free-tier Render services can experience ~25–40s cold starts after inactivity.

---

## ⚡ 3. Frontend Deployment (Vercel / Netlify)

1. Import the repository in **Vercel** (or Netlify).
2. Set Framework Preset to **Vite**.
3. Set Root Directory to `frontend`.
4. **Build Command**: `npm run build`
5. **Output Directory**: `dist`
6. Set Environment Variable:

```env
VITE_API_URL=https://student-project-system-py2b.onrender.com/api/v1
VITE_APP_NAME=Student Project System
```

---

## 🛡️ Production Security Checklist

- Serve both frontend and backend strictly over **HTTPS**.
- Generate a unique, high-entropy `JWT_SECRET` (64+ random characters).
- Configure `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` explicitly in your host's secret store (never rely on fallback defaults).
- Set `CORS_ORIGIN` and `FRONTEND_URL` to your exact production frontend domain(s).
- Note that `uploads/` on ephemeral serverless hosts is non-persistent; use external URLs or object storage for long-term uploaded files.
- Enable automated backups in MongoDB Atlas.
