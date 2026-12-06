# Installation Guide

Follow these steps to set up and run **Talent IQ** locally. Commands are verified against `package.json`, `backend/package.json`, and `frontend/package.json`.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [1. Clone the Repository](#1-clone-the-repository)
- [2. Install Dependencies](#2-install-dependencies)
- [3. Configure Environment Variables](#3-configure-environment-variables)
- [4. External Service Setup](#4-external-service-setup)
- [5. Run the Application](#5-run-the-application)
- [6. Verify the Setup](#6-verify-the-setup)
- [Common Setup Issues](#common-setup-issues)

---

## Prerequisites

- **Node.js** and **npm** (repository uses ES modules, Express 5, React 19, and Vite 7; note that no `engines` field or `.nvmrc` is pinned in the repository)
- **MongoDB** database (local instance or MongoDB Atlas cluster)
- **Clerk** account (for authentication keys)
- **Stream** account (for Stream Video & Stream Chat API key/secret)
- **Inngest** account / local Inngest dev server (optional for local dev because `protectRoute` includes a lazy Clerk user sync fallback, though `INNGEST_EVENT_KEY` / `INNGEST_SIGNING_KEY` placeholders exist in `.env.example`)

---

## 1. Clone the Repository

```bash
git clone https://github.com/anubhab-git/talent-IQ.git
cd talent-IQ
```

---

## 2. Install Dependencies

`backend/` and `frontend/` have separate `package.json` files and must both have their dependencies installed:

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

---

## 3. Configure Environment Variables

Copy the example files in both directories and populate them with your credentials:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

See [CONFIGURATION.md](./CONFIGURATION.md) for a full breakdown of every variable.

---

## 4. External Service Setup

1. **MongoDB**: Create a database and copy its connection URI into `backend/.env` as `DB_URL`. Collections (`users`, `sessions`) are created automatically by Mongoose on first write—no manual migration or seed script is required.
2. **Clerk**:
   - Create a Clerk application and copy the Publishable Key and Secret Key into `backend/.env` (`CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`) and `frontend/.env` (`VITE_CLERK_PUBLISHABLE_KEY`).
   - *(Optional for local dev)* Configure Clerk webhooks (`user.created`, `user.deleted`) to forward via Inngest if testing event-driven deletion/sync.
3. **Stream**:
   - Create a Stream app with both **Video & Audio** and **Chat** enabled.
   - Set `STREAM_API_KEY` and `STREAM_API_SECRET` in `backend/.env`, and `VITE_STREAM_API_KEY` in `frontend/.env`.

---

## 5. Run the Application

Open two terminal windows from the repository root:

**Terminal 1 — Backend API (runs on `PORT`, default `3000`):**

```bash
cd backend
npm run dev
```

*(For non-watch execution, run `npm start` inside `backend/`, or `npm start` from the repository root.)*

**Terminal 2 — Frontend SPA (Vite dev server, default `http://localhost:5173`):**

```bash
cd frontend
npm run dev
```

---

## 6. Verify the Setup

1. Check backend health at `http://localhost:3000/health` (or `http://localhost:3000/api/health`). Expect HTTP `200` with `"status": "ok"` and `"database": "connected"`.
2. Open Swagger UI at `http://localhost:3000/api-docs` to inspect the REST API specification.
3. Open `http://localhost:5173` in your browser, click **Get Started**, sign in via Clerk, and verify redirection to `/dashboard`.

---

## Common Setup Issues

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| `Error: STREAM_API_KEY or STREAM_API_SECRET is missing` on backend start | `backend/src/lib/stream.js` throws immediately on import if either Stream variable is empty | Ensure `STREAM_API_KEY` and `STREAM_API_SECRET` are set in `backend/.env` |
| `❌ DB_URL is not defined in environment variables` (exit code 1) | `backend/src/lib/db.js` exits if `DB_URL` is missing or unreachable | Set a valid MongoDB URI in `backend/.env` and verify network/IP allowlist access |
| `Error: Missing Clerk Publishable Key` in browser | `frontend/src/main.jsx` requires `VITE_CLERK_PUBLISHABLE_KEY` | Set `VITE_CLERK_PUBLISHABLE_KEY` in `frontend/.env` and restart Vite |
| CORS errors or `401 Unauthorized` on API calls | Mismatched `CLIENT_URL` or `VITE_API_URL` | Ensure `backend/.env` `CLIENT_URL` matches the frontend origin (e.g., `http://localhost:5173`) and `frontend/.env` `VITE_API_URL` ends with `/api` (`http://localhost:3000/api`) |
| Code execution fails in editor | Browser cannot reach `https://emkc.org/api/v2/piston/execute` | Verify outbound internet access or check public Piston API status |
