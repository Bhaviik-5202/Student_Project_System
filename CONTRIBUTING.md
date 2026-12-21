# 🤝 Contributing Guidelines

Thank you for contributing to the **Student Project Management System**!

---

## 🚀 How to Contribute

### 1. Reporting Bugs
- Search existing issues to avoid duplicates.
- Open an issue describing the bug, steps to reproduce, viewport/browser details (if UI-related), and expected behavior.

### 2. Suggesting Enhancements
- Open an issue detailing your proposed feature or improvement and which roles (`admin`, `faculty`, `student`) it affects.

### 3. Pull Requests
1. Fork the repository.
2. Create a feature branch:
   ```bash
   git checkout -b feature/my-new-feature
   ```
3. Follow project standards before opening a PR:
   - Format code with Prettier (`npm run format` inside `frontend/` or `backend/`).
   - Run frontend lint and production build:
     ```bash
     cd frontend
     npm run lint
     npm run build
     ```
   - Run backend integration tests:
     ```bash
     cd backend
     npm test
     ```
4. Commit with a clear conventional message:
   ```bash
   git commit -m "feat: add my new feature"
   ```
5. Push your branch and open a Pull Request.

---

## 📜 Code Style Guidelines

- **Frontend**: Use React 19 functional components and hooks, Tailwind CSS 4 utilities, and `motion/react` for transitions. Keep mobile-only overrides (`< 768px`) scoped safely so desktop navigation (`>= 768px`) stays unaffected.
- **Backend**: Follow the layered architecture (`Route → Middleware → Controller → Service → Repository → Model`). Enforce RBAC guards via `roleMiddleware` and validate inputs with `express-validator`.
- **Documentation & Commits**: Keep Markdown docs aligned with real filenames/env vars, never commit `.env` files or secrets, and use conventional commit prefixes (`feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `chore:`, `test:`).
