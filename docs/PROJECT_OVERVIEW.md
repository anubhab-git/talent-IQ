# Project Overview

**Talent IQ** is a full-stack collaborative technical coding interview and solo algorithm practice platform built with React, Express, MongoDB, Clerk, Stream (Video & Chat), Inngest, Monaco Editor, and the Piston code execution API.

---

## Table of Contents

- [Introduction](#introduction)
- [Problem Statement](#problem-statement)
- [Project Objectives](#project-objectives)
- [Target Users](#target-users)
- [Core Functionalities & Major Features](#core-functionalities--major-features)
- [Overall Application Workflow](#overall-application-workflow)
- [Project Scope & Limitations](#project-scope--limitations)
- [Related Documentation](#related-documentation)

---

## Introduction

Talent IQ provides an integrated web environment where technical interviewers and candidates—or peer learners—can conduct 1-on-1 live coding sessions alongside video calls and text chat, as well as practice curated algorithmic coding problems individually with automated output verification.

The repository is structured as a decoupled two-tier application:

- **`frontend/`**: A React 19 Single-Page Application (SPA) powered by Vite, Tailwind CSS v4, DaisyUI v5, Clerk React, TanStack Query, Monaco Editor, and Stream Video/Chat React SDKs.
- **`backend/`**: A Node.js + Express 5 REST API connected to MongoDB via Mongoose, authenticated with Clerk, integrated with Stream Server SDKs for video/chat room provisioning, and backed by Inngest for asynchronous user lifecycle event handling.

---

## Problem Statement

Conducting remote technical interviews or collaborative coding practice often requires juggling separate tools: a video conferencing app, a messaging channel, a code editor, a problem prompt reference, and a runtime to execute code snippets. Switching across disconnected tools creates friction for both hosts and candidates.

Talent IQ consolidates these workflows into a single browser-based workspace with:

1. Authenticated room creation and 1-on-1 participant slot enforcement (maximum 2 users per room).
2. Side-by-side problem descriptions, Monaco code editing, and Piston-based multi-language execution.
3. Embedded 1-on-1 HD video calling, screen sharing, call recording controls, and persistent session text chat.
4. A solo practice mode featuring 34 curated algorithmic problems with automated output checking.

---

## Project Objectives

Based on the implemented codebase, the project delivers the following core objectives:

- **Unified Interview Workspace**: Combine problem specifications, code editor, execution output, video call, and chat within a resizable multi-pane layout (`SessionPage`).
- **Low-Friction 1-on-1 Session Management**: Allow any signed-in user to create an interview session for a selected problem, list live sessions, auto-join open rooms (up to 2 participants), and allow the host to end the session cleanly.
- **Automated User & Media Provisioning**: Synchronize Clerk user profiles to MongoDB and Stream Chat automatically via Inngest webhooks and lazy fallback synchronization in authentication middleware.
- **Independent Practice Mode**: Provide a browsable catalog of 34 Easy, Medium, and Hard coding problems with starter templates in JavaScript, Python, and Java, plus automated test output comparison.

---

## Target Users

| User Group | Primary Use Cases |
| :--- | :--- |
| **Technical Interviewers / Hosts** | Create 1-on-1 interview rooms, select a coding problem, communicate via video/chat/screen share, and terminate completed sessions. |
| **Interview Candidates / Participants** | Join active 1-on-1 sessions from the dashboard or session link, read problem constraints/examples, write and run code, and interact via video and chat. |
| **Solo Learners / Developers** | Browse the 34-problem practice catalog, write solutions in JavaScript, Python, or Java, run code via Piston, and receive pass/fail feedback. |

---

## Core Functionalities & Major Features

1. **Clerk Authentication & Protected Routing**: Modal sign-in/sign-up, session management, and route guards redirecting unauthenticated users to the landing page (`/`).
2. **Dashboard with Live & Recent Session Tracking**: Summary cards for active and completed sessions, a live sessions board showing open/full room status (`1/2` or `2/2`), and a personal history of past completed sessions.
3. **1-on-1 Interview Rooms (`SessionPage`)**:
   - Resizable split-pane layout (`react-resizable-panels`).
   - Embedded Stream Video call (`SpeakerLayout`, `CallControls` with mic, camera, screen share, recording, and leave actions).
   - Collapsible Stream Chat sidebar (`Session Chat`) with threaded messaging.
   - Monaco Editor (`vs-dark` theme) supporting JavaScript, Python, and Java, paired with Piston API execution.
   - 5-second polling (`useSessionById`) so participants are redirected to `/dashboard` when the host ends the session.
4. **Solo Practice Mode (`ProblemsPage` & `ProblemPage`)**:
   - Filter-ready view of 34 curated problems across Easy (16), Medium (9), and Hard (9) tiers with difficulty stats.
   - Automated output normalization and comparison against language-specific `expectedOutput`, triggering toast notifications and `canvas-confetti` bursts on success.
5. **Interactive API Documentation**: Built-in OpenAPI 3.0.3 specification served via Swagger UI at `/api-docs` and JSON at `/api-docs.json`.

---

## Overall Application Workflow

1. **Authentication**: A visitor lands on `/` (`HomePage`) and signs in via Clerk (`SignInButton`). Once authenticated, the app redirects to `/dashboard`.
2. **User Synchronization**: When a Clerk user is created (`clerk/user.created` Inngest event) or makes their first authenticated API request (`protectRoute` middleware), the backend upserts their profile in MongoDB (`User` collection) and registers them in Stream Chat.
3. **Solo Practice**: From `/problems`, a user selects any of the 34 problems (`/problem/:id`), writes code in Monaco Editor, clicks **Run Code** (sent directly from the browser to the Piston API), and receives pass/fail feedback against expected output.
4. **Live Interview Session**:
   - A host clicks **Create Session** on `/dashboard`, selects a problem, and triggers `POST /api/sessions`.
   - The backend creates a `Session` document in MongoDB, creates a Stream Video call (`default` call type), and creates a Stream Chat `messaging` channel.
   - A participant opens the session from the **Live Sessions** list (or direct `/session/:id` URL), triggering `POST /api/sessions/:id/join` to claim the single participant slot and join the Stream Chat channel.
   - Both users retrieve a Stream JWT via `GET /api/chat/token` and connect to the Stream Video call and Stream Chat channel.
   - When finished, the host clicks **End Session** (`POST /api/sessions/:id/end`), which hard-deletes the Stream Video call, deletes the Stream Chat channel, marks the MongoDB session as `completed`, and causes the participant's client (via 5s polling) to redirect back to `/dashboard`.

---

## Project Scope & Limitations

Verified directly from the source code:

- **No Real-Time Collaborative Code Sync**: Code typed in Monaco Editor during a live interview session is stored only in local component state (`SessionPage.jsx`). Keystrokes are **not** synchronized over WebSockets or Stream between host and participant; participants rely on screen sharing, video, and chat to review code together.
- **Client-Side Code Execution**: Code execution calls the public Piston API (`https://emkc.org/api/v2/piston/execute`) directly from the frontend (`frontend/src/lib/piston.js`) without a backend proxy or database persistence of code submissions.
- **No Automated Verification in Live Sessions**: Output checking (`checkIfTestsPassed`) and confetti feedback are implemented only in solo `ProblemPage.jsx`, not in live `SessionPage.jsx`.
- **No Automated Test Suite**: The repository currently contains no unit, integration, or end-to-end test files.

See [KNOWN_ISSUES.md](./KNOWN_ISSUES.md) and [FEATURES.md](./FEATURES.md) for complete details.

---

## Related Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, data flows, and component interactions
- [TECH_STACK.md](./TECH_STACK.md) — Complete inventory of frontend, backend, and external technologies
- [FEATURES.md](./FEATURES.md) — Detailed feature breakdown and implementation status
- [WORKFLOW.md](./WORKFLOW.md) — End-to-end user and system sequence flows
