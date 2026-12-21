# Backend Folder & Layer Structure

The backend API follows a layered Clean Architecture pattern to keep HTTP routing, business logic, and MongoDB persistence cleanly separated.

---

## 📁 Layer Breakdown

### ⚙️ `config/`
- `db.js`: Mongoose connection handler.
- `swagger.js`: OpenAPI / Swagger UI setup mounted at `/api-docs`.
- `validateEnv.js`: Safe local defaults, `FRONTEND_URL` resolution, and mandatory custom `JWT_SECRET` validation in production.

### 🎮 `controllers/` (19 files)
- Extracts parameters from `req.body`, `req.query`, and `req.params`.
- Delegates business logic to `services/` and returns standardized JSON responses via `utils/response.js`.
- Modules: `activity`, `admin`, `analytics`, `auditlog`, `auth`, `contact`, `faq`, `help`, `meeting`, `notification`, `project`, `projectType`, `report`, `resource`, `setting`, `staff`, `student`, `timeline`, `user`.

### 🧠 `services/` (15 files)
- Implements core business rules, lifecycle checks, cross-collection syncing, metric aggregations, notifications, and audit trail logging.
- Modules: `activity`, `admin`, `analytics`, `auditlog`, `faq`, `meeting`, `notification`, `project`, `report`, `resource`, `setting`, `staff`, `student`, `timeline`, `user`.

### 🗃️ `repositories/` (12 files)
- Encapsulates Mongoose database queries (`find`, `findOne`, `findById`, `create`, `update`, `delete`, pagination, sorting, population, projections).
- Modules: `activity`, `auditlog`, `faq`, `meeting`, `notification`, `project`, `resource`, `setting`, `staff`, `student`, `timeline`, `user`.

### 📜 `models/` (16 files)
- Mongoose schemas, validation constraints, pre-save hooks, and compound indexes:
  `activity`, `auditlog`, `faq`, `inquiry`, `meeting`, `notification`, `otp`, `project`, `projectType`, `report`, `resource`, `setting`, `staff`, `student`, `timeline`, `user`.

### 🛣️ `routes/` (loader + 19 modules)
- `routes/index.js` mounts all API route modules under `/api/v1`.
- Notice audit logs are mounted at **`/api/v1/auditlogs`** (without a hyphen) and meetings live in `meetings.route.js` mounted at `/api/v1/meetings`.

### 🛡️ `middleware/` (6 files)
- `auth.middleware.js`: Verifies JWT token and populates `req.user`.
- `roleMiddleware.js`: Enforces role-based access control (`admin`, `faculty`, `student`).
- `adminGuard.js`: Blocks unauthorized admin creation during public signup.
- `validateRequest.js`: Formats `express-validator` validation errors.
- `errorHandler.js`: Global Express error handler.
- `logger.js`: HTTP request logging middleware.

### 🛠️ `utils/` (13 files)
- `email.js` & `emailTemplates.js`: Singleton Nodemailer pool and HTML email templates.
- `response.js` & `ApiError.js`: Standardized response helpers and custom error class.
- `jwt.js` & `password.js`: Token signing/verification and `bcrypt` hashing helpers.
- `upload.js`: `multer` file upload handler.
- `seedAdmin.js` & `idGenerator.js`: Startup Super Admin seeding and missing identifier backfill.
- `cascadeCleanup.js`, `logger.js`, `parseQueryParams.js`, `slugify.js`.

### 🧰 `scripts/` & `tests/`
- `scripts/`: Maintenance & diagnostic utilities (`adminE2E.js`, `diagnose-guides.js`, `generate-slugs.js`, `smokeTests.js`, `test-assignment.js`).
- `tests/`: Automated Mocha / Chai / Supertest integration tests (`setup.js`, `activity`, `auth`, `health`, `notification`, `project`, `resource`, `student`, `user`).

---

## 🔄 Request & Response Flow

```text
1. Client Request -> Matched in routes/index.js (/api/v1/*)
2. Middleware     -> auth.middleware.js -> roleMiddleware.js / adminGuard.js -> validateRequest.js
3. Controller     -> Parses inputs and invokes Service method
4. Service        -> Runs business rules and calls Repository layer
5. Repository     -> Queries MongoDB via Mongoose models
6. Response       -> Controller sends standardized JSON via utils/response.js
```
