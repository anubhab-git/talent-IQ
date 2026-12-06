# Security Overview

This document outlines the security controls currently implemented in **Talent IQ**, along with verified security limitations and recommended hardening steps based strictly on the source code.

---

## Table of Contents

- [Authentication & Authorization Controls](#authentication--authorization-controls)
- [API & Transport Security](#api--transport-security)
- [Input Validation](#input-validation)
- [Secret Management](#secret-management)
- [Identified Security Limitations](#identified-security-limitations)
- [Recommended Improvements](#recommended-improvements)

---

## Authentication & Authorization Controls

- **Delegated Identity Management**: User credentials, sessions, and authentication flows are managed by **Clerk** (`@clerk/express` and `@clerk/clerk-react`). No passwords or auth secrets are stored in MongoDB.
- **Route Protection (`protectRoute`)**: All `/api/chat/*` and `/api/sessions/*` endpoints run Clerk's `requireAuth()` and verify `req.auth().userId` before resolving the MongoDB `User` record (`backend/src/middleware/protectRoute.js`).
- **Host-Only Session Termination**: `endSession` (`backend/src/controllers/sessionController.js`) verifies `session.host.toString() === req.user._id.toString()` and returns `403 Forbidden` for any other user.
- **2-Participant Room Lock**: `joinSession` prevents the host from joining their own room (`400`), rejects completed sessions (`400`), and returns `409 Conflict` if `session.participant` is already populated.
- **Scoped Stream Tokens**: `chatController.js` generates Stream tokens exclusively for `req.user.clerkId`.

---

## API & Transport Security

- **CORS Restriction**: `backend/src/server.js` restricts cross-origin requests to `ENV.CLIENT_URL` (`cors({ origin: ENV.CLIENT_URL, credentials: true })`).
- **Session Credentials**: `frontend/src/lib/axios.js` configures `withCredentials: true` so Clerk session cookies are transmitted without manually storing tokens in `localStorage`.
- **Sandboxed Code Execution**: User-written code is sent to the external Piston execution API (`https://emkc.org/api/v2/piston/execute`) rather than evaluated on the Express backend server.

---

## Input Validation

- **Mongoose Schema Validation**:
  - `User`: requires `name`, `email` (`unique`), and `clerkId` (`unique`).
  - `Session`: requires `problem`, `difficulty` (`enum: ["easy", "medium", "hard"]`), and `host`; `status` is constrained to `enum: ["active", "completed"]`.
- **Controller Checks**:
  - `createSession` rejects requests missing `problem` or `difficulty` with `400`.
  - `joinSession` and `endSession` verify session existence (`404`) and lifecycle status (`400`).

---

## Secret Management

- **Environment Isolation**: Sensitive values (`DB_URL`, `STREAM_API_SECRET`, `CLERK_SECRET_KEY`, `INNGEST_SIGNING_KEY`, `INNGEST_EVENT_KEY`) live in `.env` files, while `.env.example` files contain safe placeholder values.
- **Git Ignore Rules**: Root `.gitignore` excludes `.env`, `node_modules`, and `.qodo`.
- **Client Bundle Scope**: Only public keys (`VITE_CLERK_PUBLISHABLE_KEY`, `VITE_STREAM_API_KEY`) and the API base URL (`VITE_API_URL`) are prefixed with `VITE_` for frontend exposure.

---

## Identified Security Limitations

Verified directly from the current codebase:

1. **Email & `clerkId` Exposure in Session Endpoints**: `getActiveSessions` and `getSessionById` (`backend/src/controllers/sessionController.js`) populate `host` and `participant` with `"name profileImage email clerkId"`, exposing users' email addresses and Clerk IDs to any authenticated user calling `/api/sessions/active` or `/api/sessions/:id`.
2. **Unrestricted Session Read Access**: `getSessionById` (`GET /api/sessions/:id`) does not check whether the requester is the host, participant, or joining an open active room—any authenticated Clerk user with a session ID can read its details, including completed sessions.
3. **Missing ObjectId Validation**: `getSessionById`, `joinSession`, and `endSession` pass `req.params.id` directly to `Session.findById(id)` without checking `mongoose.Types.ObjectId.isValid(id)`, causing Mongoose `CastError` exceptions to fall through to `500 Internal Server Error`.
4. **No Rate Limiting or Security Headers**: The Express server does not use `helmet`, request size limits beyond `express.json()` defaults, or rate-limiting middleware (e.g., `express-rate-limit`).
5. **Unvalidated `problem` String**: `createSession` checks only that `problem` is truthy; it does not validate `problem` against the known catalog or enforce string length limits.
6. **Public Swagger & Health Endpoints**: `/api-docs`, `/api-docs.json`, `/health`, and `/api/health` are publicly accessible without authentication in all environments.
7. **Inngest Endpoint Configuration**: Ensure `INNGEST_SIGNING_KEY` is configured in production so `/api/inngest` verifies incoming requests from Inngest Cloud.

---

## Recommended Improvements

- Omit `email` (and optionally `clerkId` where not needed) from `populate()` projections in `getActiveSessions` and `getSessionById`.
- Enforce read authorization on `GET /api/sessions/:id` for completed or private sessions.
- Validate `mongoose.Types.ObjectId.isValid(id)` in session route handlers/middleware and return `400 Bad Request` on invalid IDs.
- Add `helmet` and API rate limiting (`express-rate-limit`) to `backend/src/server.js`.
- Validate `problem` length/format on `POST /api/sessions` and consider gating `/api-docs` behind `NODE_ENV !== "production"` if API docs should remain internal.
