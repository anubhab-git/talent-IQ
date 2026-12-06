# Changelog

> [!NOTE]
> No formal Git release tags exist in this repository (`git tag -l` is empty). Rather than fabricating version numbers or release dates, this changelog records only verified milestones from the repository's `main` branch commit/PR history and current uncommitted working-tree additions.

---

## Unreleased (Working Tree Changes on `main`)

Changes present in the local working tree beyond commit `6cfecd6`:

- **OpenAPI / Swagger Documentation**: Added `backend/src/lib/swagger.js` and mounted `/api-docs` and `/api-docs.json` in `backend/src/server.js` using `swagger-ui-express`.
- **Health Check Endpoints**: Added `/health` and `/api/health` handlers reporting MongoDB connection state, uptime, and timestamp.
- **Lazy Clerk User Sync Fallback**: Updated `backend/src/middleware/protectRoute.js` to fetch missing users from `clerkClient.users.getUser(clerkId)` and upsert them into MongoDB and Stream Chat automatically.
- **Session & Inngest Hardening**: Updated `sessionController.js`, `sessionRoute.js`, `chatController.js`, `inngest.js`, `Navbar.jsx`, and `SessionPage.jsx` (including resilient Stream cleanup during `endSession`, `attemptedJoinRef` guard in `SessionPage`, and `$setOnInsert` upsert in `syncUser`).

---

## Git Commit & Pull Request History (`main`)

Verified via `git log --oneline`:

- **PR #18 (`6cfecd6`)** — Deployment error fixes (`49e8499`)
- **PR #17 (`38b0b76`)** — Error fix (`326f9dc`)
- **PR #16 (`d1b0baa`)** — Vercel deployment & Vite React plugin fix (`abcaebf`)
- **Docs & Metadata (`d7664a5`–`d4563ab`)** — Added `README.md`, `LICENSE` (MIT), `.env.example` templates, and updated HTML title to `Talent IQ`
- **PR #15 (`ae45c21`)** — Added `SessionPage` and fixed `useStreamClient.js`
- **PR #14 (`2afe07d`)** — Added `DashboardPage`
- **PR #13 (`d6171c3`)** — Added `ProblemPage` (problem detail & solo runner)
- **PR #12 & PR #11 (`1128925`, `32cd0d7`)** — Added `ProblemsPage` and expanded the coding problems catalog
- **PR #10 (`91f3dd9`)** — Added `HomePage` (landing page)
- **PR #9 (`27b20ca`)** — Frontend tools setup
- **PR #8 (`485b0f9`)** — Added session routes and `sessionController.js`
- **PR #7 (`adf200a`)** — Implemented server-side Clerk auth middleware
- **PR #6 (`dbbb13f`)** — Implemented Clerk & Stream user synchronization
- **PR #3 – PR #5 (`8b9905b`–`ad78f2e`)** — Auth & MongoDB sync via Inngest
- **PR #2 (`92d4c18`)** — Database setup and `DB_URL` validation check
- **PR #1 (`3eeaa61`)** — Initial deployment configuration
