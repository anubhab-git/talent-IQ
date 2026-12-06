# Application Workflows

This document details the complete end-to-end user journeys and system interactions across authentication, solo coding practice, and live 1-on-1 interview sessions.

---

## Table of Contents

- [1. User Journey Overview](#1-user-journey-overview)
- [2. Solo Practice Workflow](#2-solo-practice-workflow)
- [3. Live 1-on-1 Interview Session Workflow](#3-live-1-on-1-interview-session-workflow)
  - [3.1 Session Creation (Host)](#31-session-creation-host)
  - [3.2 Session Joining (Participant)](#32-session-joining-participant)
  - [3.3 Live Room Execution & Communication](#33-live-room-execution--communication)
  - [3.4 Session Termination & Redirect](#34-session-termination--redirect)
- [4. Background User Sync & Deletion Workflow](#4-background-user-sync--deletion-workflow)

---

## 1. User Journey Overview

```mermaid
flowchart TD
    Landing["/ (HomePage)"] -->|"Sign In via Clerk Modal"| Dashboard["/dashboard (DashboardPage)"]
    Dashboard -->|"Navbar: Problems"| Problems["/problems (ProblemsPage)"]
    Problems -->|"Select Problem"| Practice["/problem/:id (ProblemPage)"]
    Dashboard -->|"Click 'Create Session' modal"| CreateRoom["POST /api/sessions"]
    CreateRoom -->|"Navigate to /session/:id"| SessionRoom["/session/:id (SessionPage)"]
    Dashboard -->|"Click 'Join' or 'Rejoin' on Live Session"| SessionRoom
    SessionRoom -->|"Host clicks 'End Session' or CallControls Leave"| Dashboard
```

---

## 2. Solo Practice Workflow

1. From `Navbar`, the user navigates to `/problems` (`ProblemsPage.jsx`), which displays all 34 problems from `PROBLEMS` (`frontend/src/data/problems.js`) and totals by difficulty.
2. Clicking a problem card navigates to `/problem/:id` (`ProblemPage.jsx`).
3. `ProblemPage` renders a horizontal split layout (`react-resizable-panels`):
   - **Left (`40%`)**: `ProblemDescription` with title, difficulty badge, category, problem-switcher `<select>`, description, examples, and constraints.
   - **Right (`60%`)**: Vertical split with `CodeEditorPanel` (`70%`) and `OutputPanel` (`30%`).
4. Switching languages (`javascript`, `python`, `java`) loads `currentProblem.starterCode[newLang]` and clears previous output.
5. Clicking **Run Code** invokes `executeCode(selectedLanguage, code)` (`frontend/src/lib/piston.js`), sending a `POST` to `https://emkc.org/api/v2/piston/execute`.
6. When Piston returns `success: true`, `ProblemPage` runs `normalizeOutput()` on both actual and `currentProblem.expectedOutput[selectedLanguage]`:
   - **Match**: Fires dual `canvas-confetti` bursts and `toast.success("All tests passed! Great job!")`.
   - **Mismatch**: Displays `toast.error("Tests failed. Check your output!")`.
   - **Runtime/Compile Error (`stderr`)**: Displays error output in `OutputPanel` and `toast.error("Code execution failed!")`.

---

## 3. Live 1-on-1 Interview Session Workflow

### 3.1 Session Creation (Host)

1. On `/dashboard`, the host clicks **Create Session** (`WelcomeSection.jsx`) to open `CreateSessionModal.jsx`.
2. Selecting a problem from the dropdown sets `roomConfig = { problem: selectedProblem.title, difficulty: selectedProblem.difficulty }`.
3. Clicking **Create** invokes `useCreateSession` -> `POST /api/sessions` with lowercase `difficulty`.
4. `sessionController.createSession`:
   - Generates `callId = "session_<timestamp>_<random>"`.
   - Saves the `Session` document in MongoDB (`status: "active"`, `host: req.user._id`).
   - Calls `streamClient.video.call("default", callId).getOrCreate(...)`.
   - Calls `chatClient.channel("messaging", callId, { members: [clerkId], ... }).create()`.
   - Returns `201 { session }`.
5. The frontend closes the modal and navigates to `/session/${data.session._id}`.

### 3.2 Session Joining (Participant)

1. Another signed-in user sees the room in `ActiveSessions` (`1/2`, `OPEN`) on `/dashboard` and clicks **Join** (or visits `/session/:id` directly).
2. `SessionPage.jsx` loads session data via `useSessionById(id)` (which polls every 5 seconds).
3. A `useEffect` detects `!isHost && !isParticipant && session.status === "active" && !session.participant` and invokes `POST /api/sessions/:id/join` once (`attemptedJoinRef` prevents duplicate calls).
4. `sessionController.joinSession` validates the session is active, not hosted by the caller, and has `participant === null` (otherwise `409 Session is full`), sets `session.participant = req.user._id`, and adds `clerkId` to the Stream Chat channel (`channel.addMembers([clerkId])`).
5. The `onSuccess: refetch` callback refreshes session state so `isParticipant` becomes `true`.

### 3.3 Live Room Execution & Communication

```mermaid
sequenceDiagram
    actor Host
    actor Participant
    participant FE as SessionPage & useStreamClient
    participant API as Express Backend
    participant Stream as Stream Video & Chat
    participant Piston as Piston API

    Note over FE,Stream: Both Host and Participant connect once isHost or isParticipant is true
    FE->>API: GET /api/chat/token
    API-->>FE: { token, userId, userName, userImage }
    FE->>Stream: StreamVideoClient -> call("default", callId).join({ create: true })
    FE->>Stream: StreamChat.connectUser() -> channel("messaging", callId).watch()

    Host->>Stream: Video / Audio / Screen Share / Chat messages
    Stream-->>Participant: Real-time WebRTC media & WebSocket messages

    Participant->>Piston: Click "Run Code" -> POST /execute
    Piston-->>Participant: stdout / stderr (local OutputPanel)

    loop Every 5 seconds (useSessionById)
        FE->>API: GET /api/sessions/:id
        API-->>FE: { session }
    end
```

### 3.4 Session Termination & Redirect

1. The host clicks **End Session** in `SessionPage.jsx` and confirms the browser `confirm()` dialog.
2. `useEndSession` calls `POST /api/sessions/:id/end`.
3. `sessionController.endSession` verifies the caller is the host, deletes the Stream Video call (`hard: true`), deletes the Stream Chat channel, sets `session.status = "completed"`, and saves.
4. The host navigates immediately to `/dashboard`.
5. Within 5 seconds, the participant's `useSessionById` poll receives `session.status === "completed"`, triggering `navigate("/dashboard")` in `SessionPage.jsx`.
6. Note: On unmount, `useStreamClient.js` cleans up by leaving the video call and disconnecting the Stream Video and Chat clients.

---

## 4. Background User Sync & Deletion Workflow

1. **User Created**: Clerk emits `clerk/user.created` -> Inngest invokes `syncUser` (`backend/src/lib/inngest.js`) -> connects to MongoDB -> upserts `User` (`$setOnInsert`) -> calls `upsertStreamUser`.
2. **User Deleted**: Clerk emits `clerk/user.deleted` -> Inngest invokes `deleteUserFromDB` -> connects to MongoDB -> deletes `User` by `clerkId` -> calls `deleteStreamUser`.
3. **Local Dev Fallback**: If webhooks are not forwarded locally, `protectRoute.js` performs the user lookup and Clerk-to-MongoDB/Stream sync lazily on the user's first API request.
