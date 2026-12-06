# Known Issues & Verified Limitations

Every item documented below was verified directly by inspecting the source code in `frontend/` and `backend/`.

---

## Table of Contents

- [Missing / Incomplete Features](#missing--incomplete-features)
- [Verified Bugs & Edge Cases](#verified-bugs--edge-cases)
- [Technical Debt & Configuration Mismatches](#technical-debt--configuration-mismatches)

---

## Missing / Incomplete Features

1. **No Real-Time Collaborative Code Synchronization in Live Sessions**
   - **Location**: [frontend/src/pages/SessionPage.jsx](../frontend/src/pages/SessionPage.jsx#L48)
   - **Details**: `code` is stored solely in local React `useState`. Edits typed by the host or participant in Monaco Editor are **not** synced to the other user's editor; collaboration relies on Stream Video screen sharing and Stream Chat.
2. **No Automated Test Verification in Live Sessions**
   - **Location**: [frontend/src/pages/SessionPage.jsx](../frontend/src/pages/SessionPage.jsx#L84-L91)
   - **Details**: Unlike `ProblemPage.jsx`, `SessionPage.jsx`'s `handleRunCode` only passes Piston output to `OutputPanel` and does not run `checkIfTestsPassed()` against `expectedOutput` or display pass/fail toasts.
3. **Non-Functional "Watch Demo" Button on Landing Page**
   - **Location**: [frontend/src/pages/HomePage.jsx](../frontend/src/pages/HomePage.jsx#L94-L97)
   - **Details**: The `"Watch Demo"` button has no `onClick` handler, modal, or link attached.
4. **No Automated Test Suite**
   - **Location**: Root, `backend/package.json`, `frontend/package.json`
   - **Details**: There are no unit, integration, or E2E tests or test runner configurations anywhere in the repository.

---

## Verified Bugs & Edge Cases

1. **Infinite Loading Spinner for a 3rd User Visiting a Full Session**
   - **Location**: [frontend/src/hooks/useStreamClient.js](../frontend/src/hooks/useStreamClient.js#L12-L21)
   - **Details**: `isInitializingCall` initializes to `true`. When a third user (neither `isHost` nor `isParticipant`) visits a full `/session/:id`, `joinSession` fails with `409 Session is full` (showing a toast), and `initCall` returns early at `if (!isHost && !isParticipant) return;` **before** reaching `finally { setIsInitializingCall(false); }`. Consequently, `SessionPage.jsx` renders the `"Connecting to video call..."` spinner indefinitely instead of an explicit "Session is full" screen.
2. **Stream Cleanup Triggered on `session` Object Updates**
   - **Location**: [frontend/src/hooks/useStreamClient.js](../frontend/src/hooks/useStreamClient.js#L80), [frontend/src/hooks/useSessions.js](../frontend/src/hooks/useSessions.js#L39)
   - **Details**: `useStreamClient`'s `useEffect` depends on `[session, loadingSession, isHost, isParticipant]`, while `useSessionById` polls every 5 seconds. Whenever `session` data changes (e.g., when a participant joins and `session.participant` updates), the effect's cleanup runs `videoCall.leave()`, `chatClientInstance.disconnectUser()`, and `disconnectStreamClient()` and re-initializes the call.
3. **Malformed Session ID Returns HTTP `500` Instead of `400` / `404`**
   - **Location**: [backend/src/controllers/sessionController.js](../backend/src/controllers/sessionController.js#L82)
   - **Details**: `getSessionById`, `joinSession`, and `endSession` do not validate `mongoose.Types.ObjectId.isValid(id)`, causing invalid IDs to throw a Mongoose `CastError` caught as `500 Internal Server Error`.
4. **Java Starter Code Missing `BiFunction` Import in Problem #34**
   - **Location**: [frontend/src/data/problems.js](../frontend/src/data/problems.js#L2237-L2249)
   - **Details**: The Java template for `"shortest-path-visiting-all-points-with-costs"` imports `java.util.*` and references `BiFunction<Integer,Integer,Integer>`, which resides in `java.util.function.BiFunction` and requires an explicit `import java.util.function.BiFunction;` to compile on Java 15.
5. **Unreachable Active Branch in `RecentSessions.jsx` & Capped "Total Sessions" Label**
   - **Location**: [frontend/src/components/RecentSessions.jsx](../frontend/src/components/RecentSessions.jsx#L26-L38), [frontend/src/components/StatsCards.jsx](../frontend/src/components/StatsCards.jsx#L28-L29)
   - **Details**: `GET /api/sessions/my-recent` returns only `status: "completed"` sessions (capped at 20), so the `session.status === "active"` styling in `RecentSessions.jsx` is never triggered, and `StatsCards.jsx` displays that capped list length (`<= 20`) under the label `"Total Sessions"`.

---

## Technical Debt & Configuration Mismatches

1. **License Metadata Mismatch**: [LICENSE](../LICENSE) specifies the **MIT License**, whereas [package.json](../package.json) and [backend/package.json](../backend/package.json) specify `"license": "ISC"`.
2. **External Code Execution Dependency**: [frontend/src/lib/piston.js](../frontend/src/lib/piston.js) relies on the public `https://emkc.org/api/v2/piston/execute` endpoint directly from the browser; downtime, rate limiting, or network restrictions on Piston affect all code execution.
3. **Clerk Env Variables Bypass `env.js`**: `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` appear in `backend/.env.example` and are read from `process.env` by `@clerk/express`, rather than being exported through `backend/src/lib/env.js`.
