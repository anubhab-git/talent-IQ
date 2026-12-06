<div align="center">

# Talent IQ

**Full-Stack Collaborative Coding Interview & Practice Platform**

Connect face-to-face in 1-on-1 video interview rooms, chat in real time, and solve curated algorithmic challenges in an integrated Monaco code workspace.

[Features](#-features) • [Tech Stack](#-tech-stack) • [Quick Start](#-quick-start) • [API & Health](#-api--health-endpoints) • [Documentation](#-documentation)

</div>

---

![Demo App](/frontend/public/readme-screenshot.png)

---

## Overview

**Talent IQ** brings together technical interviewing and solo algorithm practice in a single web workspace. Interviewers can spin up 1-on-1 sessions locked to two participants with embedded HD video calls and live text chat, while candidates and learners can write and execute JavaScript, Python, and Java code directly in the browser.

For a deeper architectural breakdown, see [System Architecture](./docs/ARCHITECTURE.md) and [Project Overview](./docs/PROJECT_OVERVIEW.md).

---

## ✨ Features

### 1-on-1 Interview Rooms
- **Live Video & Audio (`Stream Video`)**: Built-in HD video calls with speaker layout, mic/camera toggles, screen sharing, recording controls, and participant count tracking.
- **Session Text Chat (`Stream Chat`)**: Collapsible in-room messaging drawer with threaded replies.
- **2-Participant Room Locking**: Enforces a strict 1-host + 1-participant capacity per active session (`409 Conflict` when full).
- **Host Controls & Lifecycle Sync**: Host-only session termination (`POST /api/sessions/:id/end`) cleans up Stream rooms/channels and automatically redirects participants via 5-second session polling.
- **Live Dashboard**: View active open/full sessions, session counters, and personal completed session history.

### Coding Workspace & Solo Practice
- **VS Code-Powered Editor (`Monaco Editor`)**: Syntax highlighting, `vs-dark` theme, and language switching across **JavaScript**, **Python**, and **Java**.
- **Sandboxed Code Execution (`Piston API`)**: Remote code execution via `https://emkc.org/api/v2/piston/execute` with formatted `stdout` / `stderr` output.
- **34 Curated Practice Problems**: Browse 16 Easy, 9 Medium, and 9 Hard problems with descriptions, examples, and constraints in solo mode (`/problems`).
- **Automated Practice Feedback**: Normalized output comparison against expected results triggers `canvas-confetti` celebrations on pass and toast alerts on failure.

### Platform & Backend Infrastructure
- **Clerk Authentication**: Modal sign-in/sign-up, route guards on SPA pages, and `requireAuth()` protection on REST API endpoints.
- **Dual User Synchronization**: Event-driven Clerk user sync/deletion via **Inngest** (`/api/inngest`) plus lazy fallback synchronization in `protectRoute` middleware.
- **Interactive OpenAPI Docs**: Built-in Swagger UI at `/api-docs` and raw OpenAPI 3.0.3 JSON at `/api-docs.json`.

> **Note:** In live 1-on-1 interview sessions, the Monaco editor holds local state (collaboration occurs via video, screen sharing, and chat) and automated output checking runs in solo practice mode (`/problem/:id`). See [Known Issues & Limitations](./docs/KNOWN_ISSUES.md) for details.

---

## 🛠 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 7, React Router 7, Tailwind CSS v4, DaisyUI v5 (`forest` theme), TanStack Query 5, Axios, Monaco Editor, `react-resizable-panels`, `lucide-react`, `canvas-confetti`, `react-hot-toast`, `date-fns` |
| **Backend** | Node.js (ESM), Express 5, Mongoose 8, Swagger UI Express 5, CORS, dotenv |
| **Database** | MongoDB (`users` and `sessions` collections) |
| **Authentication** | Clerk (`@clerk/clerk-react`, `@clerk/express`) |
| **Real-Time Video & Chat** | Stream (`@stream-io/video-react-sdk`, `@stream-io/node-sdk`, `stream-chat`, `stream-chat-react`) |
| **Background Jobs** | Inngest (`clerk/user.created` and `clerk/user.deleted` handlers) |
| **Code Execution** | Piston API (`JavaScript 18.15.0`, `Python 3.10.0`, `Java 15.0.2`) |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js & npm**
- **MongoDB** database (local or MongoDB Atlas)
- **Clerk** application keys
- **Stream** application keys (Video & Chat enabled)
- **Inngest** keys *(optional for local development; `protectRoute` includes a lazy Clerk user sync fallback)*

### 1. Clone the Repository

```bash
git clone https://github.com/anubhab-git/talent-IQ.git
cd talent-IQ
```

### 2. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Configure Environment Variables

Copy the templates (`cp backend/.env.example backend/.env` and `cp frontend/.env.example frontend/.env`) and set your values:

#### Backend (`backend/.env`)

```bash
PORT=3000
NODE_ENV=development

DB_URL=your_mongodb_connection_url

INNGEST_EVENT_KEY=your_inngest_event_key
INNGEST_SIGNING_KEY=your_inngest_signing_key

STREAM_API_KEY=your_stream_api_key
STREAM_API_SECRET=your_stream_api_secret

CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key

CLIENT_URL=http://localhost:5173
```

#### Frontend (`frontend/.env`)

```bash
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key

VITE_API_URL=http://localhost:3000/api

VITE_STREAM_API_KEY=your_stream_api_key
```

### 4. Run the Application

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:3000)
cd backend
npm run dev
```

```bash
# Terminal 2 — Frontend SPA (http://localhost:5173)
cd frontend
npm run dev
```

### Useful Scripts

| Directory | Command | Description |
| :--- | :--- | :--- |
| `backend/` | `npm run dev` | Start Express API with `nodemon` |
| `backend/` | `npm start` | Start Express API with `node src/server.js` |
| `frontend/` | `npm run dev` | Start Vite development server |
| `frontend/` | `npm run build` | Build production SPA bundle into `frontend/dist/` |
| `frontend/` | `npm run lint` | Run ESLint across `frontend/` |
| `frontend/` | `npm run preview` | Preview production Vite build locally |

---

## 📡 API & Health Endpoints

Once the backend is running on `http://localhost:3000`:

