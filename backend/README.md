# Student Project System – Backend API Service

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Local-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Mongoose](https://img.shields.io/badge/Mongoose-9.x-880000?style=for-the-badge&logo=mongoose&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Tokens-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-OpenAPI_3.0-85EA2D?style=for-the-badge&logo=swagger&logoColor=black)
![Mocha/Chai](https://img.shields.io/badge/Testing-Mocha_%26_Chai-8D6748?style=for-the-badge&logo=mocha&logoColor=white)

RESTful API service for the **Student Project Management System (SPS)**, built with **Node.js**, **Express 5**, **MongoDB**, and **Mongoose 9**. Powers both the React web app and the Expo Android mobile app.

- **Live API Base**: https://student-project-system-py2b.onrender.com/api/v1

---

## Architecture & Highlights

- **Layered Architecture**: `Routes → Middleware → Controllers (20) → Services (16) → Repositories (12) → Models (19)`.
- **Atomic Identifiers (`utils/idGenerator.js`)**: Non-reusable Enrollment Numbers (`YY + DEPT + SEQ`, via `enrollmentCounter.model.js`) and unique backend-generated Faculty IDs.
- **Email Delivery (`utils/email.js`)**: Supports **Brevo v3 HTTPS API** (`xkeysib-`), **Resend HTTPS API**, and pooled **Nodemailer SMTP** with async OTP dispatch and development console fallback.
- **Dynamic Project Options**: `GET /api/v1/projects/options` aggregates all normalized distinct departments across `Project`, `ProjectType`, `User`, `Student`, and `Staff`, plus `meta` (`departments`, `categories`, `projectTypes`, `semesters`, `academicYears`, `statuses`).
- **Permanent Account Deletion**: Authenticated and public OTP-verified deletion requests, Admin review queue, real-time notifications, 7-day auto-deletion fallback, and safe cleanup/anonymization via `cascadeCleanup.js`.
- **Production Hardening**: `helmet`, `compression`, `cors`, `express-rate-limit`, `express-validator`, Winston logging, and mandatory `JWT_SECRET` + `SUPER_ADMIN_PASSWORD` startup checks in `NODE_ENV=production`.

---

## Directory Structure

```text
backend/
├── config/          # db.js, swagger.js, validateEnv.js (3 files)
├── controllers/     # 20 HTTP controllers (incl. accountDeletion)
├── middleware/      # auth, roleMiddleware, adminGuard, errorHandler, logger, validateRequest (6 files)
├── models/          # 19 Mongoose schemas (incl. backup, deletionRequest, enrollmentCounter)
├── repositories/    # 12 Data access repositories
├── routes/          # index.js + 19 route modules (20 files)
├── scripts/         # 6 maintenance & migration scripts (incl. migrateEnrollmentNumbers.js)
├── services/        # 16 Business logic services (incl. accountDeletion)
├── tests/           # 11 Mocha / Chai / Supertest files (setup + 10 suites)
├── utils/           # 14 shared utilities (incl. systemSettings.js, idGenerator.js, cascadeCleanup.js)
├── .env.example     # Placeholder environment variable template
├── server.js        # Express entry point & serverless export
├── vercel.json      # Vercel serverless config
└── package.json
```

See [STRUCTURE.md](STRUCTURE.md) and [ARCHITECTURE.md](ARCHITECTURE.md) for full details.

---

## Key API Endpoints (`/api/v1`)

Modules mounted in `routes/index.js`:
`/activities` • `/auditlogs` • `/auth` • `/projects` • `/resources` • `/staff` • `/students` • `/timelines` • `/notifications` • `/users` • `/health` • `/analytics` • `/admin` • `/meetings` • `/settings` • `/faqs` • `/help` • `/reports` • `/contact`

### Auth, Profile & Account Deletion (`/api/v1/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Public | Student self-registration (`adminGuard` blocks admin signup) |
| `GET` | `/academic-options` | Public | Dynamic departments, semesters, and academic years |
| `POST` | `/validate-email` | Public | Check email availability and MX records |
| `POST` | `/verify-otp`, `/resend-otp` | Public | 6-digit email OTP verification & resend |
| `POST` | `/login`, `/logout` | Public / Auth | Authenticate (returns JWT) / logout |
| `POST` | `/forgot-password`, `/reset-password` | Public | Token-based password reset |
| `GET` / `PUT` | `/profile` | Authenticated | Fetch or update profile details |
| `POST` | `/verify-password`, `/change-password` | Authenticated | Live password check & update |
| `PATCH` | `/settings` | Authenticated | Persist user theme/notification/display preferences |
| `GET` / `POST` / `DELETE` | `/deletion-request` | Authenticated | View, submit, or cancel permanent account deletion request |
| `POST` | `/deletion-request/public*` | Public | Public web deletion portal (`send-otp`, submit, `status`, `cancel`) |

### Projects & RBAC (`/api/v1/projects`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Auth | List projects (Admin: all; Faculty: assigned only; Student: assigned only) |
| `POST` | `/` | Admin | Create project |
| `GET` | `/:id` | Auth | Project details (`403` for unassigned Faculty or Student) |
| `PUT` / `DELETE` | `/:id` | Admin | Edit or delete project |
| `PATCH` | `/:id/archive`, `/:id/restore`, `/:id/progress` | Admin | Archive, restore, or update progress/status |
| `PUT` | `/:id/students`, `/:id/guide` | Admin | Assign student team or faculty guide |
| `POST` | `/:id/files` | Admin / Assigned Faculty | Attach project file or link |
| `DELETE` | `/:id/files/:fileId` | Admin | Remove project file |
| `POST` | `/:id/reviews` | Admin / Assigned Faculty / Assigned Student | Submit evaluation review |
| `GET` | `/options`, `/groups`, `/stats` | Auth | Dynamic DB hierarchy + `meta`, groups, stats |
| `GET` / `POST` / `PUT` / `DELETE` | `/types`, `/types/:id` | Auth / Admin | Project type blueprints |

### People, Meetings & Admin Operations
- **Students (`/api/v1/students`)**: `GET` (`admin`, `faculty` — returns **all** students read-only for faculty); `POST` / `PUT` / `DELETE` (`admin` only).
- **Staff (`/api/v1/staff`)**: `GET`, `POST`, `PUT`, `DELETE` (`admin` only — faculty receive `403`).
- **Meetings (`/api/v1/meetings`)**: `GET` & `POST /:id/join` (Auth); `POST`, `PUT`, `DELETE` (`admin` only — faculty receive `403`).
- **Activities (`/api/v1/activities`)**: `GET`, `POST`, `PUT` (`admin`, `faculty`); `DELETE` (`admin` only); students receive `403`.
- **Admin (`/api/v1/admin` — Admin Only)**: `/users`, `/roles`, `/permissions/:role`, `/backups`, `/batch-operation`, `/deletion-requests`, `/deletion-requests/:id/confirm`, `/deletion-requests/:id/reject`.

*(Full interactive OpenAPI schemas available at `/api-docs`.)*

---

## Getting Started

```bash
cd backend
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
```

Edit `backend/.env` with your `MONGO_URI`, `JWT_SECRET`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, and email provider credentials (`BREVO_API_KEY`, `RESEND_API_KEY`, or SMTP).

```bash
npm run dev     # Start dev server with nodemon on http://localhost:5000
npm start       # Start production server
npm test        # Run Mocha/Chai/Supertest suites (Windows script)
node --check server.js
npm run format  # Format with Prettier
```

> On Linux/macOS CI runners, set `NODE_ENV=test` and run `npx mocha --file tests/setup.js "tests/**/*.test.js" --exit` (see `.github/workflows/ci.yml`).

---

## License

Distributed under the MIT License. See [LICENSE](../LICENSE) for details.
