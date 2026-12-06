# Authentication & Authorization

Talent IQ delegates identity management to **Clerk**, enforces route protection on both the React SPA and the Express REST API, and issues scoped **Stream** tokens for video and chat rooms.

---

## Table of Contents

- [Authentication Mechanism](#authentication-mechanism)
- [Registration & Sign-In Workflow](#registration--sign-in-workflow)
- [Session & Token Management](#session--token-management)
- [Authorization & Access Control](#authorization--access-control)
- [Protected Routes Inventory](#protected-routes-inventory)
- [Security Implementation Details](#security-implementation-details)

---

## Authentication Mechanism

- **Identity Provider**: Clerk (`@clerk/clerk-react` on frontend, `@clerk/express` on backend).
- **Frontend Provider**: `frontend/src/main.jsx` reads `VITE_CLERK_PUBLISHABLE_KEY` (throwing `"Missing Clerk Publishable Key"` if unset) and wraps `<App />` in `<ClerkProvider>`.
- **Backend Middleware**:
  - `backend/src/server.js` registers `clerkMiddleware()` globally after public `/health`, `/api/health`, `/api-docs`, and `/api-docs.json` endpoints.
  - Protected routes use `protectRoute` (`backend/src/middleware/protectRoute.js`), which verifies `req.auth()?.userId` populated by `clerkMiddleware()` (returning `401` JSON when missing/invalid) and resolves or lazily creates the MongoDB `User` record.

---

## Registration & Sign-In Workflow

```mermaid
sequenceDiagram
    actor User
    participant FE as React App (ClerkProvider)
    participant Clerk as Clerk Cloud
    participant Inngest as Inngest (/api/inngest)
    participant API as Express (protectRoute)
    participant DB as MongoDB (User)
    participant Stream as Stream Chat

    User->>FE: Click "Get Started" or "Start Coding Now"
    FE->>Clerk: Open SignInButton modal (sign up / sign in)
    Clerk-->>FE: Authenticated session + cookies
    FE->>FE: Redirect "/" -> "/dashboard"

    par Async Webhook Sync (when configured)
        Clerk->>Inngest: clerk/user.created event
        Inngest->>DB: Upsert User ($setOnInsert)
        Inngest->>Stream: chatClient.upsertUser()
    and Synchronous Fallback Sync (on first API call)
        FE->>API: GET /api/sessions/active (withCredentials: true)
        API->>API: requireAuth() verifies clerkId
        API->>DB: User.findOne({ clerkId })
        alt User not in MongoDB
            API->>Clerk: clerkClient.users.getUser(clerkId)
            API->>DB: Upsert User ($setOnInsert)
            API->>Stream: chatClient.upsertUser()
        end
        API-->>FE: 200 { sessions }
    end
```

---

## Session & Token Management

- **Browser-to-API Credentials & Cross-Origin JWT**:
  - `frontend/src/lib/axios.js` sets `withCredentials: true` (for same-site cookies in local development) and registers a request interceptor powered by Clerk's `getToken()` (wired from `frontend/src/App.jsx`) to attach `Authorization: Bearer <token>` on every API request. This ensures authenticated requests succeed across separate production origins (such as Vercel and Render).
  - Backend CORS (`server.js`) allows normalized origins from `ENV.CLIENT_URL` with `credentials: true`.
- **Stream Token Issuance**:
  - Once authenticated via `protectRoute`, the client calls `GET /api/chat/token`.
  - `chatController.js` generates a user-scoped Stream JWT via `chatClient.createToken(req.user.clerkId)` and returns `{ token, userId, userName, userImage }`.
  - `useStreamClient.js` passes this token to both `StreamVideoClient` (`initializeStreamClient`) and `StreamChat.getInstance(apiKey).connectUser(...)`.

---

## Authorization & Access Control

Talent IQ does not define admin/moderator roles; authorization is **resource-ownership and room-membership based**:

| Action | Rule Enforced | Enforcement Location |
| :--- | :--- | :--- |
| View `/dashboard`, `/problems`, `/problem/:id`, `/session/:id` | Must have `isSignedIn === true` from Clerk `useUser()` | `frontend/src/App.jsx` |
| Access `/api/chat/*` and `/api/sessions/*` | Valid Clerk authentication via `requireAuth()` + `req.auth().userId` | `backend/src/middleware/protectRoute.js` |
| Join a Session (`POST /api/sessions/:id/join`) | Session must be `"active"`, caller cannot be `session.host`, and `session.participant` must be `null` (2-person lock) | `backend/src/controllers/sessionController.js` |
| Connect to Stream Call & Chat in `SessionPage` | User must be either `session.host` or `session.participant` (`isHost \|\| isParticipant`) | `frontend/src/hooks/useStreamClient.js` |
| End a Session (`POST /api/sessions/:id/end`) | Caller's MongoDB `req.user._id` must match `session.host` (returns `403` otherwise) | `backend/src/controllers/sessionController.js` |

---

## Protected Routes Inventory

### Frontend Routes (`frontend/src/App.jsx`)

| Path | Unauthenticated Behavior | Authenticated Behavior |
| :--- | :--- | :--- |
| `/` | Renders `HomePage` | Redirects to `/dashboard` |
| `/dashboard` | Redirects to `/` | Renders `DashboardPage` |
| `/problems` | Redirects to `/` | Renders `ProblemsPage` |
| `/problem/:id` | Redirects to `/` | Renders `ProblemPage` |
| `/session/:id` | Redirects to `/` | Renders `SessionPage` |

### Backend Routes

- **Public**: `/health`, `/api/health`, `/api-docs`, `/api-docs.json`
- **Inngest Handler**: `/api/inngest` (verified by Inngest signing key when configured)
- **Protected (`protectRoute`)**:
  - `GET /api/chat/token`
  - `POST /api/sessions`
  - `GET /api/sessions/active`
  - `GET /api/sessions/my-recent`
  - `GET /api/sessions/:id`
  - `POST /api/sessions/:id/join`
  - `POST /api/sessions/:id/end`

---

## Security Implementation Details

- **No Custom Password Handling**: Passwords, MFA, and OAuth flows are handled entirely by Clerk; no password hashes or auth secrets are stored in MongoDB.
- **No Read-Authorization Filter on `GET /api/sessions/:id`**: Any authenticated Clerk user can read any session document by ID (`host` and `participant` populated with `name`, `email`, `profileImage`, `clerkId`), and `GET /api/sessions/active` exposes active sessions to all signed-in users so candidates can browse and join open rooms. See [SECURITY.md](./SECURITY.md) for security observations.
