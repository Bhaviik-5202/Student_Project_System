# Student Project System – Backend API Service

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Local-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Mongoose](https://img.shields.io/badge/Mongoose-9.x-880000?style=for-the-badge&logo=mongoose&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Tokens-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-OpenAPI_3.0-85EA2D?style=for-the-badge&logo=swagger&logoColor=black)
![Mocha/Chai](https://img.shields.io/badge/Testing-Mocha_%26_Chai-8D6748?style=for-the-badge&logo=mocha&logoColor=white)

RESTful API service for the **Student Project Management System**, built with **Node.js**, **Express 5**, **MongoDB**, and **Mongoose 9**. Supports both standalone Node servers (local / Render) and serverless deployment (`vercel.json`).

- **Live API Base**: https://student-project-system-py2b.onrender.com/api/v1

---

## ⚡ Architecture & Performance

- **Layered Clean Architecture**: `Routes → Middleware → Controllers → Services → Repositories → Models`.
- **Singleton SMTP Pool & Async OTP Dispatch**: Persists the 6-digit OTP in MongoDB before returning HTTP response and dispatches email concurrently via a pooled Nodemailer transporter (`utils/email.js`).
- **MongoDB Indexing & Projections**: Compound indexes and paginated list queries keep dashboard and directory responses fast.
- **Startup Initialization**: `server.js` ensures DB connection readiness, runs `seedAdmin()`, and executes `backfillMissingIdentifiers()` once per cold start.
- **Production Hardening**: `helmet`, `compression`, `cors`, `express-rate-limit` (`RATE_LIMIT_MAX`), `express-validator`, Winston logging, and graceful shutdown (`SIGINT` / `SIGTERM`).

---

## 📁 Directory Structure

```text
backend/
├── config/
│   ├── db.js                   # MongoDB connection setup
│   ├── swagger.js              # OpenAPI / Swagger UI setup (/api-docs)
│   └── validateEnv.js          # Env defaults & production JWT_SECRET check
├── controllers/                # 19 HTTP request handlers
│   ├── activity.controller.js
│   ├── admin.controller.js
│   ├── analytics.controller.js
│   ├── auditlog.controller.js
│   ├── auth.controller.js
│   ├── contact.controller.js
│   ├── faq.controller.js
│   ├── help.controller.js
│   ├── meeting.controller.js
│   ├── notification.controller.js
│   ├── project.controller.js
│   ├── projectType.controller.js
│   ├── report.controller.js
│   ├── resource.controller.js
│   ├── setting.controller.js
│   ├── staff.controller.js
│   ├── student.controller.js
│   ├── timeline.controller.js
│   └── user.controller.js
├── middleware/
│   ├── adminGuard.js           # Prevents unauthorized admin account creation
│   ├── auth.middleware.js      # JWT Bearer token verification
│   ├── errorHandler.js         # Global error handler
│   ├── logger.js               # HTTP request logger
│   ├── roleMiddleware.js       # RBAC role authorization guard
│   └── validateRequest.js      # express-validator error formatter
├── models/                     # 16 Mongoose schemas
│   ├── activity.model.js
│   ├── auditlog.model.js
│   ├── faq.model.js
│   ├── inquiry.model.js
│   ├── meeting.model.js
│   ├── notification.model.js
│   ├── otp.model.js
│   ├── project.model.js
│   ├── projectType.model.js
│   ├── report.model.js
│   ├── resource.model.js
│   ├── setting.model.js
│   ├── staff.model.js
│   ├── student.model.js
│   ├── timeline.model.js
│   └── user.model.js
├── repositories/               # 12 Data access repositories
│   ├── activity.repository.js
│   ├── auditlog.repository.js
│   ├── faq.repository.js
│   ├── meeting.repository.js
│   ├── notification.repository.js
│   ├── project.repository.js
│   ├── resource.repository.js
│   ├── setting.repository.js
│   ├── staff.repository.js
│   ├── student.repository.js
│   ├── timeline.repository.js
│   └── user.repository.js
├── routes/                     # Central loader (index.js) + 19 route modules
│   └── index.js                # Mounts all routes under /api/v1
├── scripts/                    # Maintenance & diagnostic scripts
├── services/                   # 15 Business logic services
├── tests/                      # Mocha / Chai / Supertest integration suites
│   ├── setup.js
│   ├── activity.test.js
│   ├── auth.test.js
│   ├── health.test.js
│   ├── notification.test.js
│   ├── project.test.js
│   ├── resource.test.js
│   ├── student.test.js
│   └── user.test.js
├── utils/                      # Shared utilities
│   ├── ApiError.js
│   ├── cascadeCleanup.js
│   ├── email.js
│   ├── emailTemplates.js
│   ├── idGenerator.js
│   ├── jwt.js
│   ├── logger.js
│   ├── parseQueryParams.js
│   ├── password.js
│   ├── response.js
│   ├── seedAdmin.js
│   ├── slugify.js
│   └── upload.js
├── server.js                   # Express entry point & serverless export
├── vercel.json                 # Vercel serverless config
└── package.json                # Dependencies & npm scripts
```

---

## 🛠️ API Reference Summary (`/api/v1`)

All modules mounted in `routes/index.js`:

`/activities` • `/auditlogs` • `/auth` • `/projects` • `/resources` • `/staff` • `/students` • `/timelines` • `/notifications` • `/users` • `/health` • `/analytics` • `/admin` • `/meetings` • `/settings` • `/faqs` • `/help` • `/reports` • `/contact`

*(A fallback alias `/auth` is also mounted at the root for direct auth requests.)*

### 🔐 Auth & Profile (`/api/v1/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Public | Register `student` or `faculty` (`adminGuard` blocks admin signup) |
| `GET` | `/academic-options` | Public | Dynamic departments, semesters, and academic years |
| `POST` | `/validate-email` | Public | Check email availability and MX records |
| `POST` | `/verify-otp` | Public | Verify 6-digit OTP & activate account |
| `POST` | `/resend-otp` | Public | Resend OTP with rate limit |
| `POST` | `/login` | Public | Authenticate user & return JWT token |
| `POST` | `/forgot-password` | Public | Send password reset email |
| `POST` | `/reset-password` | Public | Reset password with token |
| `POST` | `/logout` | Authenticated | Stateless logout |
| `GET` / `PUT` | `/profile` | Authenticated | Fetch / update profile (`avatar` multipart upload supported) |
| `POST` | `/change-password` | Authenticated | Change account password |
| `PATCH` | `/settings` | Authenticated | Update user preferences |
| `DELETE` | `/account` | Authenticated | Delete current user account |

### 📁 Projects & Types (`/api/v1/projects`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` / `POST` | `/` | Auth / Admin | List projects / create project |
| `GET` / `PUT` / `DELETE` | `/:id` | Auth / Admin | View, update, or delete project |
| `PATCH` | `/:id/archive`, `/:id/restore` | Admin | Archive or restore project |
| `PUT` | `/:id/students`, `/:id/guide` | Admin | Assign students or faculty guide |
| `PATCH` | `/:id/progress` | Admin / Faculty | Update project progress & status |
| `POST` / `DELETE` | `/:id/files`, `/:id/files/:fileId` | Auth / Admin+Faculty | Attach or remove project file links |
| `POST` | `/:id/reviews` | Admin / Faculty | Submit faculty evaluation review |
| `GET` | `/groups`, `/stats`, `/options` | Authenticated | Groups, dashboard stats, and options |
| `GET` / `POST` / `PUT` / `DELETE` | `/types`, `/types/:id` | Auth / Admin | Manage project types & categories |

### 🛠️ Admin Operations (`/api/v1/admin` — Admin Only)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/users` | List users (supports pagination & filters) |
| `GET` | `/roles`, `/permissions/:role` | Inspect system roles & permissions |
| `GET` / `POST` | `/backups` | List or create backups |
| `POST` | `/backups/:id/restore` | Restore a backup snapshot |
| `DELETE` | `/backups/:id` | Delete a backup snapshot |
| `POST` | `/batch-operation` | Execute bulk notification, email, or export operations |

*(See Swagger UI at `/api-docs` for full endpoint schemas across meetings, resources, timelines, students, staff, analytics, reports, auditlogs, settings, FAQs, help, contact, and health.)*

---

## 🚦 Getting Started

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/student_projects_db
JWT_SECRET=replace_with_a_strong_secret
JWT_EXPIRES_IN=1d
CORS_ORIGIN=http://localhost:5173
FRONTEND_URL=http://localhost:5173
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
FROM_EMAIL=no-reply@studentproject.edu
FROM_NAME=Student Project System
```

*(Note: Backend expects **`MONGO_URI`**, not `MONGODB_URI`. In `production`, a custom `JWT_SECRET` is enforced by `config/validateEnv.js`.)*

Run server & tests:
```bash
npm run dev     # Start dev server with nodemon on http://localhost:5000
npm start       # Start production server
npm test        # Run Mocha/Chai/Supertest suites (tests/**/*.test.js)
npm run format  # Format code with Prettier
```

---

## 📝 License

Distributed under the MIT License. See [LICENSE](../LICENSE) for details.
