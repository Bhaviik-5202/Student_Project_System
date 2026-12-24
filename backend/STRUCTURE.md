# Backend Folder & Layer Structure

The backend API follows a layered Clean Architecture pattern keeping HTTP routing, business logic, and MongoDB persistence cleanly separated.

---

## Layer Breakdown

### `config/` (3 files)
- `db.js`: Mongoose connection handler.
- `swagger.js`: OpenAPI / Swagger UI setup mounted at `/api-docs`.
- `validateEnv.js`: Local defaults, `FRONTEND_URL` resolution, and mandatory `JWT_SECRET` + `SUPER_ADMIN_PASSWORD` validation in `NODE_ENV=production`.

### `controllers/` (20 files)
Extracts parameters from `req.body`, `req.query`, and `req.params`, delegates to services, and sends standardized JSON via `utils/response.js`:
`accountDeletion`, `activity`, `admin`, `analytics`, `auditlog`, `auth`, `contact`, `faq`, `help`, `meeting`, `notification`, `project`, `projectType`, `report`, `resource`, `setting`, `staff`, `student`, `timeline`, `user`.

### `services/` (16 files)
Implements core business logic, RBAC scoping, cross-collection syncing, metric aggregations, notifications, and audit logging:
`accountDeletion`, `activity`, `admin`, `analytics`, `auditlog`, `faq`, `meeting`, `notification`, `project`, `report`, `resource`, `setting`, `staff`, `student`, `timeline`, `user`.

### `repositories/` (12 files)
Encapsulates Mongoose database queries, pagination, sorting, population, and projections:
`activity`, `auditlog`, `faq`, `meeting`, `notification`, `project`, `resource`, `setting`, `staff`, `student`, `timeline`, `user`.

### `models/` (19 files)
Mongoose schemas, validation constraints, pre-save hooks, and compound indexes:
`activity`, `auditlog`, `backup`, `deletionRequest`, `enrollmentCounter`, `faq`, `inquiry`, `meeting`, `notification`, `otp`, `project`, `projectType`, `report`, `resource`, `setting`, `staff`, `student`, `timeline`, `user`.

### `routes/` (20 files: `index.js` + 19 modules)
- `routes/index.js` mounts all API route modules under `/api/v1`.
- Audit logs mount at **`/api/v1/auditlogs`** (no hyphen) and meetings live in `meetings.route.js` mounted at `/api/v1/meetings`.

### `middleware/` (6 files)
- `auth.middleware.js`: Verifies JWT Bearer token and attaches `req.user` (also enforces maintenance mode on non-admin writes).
- `roleMiddleware.js`: Authoritative RBAC enforcement (`admin`, `faculty`, `student`).
- `adminGuard.js`: Blocks unauthorized admin account creation and protects the Super Admin account.
- `validateRequest.js`: Formats `express-validator` errors.
- `errorHandler.js`: Global Express error handler.
- `logger.js`: HTTP request logging middleware.

### `utils/` (14 files)
`ApiError.js`, `cascadeCleanup.js`, `email.js`, `emailTemplates.js`, `idGenerator.js`, `jwt.js`, `logger.js`, `parseQueryParams.js`, `password.js`, `response.js`, `seedAdmin.js`, `slugify.js`, `systemSettings.js`, `upload.js`.

### `scripts/` (6 files)
`adminE2E.js`, `diagnose-guides.js`, `generate-slugs.js`, `migrateEnrollmentNumbers.js`, `smokeTests.js`, `test-assignment.js`.

### `tests/` (11 files)
Mocha / Chai / Supertest integration suites:
`setup.js`, `accountDeletion.test.js`, `activity.test.js`, `auth.test.js`, `enrollment.test.js`, `health.test.js`, `notification.test.js`, `project.test.js`, `resource.test.js`, `student.test.js`, `user.test.js`.

---

## Request & Response Flow

```text
1. Client Request -> Matched in routes/index.js (/api/v1/*)
2. Middleware     -> auth.middleware.js -> roleMiddleware.js / adminGuard.js -> validateRequest.js
3. Controller     -> Parses inputs and invokes Service method
4. Service        -> Runs business rules & RBAC checks, calls Repository layer
5. Repository     -> Queries MongoDB via Mongoose models
6. Response       -> Standardized JSON via utils/response.js
```
