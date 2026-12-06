# Database Documentation

Talent IQ uses **MongoDB** as its primary database, accessed through **Mongoose** (`^8.19.1`). This document covers the connection setup, collections, schemas, relationships, and persistence workflows implemented in `backend/src/`.

---

## Table of Contents

- [Database Technology & Connection](#database-technology--connection)
- [Collections & Schemas](#collections--schemas)
  - [`User` (`users` collection)](#user-users-collection)
  - [`Session` (`sessions` collection)](#session-sessions-collection)
- [Entity Relationship Diagram](#entity-relationship-diagram)
- [Data Storage & Query Workflows](#data-storage--query-workflows)
- [Initialization & Migration Procedures](#initialization--migration-procedures)

---

## Database Technology & Connection

- **Database Engine**: MongoDB (configured via `DB_URL` connection string).
- **ODM**: Mongoose (`backend/src/lib/db.js`).
- **Startup Behavior**:
  - `connectDB()` validates that `ENV.DB_URL` is defined; if missing or if `mongoose.connect(ENV.DB_URL)` throws an error, the backend logs the error and calls `process.exit(1)`.
  - `server.js` invokes `await connectDB()` before binding the Express server to `ENV.PORT`.
  - Inngest functions (`syncUser` and `deleteUserFromDB` in `backend/src/lib/inngest.js`) also call `await connectDB()` when invoked.

---

## Collections & Schemas

### `User` (`users` collection)

Defined in [backend/src/models/User.js](../backend/src/models/User.js).

| Field | Type | Constraints / Options | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated primary key | MongoDB document identifier |
| `name` | `String` | `required: true` | User display name (from Clerk first/last name, username, or email prefix) |
| `email` | `String` | `required: true`, `unique: true` | Primary email address (falls back to `${clerkId}@clerk.local` if absent) |
| `profileImage` | `String` | `default: ""` | Avatar URL synced from Clerk `imageUrl` / `image_url` |
| `clerkId` | `String` | `required: true`, `unique: true` | External Clerk user identifier (e.g., `user_2abc123`) |
| `createdAt` | `Date` | Auto-managed (`timestamps: true`) | Document creation timestamp |
| `updatedAt` | `Date` | Auto-managed (`timestamps: true`) | Document last-updated timestamp |

### `Session` (`sessions` collection)

Defined in [backend/src/models/Session.js](../backend/src/models/Session.js).

| Field | Type | Constraints / Options | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated primary key | Session identifier used in `/session/:id` URLs |
| `problem` | `String` | `required: true` | Problem title string (e.g., `"Two Sum"`) matched against `frontend/src/data/problems.js` |
| `difficulty` | `String` | `required: true`, `enum: ["easy", "medium", "hard"]` | Problem difficulty tier (normalized to lowercase by the frontend) |
| `host` | `ObjectId` | `ref: "User"`, `required: true` | Foreign key referencing the creator's `User._id` |
| `participant` | `ObjectId` | `ref: "User"`, `default: null` | Foreign key referencing the joined participant's `User._id` (`null` while open) |
| `status` | `String` | `enum: ["active", "completed"]`, `default: "active"` | Current lifecycle state of the interview session |
| `callId` | `String` | `default: ""` | Shared identifier for the Stream Video call (`default`) and Stream Chat channel (`messaging`) |
| `createdAt` | `Date` | Auto-managed (`timestamps: true`) | Session creation timestamp |
| `updatedAt` | `Date` | Auto-managed (`timestamps: true`) | Session update timestamp |

---

## Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ SESSION : "hosts (host)"
    USER ||--o{ SESSION : "joins (participant)"

    USER {
        ObjectId _id PK
        string clerkId UK
        string email UK
        string name
        string profileImage
        datetime createdAt
        datetime updatedAt
    }

    SESSION {
        ObjectId _id PK
        ObjectId host FK
        ObjectId participant FK "nullable"
        string problem
        string difficulty "easy | medium | hard"
        string status "active | completed"
        string callId
        datetime createdAt
        datetime updatedAt
    }
```

---

## Data Storage & Query Workflows

1. **User Creation / Sync**:
   - **Inngest (`clerk/user.created`) & Auth Middleware Fallback (`protectRoute.js`)**: Both call `upsertAppUser()` (`backend/src/lib/userSync.js`), which runs `User.findOneAndUpdate({ $or: [{ clerkId }, { email }] }, { $set: { clerkId, email, name, profileImage } }, { upsert: true, new: true })` (with a retry without `upsert` on concurrent `E11000` race) and upserts the Stream Chat user. Matching by `email` as well as `clerkId` prevents duplicate-key failures if an email already exists under an older `clerkId`.
2. **User Deletion**:
   - **Inngest (`clerk/user.deleted`)**: Executes `User.deleteOne({ clerkId: id })`. (Existing `Session` documents referencing that user's `_id` are not cascade-deleted.)
3. **Session Creation (`POST /api/sessions`)**:
   - Inserts a `Session` with `status: "active"`, `host: req.user._id`, `participant: null`, and generated `callId`.
4. **Listing Active Sessions (`GET /api/sessions/active`)**:
   - Queries `Session.find({ status: "active" })`, populates `host` and `participant` (`"name profileImage email clerkId"`), sorts by `createdAt: -1`, and caps at `.limit(20)`.
5. **Listing User's Recent Completed Sessions (`GET /api/sessions/my-recent`)**:
   - Queries `Session.find({ status: "completed", $or: [{ host: userId }, { participant: userId }] })`, sorts by `createdAt: -1`, and caps at `.limit(20)`. Note: `host` and `participant` fields are returned as `ObjectId` strings (not populated).
6. **Joining a Session (`POST /api/sessions/:id/join`)**:
   - Fetches `Session.findById(id)`, verifies `status === "active"`, checks `host !== userId` and `!session.participant`, sets `session.participant = userId`, and calls `session.save()`.
7. **Ending a Session (`POST /api/sessions/:id/end`)**:
   - Fetches `Session.findById(id)`, verifies `host === userId` and `status !== "completed"`, cleans up Stream resources, sets `session.status = "completed"`, and calls `session.save()`.

---

## Initialization & Migration Procedures

- **Schema Initialization**: Mongoose automatically initializes the `users` and `sessions` collections and creates the unique indexes on `User.email` and `User.clerkId` when models are loaded and documents are written.
- **Database Migrations / Seeds**: There are no migration scripts, seed scripts, or migration tools (e.g., `migrate-mongo`) in the repository. Problem definitions are stored statically in `frontend/src/data/problems.js` rather than in MongoDB.
