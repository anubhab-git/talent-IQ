# Contributing Guide

Thank you for your interest in contributing to **Talent IQ**. This guide reflects the repository's actual structure, tooling, and coding conventions.

---

## Table of Contents

- [Development Setup](#development-setup)
- [Project Conventions](#project-conventions)
- [Branching & Pull Request Workflow](#branching--pull-request-workflow)
- [Commit Message Guidelines](#commit-message-guidelines)
- [Checks Before Opening a PR](#checks-before-opening-a-pr)
- [License Note](#license-note)

---

## Development Setup

1. Follow [INSTALLATION.md](./INSTALLATION.md) to clone the repository, install dependencies in both `backend/` and `frontend/`, and configure `backend/.env` and `frontend/.env`.
2. Run the backend and frontend dev servers in separate terminals:
   ```bash
   # Terminal 1
   cd backend && npm run dev

   # Terminal 2
   cd frontend && npm run dev
   ```

---

## Project Conventions

### JavaScript & Module System

- Both `backend/` and `frontend/` use **ES Modules** (`"type": "module"`). Always include `.js` extensions on relative imports in `backend/src/` (required by Node.js ESM resolution).
- The project uses **JavaScript / JSX** (no TypeScript).

### Backend Conventions (`backend/src/`)

- **Separation of Concerns**:
  - `routes/` defines Express routers and attaches `protectRoute` middleware.
  - `controllers/` holds async request handlers returning consistent JSON error payloads (`{ message: "..." }`).
  - `models/` defines Mongoose schemas with `{ timestamps: true }`.
  - `lib/` encapsulates third-party SDK initialization (`db.js`, `env.js`, `inngest.js`, `stream.js`, `swagger.js`).
- **API Documentation**: Keep `backend/src/lib/swagger.js` updated whenever routes, parameters, or response schemas change.

### Frontend Conventions (`frontend/src/`)

- **UI Styling**: Use Tailwind CSS v4 utility classes and DaisyUI v5 component classes (`btn`, `card`, `badge`, `modal`, `select`, `stats`). Icons come from `lucide-react`.
- **Server State**: Add Axios endpoint methods in `frontend/src/api/` and wrap them with TanStack Query hooks (`useQuery` / `useMutation`) in `frontend/src/hooks/`.
- **Feedback**: Use `react-hot-toast` (`toast.success` / `toast.error`) for user-facing mutation and execution feedback.
- **Problems Catalog**: Follow the existing schema in `frontend/src/data/problems.js` (`id`, `title`, `difficulty`, `category`, `description`, `examples`, `constraints`, `starterCode`, `expectedOutput` for `javascript`, `python`, and `java`).

---

## Branching & Pull Request Workflow

Based on existing repository history (`anubhab-git/talent-IQ`), feature branches are created per page, route, or fix (e.g., `session-routes`, `dashboard-page`, `error-fix`) and merged into `main` via Pull Requests:

1. Fork or branch off `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Keep changes scoped and avoid modifying unrelated files.
3. Do not commit `.env` files, secrets, or `node_modules/`.
4. Open a Pull Request targeting `main` describing:
   - What changed and why
   - Affected backend endpoints / frontend routes
   - Any new environment variables (update `.env.example` and `docs/CONFIGURATION.md` if added)

---

## Commit Message Guidelines

Use concise, descriptive commit messages (imperative or short summary style, e.g., `fix: validate session id parameter` or `Add unit tests for sessionController`).

---

## Checks Before Opening a PR

Because no automated test suite currently exists in the repository (see [TESTING.md](./TESTING.md)), run the available frontend checks and verify backend startup manually:

```bash
# 1. Lint frontend code
cd frontend
npm run lint

# 2. Verify production frontend build
npm run build
```

Manually verify `/health`, `/api-docs`, Clerk login, solo problem execution, and 1-on-1 session creation/joining/ending if your changes touch those flows.

---

## License Note

The repository root [LICENSE](../LICENSE) specifies the **MIT License** (`Copyright (c) 2026 Anubhab Ghosh`), while `package.json` and `backend/package.json` currently list `"license": "ISC"`. Contributors should clarify/align this metadata if distributing packages externally.
