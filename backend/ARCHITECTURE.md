# System Architecture & Design Specification

The **Student Project Management System** uses a full-stack architecture connecting a responsive **React 19 + Vite 6** single-page application (serving both Desktop and app-style Mobile web views) to a layered **Node.js / Express 5** REST API backed by **MongoDB (Mongoose 9)**.

---

## 🏗️ High-Level Component Overview

```mermaid
graph TD
    subgraph Client [React 19 SPA - Vite 6 + Tailwind CSS 4]
        UI[Responsive UI + App-Style Mobile View]
        Menu[AllMenusModal - motion/react + MobileMenuContext]
        Router[React Router DOM v7 - Protected Guards]
        Context[Auth, Theme & Notification Contexts]
        Hooks[Custom Hooks - useAuth, useProjects, useScreenSize]
        Services[Axios API Client + Bearer Token Interceptor]
    end

    subgraph Server [Node.js / Express 5 API Gateway]
        AuthGuard[JWT Auth, RBAC & adminGuard Middleware]
        Validation[express-validator Middleware]
        Controllers[HTTP Controllers]
        ServicesLayer[Business Services Layer]
        RepoLayer[Data Repositories Layer]
        EmailPool[Singleton Nodemailer Transport Pool]
    end

    subgraph Persistence [Data & External Services]
        MongoDB[(MongoDB Atlas / Local - Indexed Schemas)]
        SMTP[SMTP Server / Email Provider]
    end

    UI <--> Menu
    UI <--> Router
    Router <--> Context
    Context <--> Hooks
    Hooks <--> Services
    Services <-->|HTTPS JSON REST API /api/v1| AuthGuard
    AuthGuard --> Validation
    Validation --> Controllers
    Controllers --> ServicesLayer
    ServicesLayer --> RepoLayer
    ServicesLayer --> EmailPool
    RepoLayer <--> MongoDB
    EmailPool <--> SMTP
```

---

## ⚡ Performance Strategies

### 1. Fast Student Signup & Asynchronous OTP Pipeline
```mermaid
sequenceDiagram
    autonumber
    actor User as Student User
    participant FE as React Frontend
    participant API as Auth Controller
    participant DB as MongoDB (OTP Collection)
    participant Pool as Nodemailer Singleton Pool
    participant SMTP as External Email Provider

    User->>FE: Submit Signup Form (with Academic Details)
    FE->>API: POST /api/v1/auth/register
    API->>API: Validate Input & Check MX Cache
    API->>DB: Save OTP Document (upsert)
    DB-->>API: OTP Saved
    API-->>FE: Return HTTP 200 Success
    FE->>User: Navigate to VerifyOTP Screen
    API->>Pool: Dispatch sendEmail() Asynchronously
    Pool->>SMTP: Send Email via Pooled Connection
```

### 2. Singleton SMTP Transporter Pool (`pool: true`)
- Reuses a pooled Nodemailer transport instance to avoid negotiating new TLS/SMTP handshakes on every email request.
- Caches domain MX lookup results in memory to prevent repeated DNS timeouts during deliverability checks.

### 3. Database Indexing & Query Efficiency
- Compound indexes on `User`, `Project`, and `Notification` collections support fast role/status filtering, sorting, and unread alert lookups.
- Paginated endpoints with projections avoid sending full collections to dashboard views.
- Backend `server.js` ensures DB connection readiness and runs idempotent startup seeding/backfills safely for both standalone Node (`render`) and serverless (`vercel.json`) execution.

---

## 🔐 Security Architecture

- **Authentication**: Stateless JWT (`1d` expiry) passed via `Authorization: Bearer <token>`.
- **Authorization**: Strict Role-Based Access Control (RBAC) enforced on the backend via `roleMiddleware.js` and `adminGuard.js` across `student`, `faculty`, and `admin` roles (with matching client-side route guards in `frontend/src/routes/AppRoutes.jsx`).
- **Super Admin Protection**: Prevents self-deletion, demotion, or unauthorized creation of administrator accounts.
- **Data & Transport Protection**:
  - Passwords hashed with `bcrypt` and excluded from API serialization.
  - `helmet` security headers, `compression`, `cors`, and `express-rate-limit`.
  - Production guard in `config/validateEnv.js` rejects default fallback `JWT_SECRET` when `NODE_ENV=production`.
- **Auditability**: Security-relevant events tracked in `auditlog.model.js` via `/api/v1/auditlogs`.

---

## 🚀 Scalability & Maintainability

- **Stateless API**: Express 5 service scales horizontally behind reverse proxies (`trust proxy` enabled) and supports serverless deployment via `backend/vercel.json`.
- **Layered Separation**: `Routes → Middleware → Controllers → Services → Repositories → Models` keeps business rules decoupled from HTTP parsing and Mongoose persistence.
