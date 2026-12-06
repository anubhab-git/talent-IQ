# System Architecture

This document describes the actual architecture of **Talent IQ**, derived from inspecting the frontend, backend, database models, middleware, and third-party SDK integrations.

---

## Table of Contents

- [High-Level System Architecture](#high-level-system-architecture)
- [Frontend Architecture](#frontend-architecture)
- [Backend Architecture](#backend-architecture)
- [Database Architecture](#database-architecture)
- [Module Interactions & Request-Response Lifecycle](#module-interactions--request-response-lifecycle)
- [Data Flow Diagrams](#data-flow-diagrams)
- [External Integrations](#external-integrations)
- [Important Architectural Decisions](#important-architectural-decisions)

---

## High-Level System Architecture

Talent IQ follows a **client-server SPA + REST API** architecture combined with managed cloud services for authentication (Clerk), real-time video/chat (Stream), async event workflows (Inngest), and sandboxed code execution (Piston API).

```mermaid
flowchart TB
    subgraph Client["Frontend SPA (React 19 + Vite)"]
        UI["Pages & Components<br/>(Home, Dashboard, Problems, Problem, Session)"]
        RQ["TanStack React Query<br/>(Caching & 5s Session Polling)"]
        Axios["Axios Client<br/>(withCredentials: true)"]
        Monaco["Monaco Editor<br/>(@monaco-editor/react)"]
        StreamSDK["Stream Video & Chat React SDKs"]
        ClerkFE["Clerk React Provider"]
    end

    subgraph Backend["Backend REST API (Node.js + Express 5)"]
        Express["Express Server<br/>(server.js)"]
        ClerkMW["Clerk Middleware &<br/>protectRoute Guard"]
        Controllers["Controllers<br/>(sessionController, chatController)"]
        InngestServe["Inngest Endpoint<br/>(/api/inngest)"]
        Swagger["Swagger UI<br/>(/api-docs, /api-docs.json)"]
    end

    subgraph Data["Persistence"]
        Mongo[("MongoDB<br/>(Mongoose: User, Session)")]
    end

    subgraph External["External Services"]
        Clerk["Clerk Auth & Webhooks"]
        Stream["Stream Video & Stream Chat APIs"]
        Inngest["Inngest Cloud"]
        Piston["Piston Code Execution API<br/>(emkc.org/api/v2/piston)"]
    end

    UI --> RQ
    RQ --> Axios
    UI --> Monaco
    UI --> StreamSDK
    UI --> ClerkFE

    Axios -->|"HTTPS/JSON + Clerk Cookie/JWT"| Express
    Express --> ClerkMW
    ClerkMW --> Controllers
    Controllers --> Mongo
    Controllers -->|"Room/Channel CRUD & User Tokens"| Stream
    Express --> Swagger
    Express --> InngestServe

    ClerkFE <-->|"Auth Session"| Clerk
    Clerk -->|"user.created / user.deleted"| Inngest
    Inngest -->|"Invoke Functions"| InngestServe
    InngestServe --> Mongo
    InngestServe -->|"Upsert / Delete User"| Stream

    StreamSDK <-->|"WebRTC Video & WebSocket Chat"| Stream
    UI -->|"POST /execute (Browser Fetch)"| Piston
```

---

## Frontend Architecture

The frontend (`frontend/src/`) is organized around route-level pages, reusable UI components, TanStack Query hooks, API clients, and local static problem data:

- **Entry & Providers (`main.jsx`)**: Wraps `<App />` in React `StrictMode`, `BrowserRouter` (`react-router`), `QueryClientProvider` (`@tanstack/react-query`), and `ClerkProvider`.
- **Routing & Auth Guard (`App.jsx`)**:
  - Public route `/` renders `HomePage` when signed out, or redirects to `/dashboard` when signed in.
  - Protected routes (`/dashboard`, `/problems`, `/problem/:id`, `/session/:id`) render their respective pages when signed in, or redirect to `/`.
  - Waits for `useUser().isLoaded` before rendering routes to prevent auth state flicker.
- **Data Fetching Layer (`api/sessions.js`, `hooks/useSessions.js`, `lib/axios.js`)**:
  - `axiosInstance` sends requests to `import.meta.env.VITE_API_URL` with `withCredentials: true` so Clerk browser session cookies are attached automatically.
  - `useSessions.js` exposes React Query hooks: `useCreateSession`, `useActiveSessions`, `useMyRecentSessions`, `useSessionById` (configured with `refetchInterval: 5000`), `useJoinSession`, and `useEndSession`.
- **Real-Time Media Hook (`hooks/useStreamClient.js`, `lib/stream.js`)**:
  - Fetches a Stream user token from `GET /api/chat/token`.
  - Initializes a singleton `StreamVideoClient`, joins the Stream Video call (`client.call("default", session.callId)`), connects `StreamChat`, and watches the `messaging` channel matching `session.callId`.
- **Static Problem Catalog (`data/problems.js`)**:
  - Stores 34 coding problems (`PROBLEMS`) and language metadata (`LANGUAGE_CONFIG` for JavaScript, Python, Java) directly in the frontend bundle.

---

## Backend Architecture

The backend (`backend/src/`) is a modular ESM Express 5 application:

- **Application Bootstrap (`server.js`)**:
  - Configures JSON body parsing (`express.json()`) and CORS (`origin: ENV.CLIENT_URL, credentials: true`).
  - Exposes unauthenticated health and documentation endpoints (`/health`, `/api/health`, `/api-docs`, `/api-docs.json`).
  - Registers `clerkMiddleware()` globally for all subsequent routes so `req.auth()` is populated.
  - Mounts `/api/inngest` (Inngest webhook/function handler), `/api/chat`, and `/api/sessions`.
  - Connects to MongoDB via `connectDB()` before binding the HTTP listener on `ENV.PORT`.
- **Authentication & Lazy User Sync Middleware (`middleware/protectRoute.js`)**:
  - Combines Clerk's `requireAuth()` with a database lookup middleware.
  - If the authenticated `clerkId` does not yet exist in MongoDB (for example, in local development without Inngest webhooks), fetches user details via `clerkClient.users.getUser(clerkId)`, upserts the `User` document, and upserts the user in Stream Chat before attaching `req.user`.
- **Route & Controller Layer**:
  - `routes/chatRoutes.js` -> `controllers/chatController.js`: Generates Stream user tokens via `chatClient.createToken(req.user.clerkId)`.
  - `routes/sessionRoute.js` -> `controllers/sessionController.js`: Handles session creation, active/recent listing, retrieval by ID, participant joining (2-person lock), and host-only termination.
- **Integration Libraries (`lib/`)**:
  - `lib/db.js`: Mongoose connection manager (`DB_URL` validation + `mongoose.connect`).
  - `lib/stream.js`: Initializes `StreamChat` and `StreamClient` (`@stream-io/node-sdk`) and exports `upsertStreamUser` / `deleteStreamUser`.
  - `lib/inngest.js`: Defines Inngest client (`id: "talent-iq"`) and two background functions (`sync-user` and `delete-user-from-db`).
  - `lib/swagger.js`: Hand-authored OpenAPI 3.0.3 specification object served by `swagger-ui-express`.

---

## Database Architecture

MongoDB is accessed exclusively through Mongoose ODM with two collections:

1. **`users` (`User` model)**: Stores Clerk-linked user profiles (`clerkId`, `name`, `email`, `profileImage`) with timestamps. Both `email` and `clerkId` have unique constraints.
2. **`sessions` (`Session` model)**: Stores 1-on-1 interview rooms (`problem`, `difficulty`, `host`, `participant`, `status`, `callId`) with timestamps. `host` and `participant` reference `User` ObjectIds.

For full schema definitions and an Entity Relationship Diagram, see [DATABASE.md](./DATABASE.md).

---

## Module Interactions & Request-Response Lifecycle

Every authenticated REST API call follows a consistent pipeline:

1. Browser sends HTTP request via `axiosInstance` (`withCredentials: true`) to Express.
2. `cors` validates `Origin` against `ENV.CLIENT_URL`.
3. `clerkMiddleware()` inspects Clerk session credentials and attaches `req.auth()`.
4. Route-level `protectRoute` runs `requireAuth()`, resolves `req.auth().userId`, looks up `User` in MongoDB (or syncs from Clerk API on miss), and sets `req.user`.
5. Controller validates parameters/authorization, interacts with MongoDB and/or Stream APIs, and returns a JSON response.

---

## Data Flow Diagrams

### Session Creation & Real-Time Connection Flow

```mermaid
sequenceDiagram
    actor Host
    participant FE as Frontend (React)
    participant API as Express API
    participant DB as MongoDB
    participant Stream as Stream Video & Chat

    Host->>FE: Select problem & click "Create"
    FE->>API: POST /api/sessions { problem, difficulty }
    API->>DB: Session.create({ problem, difficulty, host, callId })
    DB-->>API: Saved Session (_id, callId)
    API->>Stream: streamClient.video.call("default", callId).getOrCreate()
    API->>Stream: chatClient.channel("messaging", callId).create()
    API-->>FE: 201 { session }
    FE->>FE: Navigate to /session/:id

    FE->>API: GET /api/sessions/:id
    API-->>FE: 200 { session }
    FE->>API: GET /api/chat/token
    API-->>FE: 200 { token, userId, userName, userImage }
    FE->>Stream: videoCall.join({ create: true })
    FE->>Stream: chatClient.connectUser() & channel.watch()
```

### Code Execution Data Flow

```mermaid
flowchart LR
    User["User in ProblemPage or SessionPage"] -->|"Edits code"| Monaco["Monaco Editor (Local State)"]
    User -->|"Clicks Run Code"| Runner["executeCode(language, code)<br/>(frontend/src/lib/piston.js)"]
    Runner -->|"POST /api/v2/piston/execute"| Piston["External Piston API<br/>(emkc.org)"]
    Piston -->|"stdout / stderr"| Runner
    Runner --> Output["OutputPanel"]
    Runner -->|"In ProblemPage only"| Verify["normalizeOutput() &<br/>checkIfTestsPassed()"]
    Verify -->|"Match"| Confetti["canvas-confetti + toast.success"]
    Verify -->|"Mismatch"| ToastErr["toast.error"]
```

---

## External Integrations

| Service | Direction | Purpose | Implementation Location |
| :--- | :--- | :--- | :--- |
| **Clerk** | Frontend & Backend | User authentication, session cookies/JWTs, profile lookup fallback, webhook triggers | `frontend/src/main.jsx`, `backend/src/server.js`, `backend/src/middleware/protectRoute.js` |
| **MongoDB** | Backend | Persistent storage for users and interview sessions | `backend/src/lib/db.js`, `backend/src/models/*.js` |
| **Stream Video** | Backend & Frontend | Video call room lifecycle (`getOrCreate`, `delete`), WebRTC media, screen share, recording UI | `backend/src/lib/stream.js`, `backend/src/controllers/sessionController.js`, `frontend/src/hooks/useStreamClient.js`, `frontend/src/components/VideoCallUI.jsx` |
| **Stream Chat** | Backend & Frontend | User sync, token generation, messaging channel CRUD, live chat & thread UI | `backend/src/lib/stream.js`, `backend/src/controllers/chatController.js`, `frontend/src/hooks/useStreamClient.js`, `frontend/src/components/VideoCallUI.jsx` |
| **Inngest** | Backend | Async processing of `clerk/user.created` and `clerk/user.deleted` events | `backend/src/lib/inngest.js`, `backend/src/server.js` |
| **Piston API** | Frontend -> External | Remote sandboxed execution of JavaScript, Python, and Java code | `frontend/src/lib/piston.js` |

---

## Important Architectural Decisions

1. **Dual User Sync Strategy (Inngest + Lazy Middleware Fallback)**:
   - Inngest handles asynchronous `clerk/user.created` and `clerk/user.deleted` lifecycle events.
   - Because webhooks may not reach local development environments, `protectRoute.js` also checks MongoDB on every authenticated request and lazily creates both the MongoDB `User` record and the Stream Chat user from `clerkClient.users.getUser(clerkId)` if missing.
2. **Polling for Session Lifecycle Synchronization**:
   - Rather than running a custom WebSocket server for session state, `useSessionById` polls `GET /api/sessions/:id` every 5 seconds (`refetchInterval: 5000`). When the host ends a session (`status: "completed"`), the participant's browser detects the change on the next poll and redirects to `/dashboard`.
3. **Browser-Direct Piston Execution**:
   - `frontend/src/lib/piston.js` sends code execution requests directly from the client to `https://emkc.org/api/v2/piston/execute`, keeping the Express backend free of untrusted code execution or proxy overhead.
4. **Static Client-Side Problem Catalog**:
   - All 34 coding problems and starter templates live in `frontend/src/data/problems.js`. MongoDB `Session` documents store only the problem title string and difficulty enum, and `SessionPage.jsx` resolves full problem descriptions by matching `problem.title === session.problem`.
5. **Single `callId` Shared Across Stream Video and Chat**:
   - Each session generates one `callId` (`session_<timestamp>_<random>`) used as both the Stream Video call ID (`"default"` type) and the Stream Chat channel ID (`"messaging"` type), simplifying room cleanup when `endSession` deletes both resources.
