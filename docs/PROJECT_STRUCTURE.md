# Project Structure

This document maps the actual repository layout, directories, entry points, and module responsibilities (excluding generated directories such as `node_modules/`, `.git/`, and `frontend/dist/`).

---

## Repository Directory Tree

```text
talent-IQ/
├── .github/
│   └── workflows/
│       ├── ci.yml                  # GitHub Actions CI (frontend lint/build + backend syntax/spec)
│       └── mongodb-keepalive.yml   # Weekly MongoDB Atlas M0 keep-alive cron workflow
├── .gitignore
├── LICENSE                         # MIT License (Copyright 2026 Anubhab Ghosh)
├── README.md                       # Primary repository overview & quickstart
├── package.json                    # Root metadata & backend start wrapper
├── render.yaml                     # Render Blueprint for backend web service
├── docs/                           # Technical documentation (generated)
├── backend/
│   ├── .env.example                # Backend environment variable template
│   ├── package.json                # Backend dependencies & scripts (ESM)
│   ├── scripts/
│   │   └── ping-db.js              # Lightweight MongoDB admin ping & findOne script
│   └── src/
│       ├── server.js               # Express app bootstrap, middleware, routes, DB startup
│       ├── controllers/
│       │   ├── chatController.js   # Stream Chat/Video token generation
│       │   └── sessionController.js# Session CRUD, join lock, and termination logic
│       ├── lib/
│       │   ├── db.js               # MongoDB connection helper (Mongoose)
│       │   ├── env.js              # dotenv loader & ENV export
│       │   ├── inngest.js          # Inngest client & Clerk user sync/delete functions
│       │   ├── stream.js           # StreamChat & StreamClient setup and user helpers
│       │   ├── swagger.js          # OpenAPI 3.0.3 specification for Swagger UI
│       │   └── userSync.js         # Shared MongoDB + Stream user upsert helper
│       ├── middleware/
│       │   └── protectRoute.js     # Clerk requireAuth() + lazy MongoDB/Stream user sync
│       ├── models/
│       │   ├── Session.js          # Mongoose Session schema
│       │   └── User.js             # Mongoose User schema
│       └── routes/
│           ├── chatRoutes.js       # /api/chat routes
│           └── sessionRoute.js     # /api/sessions routes
└── frontend/
    ├── .env.example                # Frontend environment variable template
    ├── .gitignore                  # Frontend ignore rules (logs, dist, editor files)
    ├── README.md                   # Default Vite + React template README
    ├── eslint.config.js            # ESLint 9 flat config for JS/JSX
    ├── index.html                  # Root HTML document (data-theme="forest", title "Talent IQ")
    ├── package.json                # Frontend dependencies & Vite/ESLint scripts
    ├── vercel.json                 # Vercel SPA rewrite rules for client-side routing
    ├── vite.config.js              # Vite plugins (React + Tailwind CSS v4)
    ├── public/
    │   ├── hero.png                # Landing page hero illustration
    │   ├── java.png                # Java language icon for CodeEditorPanel
    │   ├── javascript.png          # JavaScript language icon for CodeEditorPanel
    │   ├── python.png              # Python language icon for CodeEditorPanel
    │   ├── readme-screenshot.png   # Screenshot embedded in root README.md
    │   └── vite.svg                # Favicon
    └── src/
        ├── main.jsx                # React root, Router, TanStack Query, ClerkProvider
        ├── App.jsx                 # Route definitions & auth redirects
        ├── index.css               # Tailwind CSS v4 + DaisyUI v5 plugin setup
        ├── api/
        │   └── sessions.js         # Axios wrappers for backend REST endpoints
        ├── components/
        │   ├── ActiveSessions.jsx      # Dashboard live sessions list
        │   ├── CodeEditorPanel.jsx     # Monaco editor + language selector + Run button
        │   ├── CreateSessionModal.jsx  # Modal to create a new 1-on-1 session
        │   ├── Navbar.jsx              # Sticky top bar with navigation & Clerk UserButton
        │   ├── OutputPanel.jsx         # Code execution stdout/stderr viewer
        │   ├── ProblemDescription.jsx  # Problem statement, examples, constraints, switcher
        │   ├── RecentSessions.jsx      # Dashboard completed sessions grid
        │   ├── StatsCards.jsx          # Active & total session metric cards
        │   ├── VideoCallUI.jsx         # Stream SpeakerLayout, CallControls & Stream Chat drawer
        │   └── WelcomeSection.jsx      # Dashboard header & Create Session CTA
        ├── data/
        │   └── problems.js         # 34 coding problems + LANGUAGE_CONFIG
        ├── hooks/
        │   ├── useSessions.js      # TanStack Query hooks & mutations for sessions
        │   └── useStreamClient.js  # Stream Video & Stream Chat connection lifecycle hook
        ├── lib/
        │   ├── axios.js            # Configured Axios instance (baseURL + credentials)
        │   ├── piston.js           # Piston API client for JS/Python/Java execution
        │   ├── stream.js           # Singleton StreamVideoClient initializer & cleanup
        │   └── utils.js            # Difficulty badge CSS helper
        └── pages/
            ├── DashboardPage.jsx   # Authenticated user dashboard
            ├── HomePage.jsx        # Public landing page
            ├── ProblemPage.jsx     # Solo coding practice workspace
            ├── ProblemsPage.jsx    # Practice problem catalog & stats
            └── SessionPage.jsx     # Live 1-on-1 interview room (editor + video + chat)
```

