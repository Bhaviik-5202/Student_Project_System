# Contributing Guidelines

Thank you for contributing to the **Student Project Management System (SPS)**!

---

## How to Contribute

### 1. Reporting Bugs
- Search existing issues to avoid duplicates.
- Open an issue describing the bug, steps to reproduce, platform/viewport details (Web Desktop, Mobile Web, or Expo Android), affected role (`admin`, `faculty`, `student`), and expected behavior.

### 2. Suggesting Enhancements
- Open an issue detailing your proposed feature or improvement and which roles (`admin`, `faculty`, `student`) it impacts.

### 3. Pull Requests
1. Fork the repository and create a feature branch:
   ```bash
   git checkout -b feature/my-new-feature
   ```
2. Copy the relevant `.env.example` template (`backend/`, `frontend/`, `mobile/`) for local setup — never commit `.env` files or secrets.
3. Verify every affected app before opening a PR:
   ```bash
   # Backend syntax & Mocha tests
   cd backend && node --check server.js && npm test

   # Frontend lint & production build
   cd frontend && npm run lint && npm run build

   # Mobile TypeScript check & Jest unit tests
   cd mobile && npm run typecheck && npm test -- --ci
   ```
4. Format code with Prettier (`npm run format` inside `frontend/` or `backend/`).
5. Commit with a clear conventional message:
   ```bash
   git commit -m "feat: add my new feature"
   ```
6. Push your branch and open a Pull Request.

---

## Code Style & RBAC Rules

- **Frontend (`frontend/`)**: React 19 functional components and hooks, Tailwind CSS 4 utilities, and `motion/react` transitions. Keep mobile-only rules (`< 768px`) scoped cleanly so desktop layouts stay intact.
- **Mobile (`mobile/`)**: React Native `0.88.2` + Expo SDK `58` + TypeScript `6` using React Navigation v7 and Reanimated 4. Reuse `ScreenContainer`, `useKeyboardInset`, `SPS3DLoader`, and `hasPermission()` (`src/config/roles.ts`).
- **Backend (`backend/`)**: Layered architecture (`Route → Middleware → Controller → Service → Repository → Model`). Enforce RBAC in `roleMiddleware` and services (never rely on frontend hiding alone).
- **Faculty RBAC Baseline**: Read-only access to assigned projects (may add files & reviews on assigned projects), read-only access to all students, read-only access to scheduled meetings, and no access to Staff List or admin endpoints.
- **Security & Docs**: Never hardcode passwords, API keys, SMTP secrets, or database URIs (even in tests — use CI placeholders). Keep Markdown docs synchronized with real filenames and environment variables.
