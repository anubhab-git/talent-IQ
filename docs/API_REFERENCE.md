# API Reference

Talent IQ exposes a RESTful HTTP API built with Express 5, alongside interactive OpenAPI 3.0.3 documentation via Swagger UI and an Inngest webhook endpoint.

---

## Table of Contents

- [API Architecture & Base URL](#api-architecture--base-url)
- [Authentication](#authentication)
- [Endpoints Overview](#endpoints-overview)
- [Health & Documentation Endpoints](#health--documentation-endpoints)
- [Inngest Background Endpoint](#inngest-background-endpoint)
- [Chat / Stream Token Endpoints](#chat--stream-token-endpoints)
- [Session Endpoints](#session-endpoints)
- [Error Handling & Status Codes](#error-handling--status-codes)

---

## API Architecture & Base URL

- **Local Default Base URL**: `http://localhost:3000` (configured via `PORT` in `backend/.env`).
- **Frontend API Base URL**: `http://localhost:3000/api` (`VITE_API_URL` in `frontend/.env`).
- **CORS**: Enabled for `ENV.CLIENT_URL` with `credentials: true`.
- **Content Type**: `application/json` (`express.json()`).
- **Interactive Swagger UI**: Available at `GET /api-docs` and raw OpenAPI JSON at `GET /api-docs.json` (defined in [backend/src/lib/swagger.js](../backend/src/lib/swagger.js)).

---

## Authentication

All `/api/chat/*` and `/api/sessions/*` routes are protected by `protectRoute` ([backend/src/middleware/protectRoute.js](../backend/src/middleware/protectRoute.js)), which runs:

1. Clerk's `requireAuth()` middleware (accepts Clerk session cookies sent via `withCredentials: true` or a Clerk Bearer JWT).
2. MongoDB user lookup by `req.auth().userId` (`clerkId`), with automatic lazy creation from Clerk's Backend API if not yet in MongoDB.

Unauthenticated requests fail Clerk's `requireAuth()` or receive `401 Unauthorized` (`{ "message": "Unauthorized - invalid token" }`).

---

## Endpoints Overview

| Method | Path | Auth | Description | Source |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Server & MongoDB health status | `server.js` |
| `GET` | `/api/health` | Public | Alias for `/health` | `server.js` |
| `GET` | `/api-docs` | Public | Swagger UI interactive docs | `server.js` |
| `GET` | `/api-docs.json` | Public | Raw OpenAPI 3.0.3 JSON spec | `server.js` |
| `USE` | `/api/inngest` | Inngest Signing | Inngest function execution endpoint | `server.js` |
| `GET` | `/api/chat/token` | Clerk (`protectRoute`) | Generate Stream Chat/Video token | `chatRoutes.js` |
| `POST` | `/api/sessions` | Clerk (`protectRoute`) | Create a 1-on-1 interview session | `sessionRoute.js` |
| `GET` | `/api/sessions/active` | Clerk (`protectRoute`) | List up to 20 active sessions | `sessionRoute.js` |
| `GET` | `/api/sessions/my-recent` | Clerk (`protectRoute`) | List up to 20 completed user sessions | `sessionRoute.js` |
| `GET` | `/api/sessions/:id` | Clerk (`protectRoute`) | Get a session by MongoDB ID | `sessionRoute.js` |
| `POST` | `/api/sessions/:id/join` | Clerk (`protectRoute`) | Join an active session as participant | `sessionRoute.js` |
| `POST` | `/api/sessions/:id/end` | Clerk (`protectRoute`, Host) | End an active session | `sessionRoute.js` |

---

## Health & Documentation Endpoints

### `GET /health` and `GET /api/health`

Checks Express uptime and `mongoose.connection.readyState`.

- **Authentication**: None
- **Responses**:
  - **`200 OK`** (when `readyState === 1`):
    ```json
    {
      "msg": "api is up and running",
      "status": "ok",
      "database": "connected",
      "uptimeSeconds": 42.5,
      "timestamp": "2026-12-06T09:30:00.000Z"
    }
    ```
  - **`503 Service Unavailable`** (when `readyState !== 1`, e.g., `"disconnected"`, `"connecting"`, `"disconnecting"`):
    ```json
    {
      "msg": "api is running, database disconnected",
      "status": "degraded",
      "database": "disconnected",
      "uptimeSeconds": 4.12,
      "timestamp": "2026-12-06T09:30:00.000Z"
    }
    ```

### `GET /api-docs` & `GET /api-docs.json`

Serves the Swagger UI HTML interface and OpenAPI 3.0.3 JSON specification generated from `swaggerSpec` in `backend/src/lib/swagger.js`.

---

## Inngest Background Endpoint

### `USE /api/inngest`

Mounted via `serve({ client: inngest, functions })` in `backend/src/server.js`. Exposes the `talent-iq` Inngest app containing:
- `sync-user` (triggered by `clerk/user.created`)
- `delete-user-from-db` (triggered by `clerk/user.deleted`)

---

## Chat / Stream Token Endpoints

### `GET /api/chat/token`

Generates a Stream user token for the authenticated user (`chatClient.createToken(req.user.clerkId)`).

- **Authentication**: Required (`protectRoute`)
- **Responses**:
  - **`200 OK`**:
    ```json
    {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "userId": "user_2abc123",
      "userName": "Jane Doe",
      "userImage": "https://img.clerk.com/..."
    }
    ```
  - **`500 Internal Server Error`**: `{ "message": "Internal Server Error" }`

---

## Session Endpoints

### `POST /api/sessions`

Creates a new `active` session in MongoDB, provisions a Stream Video call (`default` type), and creates a Stream Chat `messaging` channel with the host as the initial member.

- **Authentication**: Required (`protectRoute`)
- **Request Body**:
  ```json
  {
    "problem": "Two Sum",
    "difficulty": "easy"
  }
  ```
  - `problem` (`string`, required)
  - `difficulty` (`"easy" | "medium" | "hard"`, required)
- **Responses**:
  - **`201 Created`**:
    ```json
    {
      "session": {
        "_id": "67530def1234567890abcdef",
        "problem": "Two Sum",
        "difficulty": "easy",
        "host": "67530abc1234567890abcdef",
        "participant": null,
        "status": "active",
        "callId": "session_1733480000000_x9k2a",
        "createdAt": "2026-12-06T09:30:00.000Z",
        "updatedAt": "2026-12-06T09:30:00.000Z"
      }
    }
    ```
  - **`400 Bad Request`**: `{ "message": "Problem and difficulty are required" }`
  - **`500 Internal Server Error`**: `{ "message": "Internal Server Error" }`

### `GET /api/sessions/active`

Returns up to 20 sessions with `status: "active"`, sorted newest first (`createdAt: -1`), with `host` and `participant` populated (`name`, `profileImage`, `email`, `clerkId`).

- **Authentication**: Required (`protectRoute`)
- **Responses**:
  - **`200 OK`**:
    ```json
    {
      "sessions": [
        {
          "_id": "67530def1234567890abcdef",
          "problem": "Two Sum",
          "difficulty": "easy",
          "host": {
            "_id": "67530abc1234567890abcdef",
            "name": "Jane Doe",
            "email": "jane@example.com",
            "profileImage": "https://img.clerk.com/...",
            "clerkId": "user_2abc123"
          },
          "participant": null,
          "status": "active",
          "callId": "session_1733480000000_x9k2a",
          "createdAt": "2026-12-06T09:30:00.000Z",
          "updatedAt": "2026-12-06T09:30:00.000Z"
        }
      ]
    }
    ```
  - **`500 Internal Server Error`**: `{ "message": "Internal Server Error" }`

### `GET /api/sessions/my-recent`

Returns up to 20 `completed` sessions where the authenticated user was either `host` or `participant`, sorted newest first. Note that `host` and `participant` are returned as `ObjectId` strings (not populated).

- **Authentication**: Required (`protectRoute`)
- **Responses**:
  - **`200 OK`**:
    ```json
    {
      "sessions": [
        {
          "_id": "67530def1234567890abcdef",
          "problem": "Two Sum",
          "difficulty": "easy",
          "host": "67530abc1234567890abcdef",
          "participant": "67530abc1234567890abc999",
          "status": "completed",
          "callId": "session_1733480000000_x9k2a",
          "createdAt": "2026-12-06T09:00:00.000Z",
          "updatedAt": "2026-12-06T09:25:00.000Z"
        }
      ]
    }
    ```
  - **`500 Internal Server Error`**: `{ "message": "Internal Server Error" }`

### `GET /api/sessions/:id`

Retrieves a single session by MongoDB `_id`, populating `host` and `participant` (`name`, `email`, `profileImage`, `clerkId`).

- **Authentication**: Required (`protectRoute`)
- **Path Parameters**: `id` (MongoDB `Session._id`)
- **Responses**:
  - **`200 OK`**: `{ "session": { ... } }`
  - **`404 Not Found`**: `{ "message": "Session not found" }`
  - **`500 Internal Server Error`**: `{ "message": "Internal Server Error" }` (also returned if `:id` is not a valid MongoDB ObjectId)

### `POST /api/sessions/:id/join`

Assigns the authenticated user as the `participant` of an active session and adds their `clerkId` to the Stream Chat channel.

- **Authentication**: Required (`protectRoute`)
- **Path Parameters**: `id` (MongoDB `Session._id`)
- **Responses**:
  - **`200 OK`**: `{ "session": { ... } }` (with `participant` set to `req.user._id`)
  - **`400 Bad Request`**: `{ "message": "Cannot join a completed session" }` or `{ "message": "Host cannot join their own session as participant" }`
  - **`404 Not Found`**: `{ "message": "Session not found" }`
  - **`409 Conflict`**: `{ "message": "Session is full" }`
  - **`500 Internal Server Error`**: `{ "message": "Internal Server Error" }`

### `POST /api/sessions/:id/end`

Terminates an active session (host only), attempts to delete the Stream Video call (`hard: true`) and Stream Chat channel (logging warnings on Stream cleanup failure rather than failing the request), and sets `status` to `"completed"`.

- **Authentication**: Required (`protectRoute`, must match `session.host`)
- **Path Parameters**: `id` (MongoDB `Session._id`)
- **Responses**:
  - **`200 OK`**:
    ```json
    {
      "session": { ... },
      "message": "Session ended successfully"
    }
    ```
  - **`400 Bad Request`**: `{ "message": "Session is already completed" }`
  - **`403 Forbidden`**: `{ "message": "Only the host can end the session" }`
  - **`404 Not Found`**: `{ "message": "Session not found" }`
  - **`500 Internal Server Error`**: `{ "message": "Internal Server Error" }`

---

## Error Handling & Status Codes

| Status Code | Meaning in Talent IQ |
| :--- | :--- |
| `200` | Request succeeded |
| `201` | New interview session created |
| `400` | Validation error (missing fields, completed session join/end, host self-join) |
| `401` | Missing or invalid Clerk authentication |
| `403` | Non-host attempting to end a session |
| `404` | Session document not found |
| `409` | Session already has 2 participants (`Session is full`) |
| `500` | Unhandled server/database/Stream error (including invalid MongoDB ObjectId cast) |
| `503` | Health check when MongoDB `readyState !== 1` |
