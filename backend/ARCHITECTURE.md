# System Architecture & Design Specification

The **Student Project Management System (SPS)** connects a responsive **React 19 + Vite 6** web app and a native **React Native 0.88 + Expo SDK 58** Android app to a layered **Node.js / Express 5** REST API backed by **MongoDB (Mongoose 9)**.

---

## High-Level Component Overview

```mermaid
graph TD
    subgraph Web [React 19 Web SPA - Vite 6 + Tailwind CSS 4]
        WebUI[Desktop & Mobile Web UI]
        WebMenu[AllMenusModal + MobileMenuContext]
        WebRouter[React Router v7 - Role Guards]
        WebAPI[Axios API Client + JWT Interceptor]
    end

    subgraph Mobile [SPS Academic - Expo SDK 58 / React Native 0.88]
        MobUI[Native Screens + SPS3DLoader + Smart Keyboard]
        MobNav[React Navigation v7 - Guarded Stack & Tabs]
        MobStore[Expo SecureStore + AsyncStorage]
        MobAPI[Axios Client + 45s Cold-Start Timeout]
    end

    subgraph Server [Node.js / Express 5 REST API Gateway]
        AuthGuard[JWT Auth, roleMiddleware & adminGuard]
        Validation[express-validator Middleware]
        Controllers[20 HTTP Controllers]
        ServicesLayer[16 Business Services]
        RepoLayer[12 Data Repositories]
        EmailSvc[Brevo / Resend HTTPS + Pooled SMTP]
    end

    subgraph Persistence [Data & External Services]
        MongoDB[(MongoDB Atlas / Local - 19 Schemas)]
        EmailExt[Brevo / Resend / SMTP]
    end

    WebUI <--> WebMenu
    WebUI <--> WebRouter
    WebRouter --> WebAPI
    MobUI <--> MobNav
    MobNav <--> MobStore
    MobNav --> MobAPI
    WebAPI -->|HTTPS JSON REST /api/v1| AuthGuard
    MobAPI -->|HTTPS JSON REST /api/v1| AuthGuard
    AuthGuard --> Validation
    Validation --> Controllers
    Controllers --> ServicesLayer
    ServicesLayer --> RepoLayer
    ServicesLayer --> EmailSvc
    RepoLayer <--> MongoDB
    EmailSvc <--> EmailExt
```

---

## Key Workflows & Performance Strategies

### 1. Fast Student Signup & Async OTP Pipeline
```mermaid
sequenceDiagram
    autonumber
    actor User as Student
    participant Client as Web / Mobile App
    participant API as Auth Controller
    participant DB as MongoDB (OTP + EnrollmentCounter)
    participant Mail as Brevo / Resend / SMTP Pool

    User->>Client: Submit Registration (Dept, Semester, Academic Year)
    Client->>API: POST /api/v1/auth/register
    API->>DB: Save OTP Document (upsert)
    API-->>Client: Return HTTP 200 Success
    Client->>User: Navigate to VerifyOTP Screen
    API->>Mail: Dispatch OTP Email Asynchronously
    User->>Client: Enter 6-digit OTP
    Client->>API: POST /api/v1/auth/verify-otp
    API->>DB: Atomically increment EnrollmentCounter (YY+DEPT+SEQ) & create User/Student
```

### 2. Unique Non-Reusable Identifiers (`utils/idGenerator.js`)
- **Enrollment Numbers**: Generated atomically via `enrollmentCounter.model.js` in `YY + DEPARTMENT_CODE + SEQUENCE` format (e.g., `25CE001`, `25IT001`). Deleting a student never resets or reuses a previously issued sequence.
- **Faculty IDs**: Generated securely on the backend (`FACYYYYXXXX`) exclusively during Admin faculty provisioning.

### 3. Dynamic Project Options (`GET /api/v1/projects/options`)
- Aggregates all distinct normalized departments across `Project`, `ProjectType`, `User`, `Student`, and `Staff`, ensures full `Category -> ProjectType` choices per department, and returns `meta` (`departments`, `categories`, `projectTypes`, `semesters`, `academicYears`, `statuses`) consumed by both Web and Mobile project forms.

### 4. Permanent Account Deletion Lifecycle
- Authenticated users (`POST /api/v1/auth/deletion-request`) and unauthenticated web users (`/delete-account` with email OTP) submit permanent deletion requests.
- Requests trigger real-time Admin notifications, appear in the Admin review queue (`/api/v1/admin/deletion-requests`), can be cancelled while pending, and execute permanent database cleanup/anonymization via `cascadeCleanup.js` on Admin confirmation or after the 7-day automatic deadline.

---

## Security Architecture

- **Authentication**: Stateless JWT (`1d` expiry) via `Authorization: Bearer <token>`, stored encrypted in `expo-secure-store` on mobile.
- **Authorization (RBAC)** enforced authoritatively on backend routes and services:
  - **Admin**: Full platform CRUD, Staff List, User Management, Project & Meeting CRUD, Analytics, Backups, Audit Logs, Deletion Review.
  - **Faculty**: Assigned projects only (read-only + attach files & add reviews; cannot create/edit/progress/delete/remove files), read-only view of **all** students, **no Staff List access** (`403`), and read-only view of scheduled meetings (`403` on create/edit/delete).
  - **Student**: Assigned projects only (read-only + reviews), read-only meetings, resources, profile, and account deletion requests.
- **Startup Guards (`config/validateEnv.js`)**: Refuses to boot in `NODE_ENV=production` without an explicit non-default `JWT_SECRET` and explicit `SUPER_ADMIN_PASSWORD`.
- **Hardening**: `bcrypt` (12 salt rounds), `helmet`, `compression`, `cors`, `express-rate-limit`, `express-validator`, `adminGuard.js`, and `auditlog.model.js`.