---

## Main Entry Points

| Entry Point | Role |
| :--- | :--- |
| [backend/src/server.js](../backend/src/server.js) | Backend entry point (`npm run dev` / `npm start` inside `backend/`). Initializes Express middleware, Swagger UI, Clerk auth, Inngest handler, REST routes, and MongoDB connection. |
| [frontend/index.html](../frontend/index.html) | Vite HTML entry point loading `/src/main.jsx` with DaisyUI `forest` theme. |
| [frontend/src/main.jsx](../frontend/src/main.jsx) | React DOM mount point wrapping `<App />` with `BrowserRouter`, `QueryClientProvider`, and `ClerkProvider`. |
| [frontend/src/App.jsx](../frontend/src/App.jsx) | Client-side router controlling public (`/`) vs. authenticated (`/dashboard`, `/problems`, `/problem/:id`, `/session/:id`) views. |

---

## Configuration Files

| File | Purpose |
| :--- | :--- |
| [package.json](../package.json) | Root metadata (`start` script delegates to `backend`). |
| [backend/package.json](../backend/package.json) | Backend ESM module config, dependencies, `dev` (`nodemon`), and `start` (`node`) scripts. |
| [backend/.env.example](../backend/.env.example) | Sample backend environment variables (`PORT`, `NODE_ENV`, `DB_URL`, `INNGEST_*`, `STREAM_*`, `CLERK_*`, `CLIENT_URL`). |
| [frontend/package.json](../frontend/package.json) | Frontend ESM module config, dependencies, `dev`, `build`, `lint`, and `preview` scripts. |
| [frontend/.env.example](../frontend/.env.example) | Sample frontend environment variables (`VITE_CLERK_PUBLISHABLE_KEY`, `VITE_API_URL`, `VITE_STREAM_API_KEY`). |
| [frontend/vite.config.js](../frontend/vite.config.js) | Enables `@vitejs/plugin-react` and `@tailwindcss/vite`. |
| [frontend/eslint.config.js](../frontend/eslint.config.js) | Configures ESLint 9 flat rules for `.js`/`.jsx` files and React Hooks/Refresh checks. |
| [frontend/src/index.css](../frontend/src/index.css) | Imports Tailwind CSS and registers DaisyUI (`themes: all`). |

---

## Purpose of Major Backend Modules

- **`backend/src/middleware/protectRoute.js`**: Enforces Clerk authentication on protected endpoints and ensures a corresponding `User` document and Stream Chat user exist before invoking controllers.
- **`backend/src/models/`**: Defines MongoDB schemas (`User` and `Session`).
- **`backend/src/controllers/`**: Implements REST business logic (`sessionController.js` coordinates MongoDB + Stream Video + Stream Chat; `chatController.js` issues Stream user tokens).
- **`backend/src/lib/`**: Encapsulates external SDK setup and infrastructure helpers (`db.js`, `env.js`, `inngest.js`, `stream.js`, `swagger.js`).

---

## Purpose of Major Frontend Modules

- **`frontend/src/pages/`**: Implements the 5 application screens (`HomePage`, `DashboardPage`, `ProblemsPage`, `ProblemPage`, `SessionPage`).
- **`frontend/src/components/`**: Modular UI panels for dashboard widgets, Monaco code editor, output viewer, problem statements, and Stream video/chat UI.
- **`frontend/src/hooks/`**: Encapsulates TanStack Query server communication (`useSessions.js`) and Stream SDK room connection/cleanup (`useStreamClient.js`).
- **`frontend/src/data/problems.js`**: Holds the 34 built-in algorithmic problems (descriptions, examples, constraints, starter code, expected outputs) and `LANGUAGE_CONFIG`.
- **`frontend/src/lib/`**: Provides HTTP transport (`axios.js`), remote code execution (`piston.js`), Stream Video singleton management (`stream.js`), and badge styling (`utils.js`).

---

## Other Repository Folders

- **`.qodo/`**: Contains empty `agents/` and `workflows/` directories (ignored by `.gitignore`).
- **`frontend/README.md`**: Unmodified boilerplate README generated by the Vite React template.
