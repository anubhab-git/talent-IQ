# Configuration Reference

This document details all environment variables and configuration files used by **Talent IQ**, verified against `backend/.env.example`, `frontend/.env.example`, `backend/src/lib/env.js`, and frontend source files.

> [!CAUTION]
> Never commit real `.env` files or secrets to version control. Always use safe dummy values in shared documentation and templates.

---

## Table of Contents

- [Backend Environment Variables (`backend/.env`)](#backend-environment-variables-backendenv)
- [Frontend Environment Variables (`frontend/.env`)](#frontend-environment-variables-frontendenv)
- [Configuration Files](#configuration-files)
- [Example Configuration Files](#example-configuration-files)

---

## Backend Environment Variables (`backend/.env`)

Loaded via `dotenv.config({ quiet: true })` in [backend/src/lib/env.js](../backend/src/lib/env.js) and consumed by Express, Mongoose, Clerk, Stream, and Inngest.

| Variable | Required | Default / Example | Used By | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `PORT` | Yes (for listening) | `3000` (Swagger fallback: `3000`) | `server.js`, `swagger.js` | HTTP port for the Express server |
| `NODE_ENV` | Optional | `development` | `env.js` | Runtime environment identifier |
| `DB_URL` | **Yes** | `mongodb+srv://user:pass@cluster.mongodb.net/talentiq` | `lib/db.js` | MongoDB connection string; backend exits (`1`) if missing |
| `CLIENT_URL` | **Yes** | `http://localhost:5173` | `server.js` | Allowed CORS origin (with `credentials: true`) |
| `STREAM_API_KEY` | **Yes** | `your_stream_api_key` | `lib/stream.js` | Stream API key; throws on startup if missing |
| `STREAM_API_SECRET` | **Yes** | `your_stream_api_secret` | `lib/stream.js` | Stream API secret for tokens, video calls, and chat channels; throws on startup if missing |
| `CLERK_PUBLISHABLE_KEY` | **Yes** | `pk_test_...` | `@clerk/express` (`process.env`) | Clerk publishable key read by Clerk Express SDK |
| `CLERK_SECRET_KEY` | **Yes** | `sk_test_...` | `@clerk/express` (`process.env`) | Clerk secret key for verifying sessions and calling `clerkClient.users.getUser()` |
| `INNGEST_EVENT_KEY` | Optional (for Inngest Cloud) | `your_inngest_event_key` | `env.js` / `inngest` | Inngest event key |
| `INNGEST_SIGNING_KEY` | Optional (for Inngest Cloud) | `your_inngest_signing_key` | `env.js` / `inngest` | Inngest webhook request verification key |

> **Note**: `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` are listed in `backend/.env.example` and read directly from `process.env` by `@clerk/express` rather than re-exported through `backend/src/lib/env.js`.

---

## Frontend Environment Variables (`frontend/.env`)

Exposed to the Vite bundle via `import.meta.env`.

| Variable | Required | Default / Example | Used By | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `VITE_CLERK_PUBLISHABLE_KEY` | **Yes** | `pk_test_...` | `frontend/src/main.jsx` | Initializes `<ClerkProvider>`; app throws if missing |
| `VITE_API_URL` | **Yes** | `http://localhost:3000/api` | `frontend/src/lib/axios.js` | Base URL for Axios REST calls to the backend |
| `VITE_STREAM_API_KEY` | **Yes** | `your_stream_api_key` | `lib/stream.js`, `hooks/useStreamClient.js` | Initializes `StreamVideoClient` and `StreamChat` on the client |

---

## Configuration Files

| File | Scope | Summary |
| :--- | :--- | :--- |
| [frontend/vite.config.js](../frontend/vite.config.js) | Frontend build | Registers `react()` (`@vitejs/plugin-react`) and `tailwindcss()` (`@tailwindcss/vite`) |
| [frontend/eslint.config.js](../frontend/eslint.config.js) | Frontend linting | Flat ESLint config for `**/*.{js,jsx}`, browser globals, React Hooks (`recommended-latest`), React Refresh (`vite`), and `no-unused-vars` ignoring `^[A-Z_]` |
| [frontend/index.html](../frontend/index.html) | Frontend theme & title | Sets `data-theme="forest"` and page title `Talent IQ` |
| [frontend/src/index.css](../frontend/src/index.css) | Styling | Enables Tailwind CSS v4 and DaisyUI (`themes: all`) |
| [backend/package.json](../backend/package.json) | Backend runtime | Sets `"type": "module"` and scripts `dev` / `start` |
| [frontend/package.json](../frontend/package.json) | Frontend runtime | Sets `"type": "module"` and scripts `dev` / `build` / `lint` / `preview` |

---

## Example Configuration Files

### `backend/.env` (Dummy Values)

```env
PORT=3000
NODE_ENV=development

DB_URL=mongodb+srv://username:password@cluster0.example.mongodb.net/talentiq

INNGEST_EVENT_KEY=test_inngest_event_key
INNGEST_SIGNING_KEY=signkey-test-0000000000000000

STREAM_API_KEY=demo_stream_key
STREAM_API_SECRET=demo_stream_secret

CLERK_PUBLISHABLE_KEY=pk_test_example_publishable_key
CLERK_SECRET_KEY=sk_test_example_secret_key

CLIENT_URL=http://localhost:5173
```

### `frontend/.env` (Dummy Values)

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_example_publishable_key
VITE_API_URL=http://localhost:3000/api
VITE_STREAM_API_KEY=demo_stream_key
```
