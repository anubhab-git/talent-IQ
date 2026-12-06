# Technology Stack

This document lists every programming language, framework, library, external service, and development tool verified in `package.json`, configuration files, and source code across `frontend/` and `backend/`.

---

## Table of Contents

- [Summary Overview](#summary-overview)
- [Languages & Runtime](#languages--runtime)
- [Frontend Stack](#frontend-stack)
- [Backend Stack](#backend-stack)
- [Database & ODM](#database--odm)
- [Authentication & Real-Time Media](#authentication--real-time-media)
- [External APIs & Background Jobs](#external-apis--background-jobs)
- [Development & Build Tooling](#development--build-tooling)

---

## Summary Overview

| Layer | Technologies |
| :--- | :--- |
| **Language** | JavaScript (ES Modules across frontend JSX and backend Node.js) |
| **Frontend** | React 19, Vite 7, React Router 7, Tailwind CSS 4, DaisyUI 5, TanStack Query 5, Axios, Monaco Editor |
| **Backend** | Node.js, Express 5, Mongoose 8, Swagger UI Express 5, CORS, dotenv |
| **Database** | MongoDB |
| **Authentication** | Clerk (`@clerk/clerk-react`, `@clerk/express`) |
| **Video & Chat** | Stream (`@stream-io/video-react-sdk`, `@stream-io/node-sdk`, `stream-chat`, `stream-chat-react`) |
| **Background Jobs** | Inngest (`inngest`) |
| **Code Execution** | Piston API (`https://emkc.org/api/v2/piston`) |
| **Tooling** | ESLint 9, Nodemon 3, Vite |

---

## Languages & Runtime

- **JavaScript (ES2020+ / ESM)**: Both `frontend/package.json` and `backend/package.json` specify `"type": "module"`. All backend source files use ES `import`/`export` syntax, and all frontend components use `.jsx` files without TypeScript.
- **Supported Code Editor / Execution Languages**: JavaScript (`18.15.0`), Python (`3.10.0`), and Java (`15.0.2`), configured in `frontend/src/data/problems.js` and `frontend/src/lib/piston.js`.

---

## Frontend Stack

Defined in [frontend/package.json](../frontend/package.json):

| Package | Version | Purpose in Codebase |
| :--- | :--- | :--- |
| `react` / `react-dom` | `^19.1.1` | Core UI rendering library (`createRoot`, hooks) |
| `react-router` | `^7.9.4` | Client-side routing (`BrowserRouter`, `Routes`, `Route`, `Navigate`, `Link`, `useParams`, `useNavigate`, `useLocation`) |
| `@tanstack/react-query` | `^5.90.5` | Server state caching, mutations, and 5-second session status polling (`useSessionById`) |
| `axios` | `^1.12.2` | HTTP client configured with `withCredentials: true` and `VITE_API_URL` base URL |
| `@clerk/clerk-react` | `^5.56.2` | Auth context (`ClerkProvider`), user state (`useUser`), sign-in modal (`SignInButton`), account menu (`UserButton`) |
| `@monaco-editor/react` | `^4.7.0` | VS Code-powered editor component (`vs-dark` theme, syntax highlighting, configurable language) |
| `react-resizable-panels` | `^3.0.6` | Resizable horizontal and vertical split-pane workspaces in `ProblemPage` and `SessionPage` |
| `@stream-io/video-react-sdk` | `^1.24.0` | Live video call client (`StreamVideoClient`, `StreamVideo`, `StreamCall`, `SpeakerLayout`, `CallControls`, `useCallStateHooks`) |
| `stream-chat` | `^9.23.0` | Stream Chat JavaScript client connected per session |
| `stream-chat-react` | `^13.9.0` | Prebuilt chat UI components (`Chat`, `Channel`, `Window`, `MessageList`, `MessageInput`, `Thread`) |
| `tailwindcss` | `^4.1.14` | Utility-first CSS framework (integrated via `@tailwindcss/vite`) |
| `daisyui` | `^5.3.10` | Component library plugin (`@plugin "daisyui" { themes: all; }`, using `data-theme="forest"` in `index.html`) |
| `lucide-react` | `^0.555.0` | SVG icon library used across all pages and components |
| `canvas-confetti` | `^1.9.3` | Dual-origin confetti animation when all test cases pass in `ProblemPage` |
| `react-hot-toast` | `^2.6.0` | Toast feedback notifications for API mutations, call errors, and test results |
| `date-fns` | `^4.1.0` | Relative timestamp formatting (`formatDistanceToNow`) in `RecentSessions` |

---

## Backend Stack

Defined in [backend/package.json](../backend/package.json):

| Package | Version | Purpose in Codebase |
| :--- | :--- | :--- |
| `express` | `^5.1.0` | HTTP web framework, JSON middleware, health checks, and REST route mounting |
| `mongoose` | `^8.19.1` | MongoDB connection management, schemas (`User`, `Session`), queries, and population |
| `@clerk/express` | `^1.7.41` | Request authentication middleware (`clerkMiddleware`, `requireAuth`) and Clerk Backend API client (`clerkClient`) |
| `@stream-io/node-sdk` | `^0.7.12` | Server-side Stream Video call creation (`getOrCreate`) and hard deletion (`delete({ hard: true })`) |
| `stream-chat` | `^9.24.0` | Server-side Stream Chat user sync (`upsertUser`, `deleteUser`), JWT token creation (`createToken`), and channel management |
| `inngest` | `^3.54.2` | Event-driven background function definitions and Express handler (`/api/inngest`) |
| `swagger-ui-express` | `^5.0.1` | Serves interactive Swagger UI (`/api-docs`) from the OpenAPI 3.0.3 spec in `swagger.js` |
| `cors` | `^2.8.5` | Cross-origin resource sharing configured for `ENV.CLIENT_URL` with `credentials: true` |
| `dotenv` | `^17.2.3` | Loads `.env` environment variables in `backend/src/lib/env.js` |

---

## Database & ODM

- **MongoDB**: Document database storing `users` and `sessions` collections, connected via `ENV.DB_URL`.
- **Mongoose (`^8.19.1`)**: Provides schema validation, `ObjectId` references (`host` and `participant` pointing to `User`), and automatic `createdAt` / `updatedAt` timestamps.

---

## Authentication & Real-Time Media

- **Clerk**: Handles user registration, sign-in modals, session cookies/tokens, and user lifecycle events (`clerk/user.created`, `clerk/user.deleted`).
- **Stream Video & Stream Chat**:
  - **Video**: `default` call type rooms identified by `session.callId`, offering audio/video, participant counts, speaker layout, screen sharing, and recording controls through `@stream-io/video-react-sdk`.
  - **Chat**: `messaging` channels identified by `session.callId`, scoped to `[host, participant]` members, rendered via `stream-chat-react` dark theme.

---

## External APIs & Background Jobs

- **Piston API (`https://emkc.org/api/v2/piston/execute`)**: Public remote code execution engine invoked directly via `fetch` in `frontend/src/lib/piston.js` to run JavaScript (`18.15.0`), Python (`3.10.0`), and Java (`15.0.2`) code.
- **Inngest (`id: "talent-iq"`)**: Serves background functions at `/api/inngest` to keep MongoDB and Stream Chat synchronized when Clerk accounts are created or deleted.

---

## Development & Build Tooling

| Tool | Location | Purpose |
| :--- | :--- | :--- |
| **Vite (`^7.1.7`)** | `frontend/package.json` | Dev server, HMR, and production bundling (`vite build`, `vite preview`) |
| **@vitejs/plugin-react (`^5.2.0`)** | `frontend/package.json` | React Fast Refresh and JSX transformation |
| **@tailwindcss/vite (`^4.1.14`)** | `frontend/package.json` | First-party Tailwind CSS v4 Vite integration |
| **ESLint (`^9.36.0`)** | `frontend/eslint.config.js` | Flat config linting JS/JSX with `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh` |
| **Nodemon (`^3.1.10`)** | `backend/package.json` | Auto-restarts the backend Express server during `npm run dev` |
| **Git** | Repository root | Source control (no CI/CD workflows or test runners configured in repository) |
