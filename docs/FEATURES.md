# Features

This document inventories all features verified in the Talent IQ codebase, detailing how each works, which modules implement it, and its current implementation status.

---

## Table of Contents

- [Feature Status Summary](#feature-status-summary)
- [1. Landing Page & Clerk Authentication](#1-landing-page--clerk-authentication)
- [2. User Lifecycle Synchronization](#2-user-lifecycle-synchronization)
- [3. Interview Dashboard & Live Stats](#3-interview-dashboard--live-stats)
- [4. 1-on-1 Interview Session Creation & Room Locking](#4-1-on-1-interview-session-creation--room-locking)
- [5. Real-Time HD Video Calling & Screen Sharing](#5-real-time-hd-video-calling--screen-sharing)
- [6. Real-Time Session Text Chat](#6-real-time-session-text-chat)
- [7. VS Code-Powered Code Editor & Multi-Language Execution](#7-vs-code-powered-code-editor--multi-language-execution)
- [8. Practice Problems Catalog & Automated Test Feedback](#8-practice-problems-catalog--automated-test-feedback)
- [9. API Health Monitoring & OpenAPI Documentation](#9-api-health-monitoring--openapi-documentation)
- [Unimplemented or Incomplete UI/Feature Items](#unimplemented-or-incomplete-uifeature-items)

---

## Feature Status Summary

| Feature | Status | Primary Frontend Files | Primary Backend Files |
| :--- | :--- | :--- | :--- |
| Clerk Sign-In & Route Guards | **Implemented** | `App.jsx`, `HomePage.jsx`, `Navbar.jsx` | `server.js`, `protectRoute.js` |
| User Sync (Inngest + Fallback) | **Implemented** | — | `lib/inngest.js`, `middleware/protectRoute.js`, `lib/stream.js` |
| Dashboard Stats, Active & Recent Lists | **Implemented** | `DashboardPage.jsx`, `StatsCards.jsx`, `ActiveSessions.jsx`, `RecentSessions.jsx` | `sessionController.js` |
| Session Creation & 2-User Room Locking | **Implemented** | `CreateSessionModal.jsx`, `SessionPage.jsx`, `useSessions.js` | `sessionController.js`, `Session.js` |
| Host-Only Session Termination | **Implemented** | `SessionPage.jsx`, `useSessions.js` | `sessionController.js` |
| 1-on-1 Stream Video Call | **Implemented** | `useStreamClient.js`, `VideoCallUI.jsx`, `lib/stream.js` | `chatController.js`, `sessionController.js`, `lib/stream.js` |
| Collapsible Stream Chat | **Implemented** | `useStreamClient.js`, `VideoCallUI.jsx` | `chatController.js`, `sessionController.js`, `lib/stream.js` |
| Monaco Editor & Piston Execution | **Implemented** | `CodeEditorPanel.jsx`, `OutputPanel.jsx`, `lib/piston.js` | — (client-side external API call) |
| 34 Practice Problems + Auto Pass/Fail | **Implemented** | `ProblemsPage.jsx`, `ProblemPage.jsx`, `ProblemDescription.jsx`, `data/problems.js` | — |
| Health Check & Swagger Docs | **Implemented** | — | `server.js`, `lib/swagger.js` |
| Shared Real-Time Code Sync | **Not Implemented** | `SessionPage.jsx` uses local `useState` only | — |
| Automated Test Grading in Live Sessions | **Not Implemented** | `SessionPage.jsx` displays raw output only | — |
| "Watch Demo" Landing CTA | **UI Stub Only** | `HomePage.jsx` button has no `onClick` handler | — |

---

## 1. Landing Page & Clerk Authentication

- **What it does**: Presents the marketing landing page to signed-out visitors and opens Clerk's sign-in modal via **Get Started** or **Start Coding Now**. Redirects signed-in users away from `/` to `/dashboard`, and redirects signed-out users away from protected routes (`/dashboard`, `/problems`, `/problem/:id`, `/session/:id`) back to `/`.
- **How it works**: `App.jsx` reads `useUser()` (`isSignedIn`, `isLoaded`), waits until Clerk finishes loading (`if (!isLoaded) return null;`), and conditionally renders `<Routes>`. Authenticated pages render `Navbar.jsx` with Clerk's `<UserButton />`.
- **Modules**: `frontend/src/main.jsx`, `frontend/src/App.jsx`, `frontend/src/pages/HomePage.jsx`, `frontend/src/components/Navbar.jsx`.

---

## 2. User Lifecycle Synchronization

- **What it does**: Keeps MongoDB `User` documents and Stream Chat user records synchronized with Clerk accounts.
- **How it works**:
  1. **Async Event Path (Inngest)**: `/api/inngest` handles `clerk/user.created` (upserts `User` in MongoDB using `$setOnInsert` and calls `upsertStreamUser`) and `clerk/user.deleted` (deletes `User` from MongoDB and calls `deleteStreamUser`).
  2. **Synchronous Fallback Path (`protectRoute.js`)**: If a signed-in Clerk user calls any protected endpoint before an Inngest event has synced them, `protectRoute` fetches their profile via `clerkClient.users.getUser(clerkId)`, upserts the MongoDB `User` document, and upserts the Stream Chat user.
- **Modules**: `backend/src/lib/inngest.js`, `backend/src/middleware/protectRoute.js`, `backend/src/lib/stream.js`, `backend/src/models/User.js`.

---

## 3. Interview Dashboard & Live Stats

- **What it does**: Displays a personalized greeting (`WelcomeSection`), session counters (`StatsCards`), a live room list (`ActiveSessions`), and completed session history (`RecentSessions`).
- **How it works**:
  - `DashboardPage.jsx` calls `useActiveSessions()` (`GET /api/sessions/active`) and `useMyRecentSessions()` (`GET /api/sessions/my-recent`).
  - `StatsCards.jsx` displays `activeSessions.length` and `recentSessions.length` (note: `getMyRecentSessions` caps results at `.limit(20)`).
  - `ActiveSessions.jsx` shows each room's problem title, difficulty badge, host name, capacity (`1/2` or `2/2`), `OPEN`/`FULL` badge, and a **Join** / **Rejoin** link or disabled **Full** button.
  - `RecentSessions.jsx` lists completed sessions where the user was host or participant, with relative time (`formatDistanceToNow`) and completion date.
- **Modules**: `frontend/src/pages/DashboardPage.jsx`, `frontend/src/components/WelcomeSection.jsx`, `frontend/src/components/StatsCards.jsx`, `frontend/src/components/ActiveSessions.jsx`, `frontend/src/components/RecentSessions.jsx`, `backend/src/controllers/sessionController.js`.

---

## 4. 1-on-1 Interview Session Creation & Room Locking

- **What it does**: Allows a host to create a coding interview room, enforces a strict 2-person limit (1 host + 1 participant), and lets the host end the session.
- **How it works**:
  - **Create**: `CreateSessionModal.jsx` lets the user select one of the 34 problems from `PROBLEMS`, sets `difficulty` automatically from the problem definition, and posts `{ problem, difficulty }` to `POST /api/sessions`. The backend generates a `callId` (`session_<timestamp>_<random>`), saves the `Session`, creates a Stream Video call (`default` type), and creates a Stream Chat `messaging` channel with `[clerkId]` as initial member.
  - **Auto-Join & Room Locking**: When another authenticated user navigates to `/session/:id`, `SessionPage.jsx` checks `!isHost && !isParticipant && session.status === "active" && !session.participant` and triggers `POST /api/sessions/:id/join`. The backend rejects completed rooms (`400`), hosts trying to join as participants (`400`), and rooms that already have a `participant` (`409 Session is full`). On success, the backend saves `session.participant` and adds the user's `clerkId` to the Stream Chat channel.
  - **End Session**: The host clicks **End Session** (with browser `confirm()`), calling `POST /api/sessions/:id/end`. The backend verifies `session.host === req.user._id`, hard-deletes the Stream Video call, deletes the Stream Chat channel, and updates `status` to `"completed"`. `useSessionById` polls every 5 seconds so the participant automatically navigates to `/dashboard` once `status === "completed"`.
- **Modules**: `frontend/src/components/CreateSessionModal.jsx`, `frontend/src/pages/SessionPage.jsx`, `frontend/src/hooks/useSessions.js`, `backend/src/controllers/sessionController.js`.

---

## 5. Real-Time HD Video Calling & Screen Sharing

- **What it does**: Connects the host and participant in a 1-on-1 Stream Video call with microphone, camera, screen sharing, recording, and call leave controls.
- **How it works**: `useStreamClient.js` fetches a Stream JWT via `GET /api/chat/token`, initializes `StreamVideoClient` (`lib/stream.js`), and calls `client.call("default", session.callId).join({ create: true })`. `VideoCallUI.jsx` renders `<SpeakerLayout />` and `<CallControls onLeave={() => navigate("/dashboard")} />` from `@stream-io/video-react-sdk` along with a live `useParticipantCount()` badge.
- **Modules**: `frontend/src/hooks/useStreamClient.js`, `frontend/src/lib/stream.js`, `frontend/src/components/VideoCallUI.jsx`, `backend/src/controllers/chatController.js`.

---

## 6. Real-Time Session Text Chat

- **What it does**: Provides a collapsible in-room chat sidebar alongside the video call, supporting messages and threads.
- **How it works**: `useStreamClient.js` connects a `StreamChat` instance using the same token from `/api/chat/token` and watches `chatClientInstance.channel("messaging", session.callId)`. `VideoCallUI.jsx` toggles an animated drawer containing `stream-chat-react` components (`<Chat>`, `<Channel>`, `<Window>`, `<MessageList>`, `<MessageInput>`, `<Thread>`) using `str-chat__theme-dark`.
- **Modules**: `frontend/src/hooks/useStreamClient.js`, `frontend/src/components/VideoCallUI.jsx`, `backend/src/controllers/sessionController.js`.

---

## 7. VS Code-Powered Code Editor & Multi-Language Execution

- **What it does**: Embeds a Monaco Editor (`vs-dark` theme, line numbers, minimap disabled, automatic layout) with JavaScript, Python, and Java language switching and remote code execution.
- **How it works**: `CodeEditorPanel.jsx` loads starter code for the selected language and triggers `executeCode(selectedLanguage, code)` from `frontend/src/lib/piston.js`, which sends a `POST` request to `https://emkc.org/api/v2/piston/execute` (`javascript` `18.15.0`, `python` `3.10.0`, `java` `15.0.2`). `OutputPanel.jsx` displays `stdout` (green) or `stderr` / error messages (red).
- **Modules**: `frontend/src/components/CodeEditorPanel.jsx`, `frontend/src/components/OutputPanel.jsx`, `frontend/src/lib/piston.js`.

---

## 8. Practice Problems Catalog & Automated Test Feedback

- **What it does**: Lets users browse 34 algorithmic problems and practice solo with automated pass/fail verification.
- **How it works**:
  - `ProblemsPage.jsx` renders all 34 entries from `PROBLEMS` (`frontend/src/data/problems.js`) with difficulty badges, categories, descriptions, and difficulty count summary cards (16 Easy, 9 Medium, 9 Hard).
  - `ProblemPage.jsx` provides a horizontal/vertical resizable split view (`ProblemDescription`, `CodeEditorPanel`, `OutputPanel`) with a problem switcher dropdown.
  - When **Run Code** succeeds in `ProblemPage.jsx`, `normalizeOutput()` trims whitespace and standardizes array/comma formatting before comparing against `currentProblem.expectedOutput[selectedLanguage]`. Matching output triggers dual-side `canvas-confetti` bursts and `toast.success("All tests passed! Great job!")`; mismatches show `toast.error("Tests failed. Check your output!")`.
- **Modules**: `frontend/src/pages/ProblemsPage.jsx`, `frontend/src/pages/ProblemPage.jsx`, `frontend/src/components/ProblemDescription.jsx`, `frontend/src/data/problems.js`.

---

## 9. API Health Monitoring & OpenAPI Documentation

- **What it does**: Exposes unauthenticated server/database health endpoints and interactive Swagger API documentation.
- **How it works**:
  - `GET /health` and `GET /api/health` inspect `mongoose.connection.readyState` and return HTTP `200` (`status: "ok"`) when connected or `503` (`status: "degraded"`) otherwise, along with `uptimeSeconds` and `timestamp`.
  - `GET /api-docs` serves `swagger-ui-express` using the OpenAPI 3.0.3 definition in `backend/src/lib/swagger.js`, and `GET /api-docs.json` returns the raw JSON spec.
- **Modules**: `backend/src/server.js`, `backend/src/lib/swagger.js`.

---

## Unimplemented or Incomplete UI/Feature Items

- **Shared Live Code Editing**: `SessionPage.jsx` holds editor contents in local `useState` only; edits are not broadcast between interviewer and candidate.
- **Automated Test Checking in Live Sessions**: Unlike `ProblemPage.jsx`, `SessionPage.jsx` does not compare Piston output against `expectedOutput`.
- **Landing Page "Watch Demo" Button**: `HomePage.jsx` renders a `"Watch Demo"` button without an `onClick` handler or destination modal/video.
