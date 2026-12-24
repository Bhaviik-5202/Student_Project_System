# Production Deployment Guide

This guide covers deploying the **Student Project Management System (SPS)** across Backend, Web Frontend, and Android Mobile.

### Live Production Environment
- **Web Frontend (Vercel)**: https://student-project-system-beta.vercel.app
- **Backend API (Render)**: https://student-project-system-py2b.onrender.com/api/v1

---

## Deployment Architecture

```text
  [ Web Browser (Desktop & Mobile) ]   [ Native Android App (SPS Academic) ]
                 │                                       │
                 ├──► Vercel (React 19 / Vite 6)         │ (EAS Build .aab)
                 │                                       │
                 └───────────────────┬───────────────────┘
                                     ▼
                Render / Vercel Serverless (Express 5 REST API)
                                     │
                                     ▼
                   MongoDB Atlas (Managed Cloud Cluster)
```

---

## 1. Database Deployment (MongoDB Atlas)

1. Create a cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user with read/write permissions.
3. Configure Network Access IP rules for your hosting provider.
4. Copy the connection string into `MONGO_URI`:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>`

---

## 2. Backend Deployment (Render / Railway / Vercel)

1. Connect your repository and set Root Directory to `backend`.
2. **Build Command**: `npm install`
3. **Start Command**: `node server.js` *(for serverless Vercel, `backend/vercel.json` handles routing automatically)*
4. Configure Environment Variables in your host's secret manager (see [backend/.env.example](backend/.env.example) — never commit secrets):

```env
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>
JWT_SECRET=<long-random-secret-64-chars>
JWT_EXPIRES_IN=1d
BCRYPT_SALT_ROUNDS=12
CORS_ORIGIN=https://student-project-system-beta.vercel.app
FRONTEND_URL=https://student-project-system-beta.vercel.app
RATE_LIMIT_MAX=2000

# Mandatory in production (validateEnv.js enforces this)
SUPER_ADMIN_EMAIL=<admin-email>
SUPER_ADMIN_PASSWORD=<strong-admin-password>
ADMIN_NAME=System Administrator

# Email / OTP Delivery (configure at least one)
BREVO_API_KEY=<xkeysib-v3-api-key>   # Recommended for Render (HTTPS API)
RESEND_API_KEY=<re-api-key>
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_USER=<smtp-user>
EMAIL_PASS=<smtp-app-password>
FROM_EMAIL=<verified-sender-email>
FROM_NAME=Student Project System
```

> **Startup Safety Guard**: When `NODE_ENV=production`, `backend/config/validateEnv.js` throws a fatal error and refuses to boot if `JWT_SECRET` is missing/default **or** if `SUPER_ADMIN_PASSWORD` is missing.
> **Email Tip**: Cloud hosts like Render often block or throttle outbound SMTP; use `BREVO_API_KEY` (v3 REST API key starting with `xkeysib-`, not `xsmtpsib-`) or `RESEND_API_KEY` with a verified domain.

---

## 3. Web Frontend Deployment (Vercel / Netlify)

1. Import the repository and set Framework Preset to **Vite**.
2. Set Root Directory to `frontend`.
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`
5. Set Environment Variables:
   ```env
   VITE_API_URL=https://student-project-system-py2b.onrender.com/api/v1
   VITE_APP_NAME=Student Project System
   ```

---

## 4. Android Mobile Build (EAS Build)

```bash
cd mobile
npx eas-cli login
npx eas-cli build --platform android --profile production
```
- Uses `mobile/app.config.ts` and `mobile/eas.json` (`com.bhavik.sps`, Android API 36 target).
- Ensure `EXPO_PUBLIC_API_URL` points to the live HTTPS Render URL (`https://student-project-system-py2b.onrender.com/api/v1`).
- See [mobile/PLAY_STORE_READINESS.md](mobile/PLAY_STORE_READINESS.md) for Play Console submission requirements, visual assets, and Data Safety declarations.

---

## Production Security Checklist

- Serve frontend and backend strictly over **HTTPS**.
- Rotate `SUPER_ADMIN_PASSWORD` immediately if previously committed to Git history.
- Configure `JWT_SECRET` and `SUPER_ADMIN_PASSWORD` solely through your host's secret store.
- Lock `CORS_ORIGIN` and `FRONTEND_URL` to exact production domain(s) (and tighten the fallback in `backend/server.js` when ready).
- Remember that `backend/uploads/` is ephemeral on serverless/container hosts; store long-term files in persistent object storage or external links.
- Enable automated backups in MongoDB Atlas.