- **Health Check**: `GET /health` or `GET /api/health`
- **Swagger UI**: `GET /api-docs` (`GET /api-docs.json` for OpenAPI 3.0.3 JSON)
- **Protected REST Routes**: `/api/chat/token`, `/api/sessions`, `/api/sessions/active`, `/api/sessions/my-recent`, `/api/sessions/:id`, `/api/sessions/:id/join`, `/api/sessions/:id/end`

See [API Reference](./docs/API_REFERENCE.md) for request/response payloads and status codes.

---

## 📁 Project Structure

```text
talent-IQ/
├── backend/                # Express 5 REST API, Mongoose models, Clerk/Stream/Inngest integrations
├── frontend/               # React 19 + Vite SPA, Monaco Editor, Stream UI, 34 practice problems
├── docs/                   # Comprehensive technical documentation
├── LICENSE                 # MIT License
├── package.json            # Root metadata and backend start wrapper
└── README.md
```

See [Project Structure](./docs/PROJECT_STRUCTURE.md) for the complete annotated file tree.

---

## 📚 Documentation

| Document | Description |
| :--- | :--- |
| [Project Overview](./docs/PROJECT_OVERVIEW.md) | Goals, target users, core capabilities, and scope |
| [System Architecture](./docs/ARCHITECTURE.md) | High-level design, Mermaid diagrams, and data flows |
| [Technology Stack](./docs/TECH_STACK.md) | Complete inventory of frontend, backend, and external tools |
| [Features](./docs/FEATURES.md) | Implemented features, module mapping, and status |
| [Project Structure](./docs/PROJECT_STRUCTURE.md) | Repository directory tree, entry points, and configs |
| [Database](./docs/DATABASE.md) | MongoDB schemas, relationships, and ERD |
| [API Reference](./docs/API_REFERENCE.md) | Endpoints, auth rules, payloads, and error codes |
| [Authentication](./docs/AUTHENTICATION.md) | Clerk authentication, sync workflows, and route guards |
| [Workflows](./docs/WORKFLOW.md) | End-to-end user and system sequence diagrams |
| [Installation](./docs/INSTALLATION.md) | Step-by-step setup and troubleshooting |
| [Configuration](./docs/CONFIGURATION.md) | Environment variables and configuration reference |
| [Testing](./docs/TESTING.md) | Linting, build verification, and current testing status |
| [Deployment](./docs/DEPLOYMENT.md) | Decoupled production build and hosting guide |
| [Security](./docs/SECURITY.md) | Security controls, identified gaps, and recommendations |
| [Contributing](./docs/CONTRIBUTING.md) | Conventions, branching workflow, and PR checks |
| [Changelog](./docs/CHANGELOG.md) | Verified Git commit/PR history and local additions |
| [Known Issues](./docs/KNOWN_ISSUES.md) | Verified limitations, bugs, and technical debt |

---

## 🤝 Contributing & License

Contributions are welcome—please review [Contributing Guidelines](./docs/CONTRIBUTING.md) before opening a pull request.

This project is licensed under the **MIT License** — see [LICENSE](./LICENSE) for details.
