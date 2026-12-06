# Testing & Quality Verification

This document accurately reflects the current state of testing and static analysis in the **Talent IQ** repository.

---

## Table of Contents

- [Testing Overview](#testing-overview)
- [Existing Automated Checks](#existing-automated-checks)
- [Manual Verification Workflows](#manual-verification-workflows)
- [Known Testing Limitations](#known-testing-limitations)

---

## Testing Overview

**There are currently no automated unit tests, integration tests, end-to-end (E2E) tests, or test runners configured in this repository.**

- **Root `package.json`**: Contains only `"start": "npm run start --prefix backend"`; no `test` script.
- **`backend/package.json`**: Contains only `dev` and `start` scripts; no test framework (e.g., Jest, Vitest, Supertest, Mocha) is installed.
- **`frontend/package.json`**: Contains `dev`, `build`, `lint`, and `preview` scripts; no test framework or component testing library is installed.
- **Test Coverage**: Not measurable because no test suite exists.

---

## Existing Automated Checks

### Frontend Linting (`ESLint`)

The frontend includes ESLint 9 configured in [frontend/eslint.config.js](../frontend/eslint.config.js) with:
- `@eslint/js` recommended rules
- `eslint-plugin-react-hooks` (`recommended-latest`)
- `eslint-plugin-react-refresh` (`vite`)
- `no-unused-vars` (`varsIgnorePattern: "^[A-Z_]"`)

Run frontend linting with:

```bash
cd frontend
npm run lint
```

### Frontend Production Build Check

Verify Vite bundling succeeds without syntax or import resolution errors:

```bash
cd frontend
npm run build
```

### GitHub Actions CI Pipeline

Defined in [.github/workflows/ci.yml](../.github/workflows/ci.yml), running automatically on pushes to `main` / `feat/**` and pull requests targeting `main`:

- **`frontend` job**: Installs dependencies (`npm ci`), runs `npm run lint`, and runs `npm run build` on Node 22.
- **`backend` job**: Installs dependencies (`npm ci`), runs `find src -name "*.js" -exec node --check {} +`, and validates [backend/src/lib/swagger.js](../backend/src/lib/swagger.js) exports an OpenAPI spec.

---

## Manual Verification Workflows

Until an automated test suite is added, changes can be verified manually:

1. **API Health & OpenAPI Spec**:
   - Start the backend (`cd backend && npm run dev`) and verify `GET http://localhost:3000/health` returns `200` (`"status": "ok"`).
   - Inspect endpoints interactively at `http://localhost:3000/api-docs`.
2. **Authentication & Dashboard**:
   - Sign in via Clerk on `http://localhost:5173`, confirm redirect to `/dashboard`, and verify `User` creation in MongoDB.
3. **Solo Practice Mode**:
   - Open `/problems`, navigate to `/problem/two-sum`, write a valid solution, click **Run Code**, and verify Piston execution output and confetti feedback.
4. **1-on-1 Interview Session**:
   - Create a session from `/dashboard`, join from a second Clerk user in another browser/incognito window, verify Stream Video/Chat connection and `2/2` room lock (a third user cannot claim the slot via `POST /api/sessions/:id/join`), and verify host **End Session** redirects both users.

---

## Known Testing Limitations

- No automated tests cover `sessionController.js` room-locking, authorization (`403` on non-host `endSession`, `409` on full room), or `protectRoute.js` user sync fallback.
- No automated validation checks that all 34 entries in `frontend/src/data/problems.js` compile and match `expectedOutput` across JavaScript, Python, and Java on Piston.
- No frontend component or hook tests exist for `useStreamClient.js` cleanup or `ProblemPage.jsx` `normalizeOutput()`.
