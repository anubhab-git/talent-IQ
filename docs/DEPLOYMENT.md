# Deployment Guide (Vercel + Render)

This repository is preconfigured to deploy the **Frontend SPA on Vercel** and the **Backend REST API on Render**.

---

## Table of Contents

- [Existing Deployment Configuration](#existing-deployment-configuration)
- [Deployment Architecture](#deployment-architecture)
- [Step 1: Prepare External Services](#step-1-prepare-external-services)
- [Step 2: Deploy Backend to Render](#step-2-deploy-backend-to-render)
- [Step 3: Deploy Frontend to Vercel](#step-3-deploy-frontend-to-vercel)
- [Step 4: Connect Frontend & Backend Origins](#step-4-connect-frontend--backend-origins)
- [Step 5: Verify Production Deployment](#step-5-verify-production-deployment)
- [Production Considerations](#production-considerations)

---

## Existing Deployment Configuration

- **`render.yaml`** ([render.yaml](../render.yaml)): Render Blueprint defining the `talent-iq-backend` Node web service (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /health`).
- **`frontend/vercel.json`** ([frontend/vercel.json](../frontend/vercel.json)): Rewrites all client routes (`/(.*)`) to `/index.html` so React Router deep links (`/dashboard`, `/problems`, `/session/:id`) work on refresh.
- **Node.js Engines**: `package.json`, `backend/package.json`, and `frontend/package.json` specify `>=20.19.0` (compatible with Vite 7 and Express 5).
- **Cross-Origin Authentication**: `frontend/src/lib/axios.js` attaches Clerk session JWTs as `Authorization: Bearer <token>` headers alongside `withCredentials: true`, enabling authenticated requests across `*.vercel.app` and `*.onrender.com`.
- **Reverse Proxy & CORS**: `backend/src/server.js` sets `app.set("trust proxy", 1)` and normalizes comma-separated `CLIENT_URL` origins (stripping trailing slashes).

---

## Deployment Architecture

```mermaid
flowchart LR
    Browser["User Browser"] -->|"HTTPS"| Vercel["Vercel (Frontend SPA)<br/>frontend/dist + vercel.json"]
    Browser -->|"HTTPS REST + Bearer JWT"| Render["Render (Backend API)<br/>backend/src/server.js"]
    Render -->|"TLS"| MongoAtlas[("MongoDB Atlas")]
    Render --> StreamAPI["Stream Video & Chat APIs"]
    Render --> ClerkAPI["Clerk Backend API"]
    ClerkAPI -->|"Webhooks"| Inngest["Inngest Cloud"]
    Inngest -->|"HTTPS POST /api/inngest"| Render
    Browser <-->|"WebRTC / WebSocket"| StreamAPI
    Browser -->|"HTTPS POST /execute"| Piston["Piston API (emkc.org)"]
```

---

## Step 1: Prepare External Services

1. **MongoDB Atlas**: Create a cluster and database user, copy the `mongodb+srv://...` connection string, and allow network access from Render (`0.0.0.0/0` or Render egress IPs).
2. **Clerk**: Create/select your application and copy `CLERK_PUBLISHABLE_KEY` (`VITE_CLERK_PUBLISHABLE_KEY`) and `CLERK_SECRET_KEY`. Under Clerk **Domains / Allowed origins**, ensure your Vercel production domain will be permitted once created.
3. **Stream**: Copy your Stream **API Key** and **API Secret** (with Video & Chat enabled).
4. **Inngest** *(recommended)*: Copy `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` for background `clerk/user.created` and `clerk/user.deleted` syncing.

---

## Step 2: Deploy Backend to Render

1. Push your repository to GitHub.
2. In the **Render Dashboard**, either:
   - Click **New + -> Blueprint**, select the repository (Render automatically reads `render.yaml`), **or**
   - Click **New + -> Web Service** manually with:
     - **Root Directory**: `backend`
     - **Runtime**: `Node`
     - **Build Command**: `npm install`
     - **Start Command**: `npm start`
     - **Health Check Path**: `/health`
3. Configure the environment variables in Render:
   - `NODE_ENV=production`
   - `DB_URL=<your_mongodb_atlas_uri>`
   - `CLERK_PUBLISHABLE_KEY=<your_clerk_publishable_key>`
   - `CLERK_SECRET_KEY=<your_clerk_secret_key>`
   - `STREAM_API_KEY=<your_stream_api_key>`
   - `STREAM_API_SECRET=<your_stream_api_secret>`
   - `INNGEST_EVENT_KEY=<your_inngest_event_key>`
   - `INNGEST_SIGNING_KEY=<your_inngest_signing_key>`
   - `CLIENT_URL=http://localhost:5173` *(temporary placeholder until Step 3 gives you the Vercel URL)*
4. Deploy and copy your Render service URL (e.g., `https://talent-iq-backend.onrender.com`).

---

## Step 3: Deploy Frontend to Vercel

1. In the **Vercel Dashboard**, click **Add New... -> Project** and import your GitHub repository.
2. Set the project build settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **Environment Variables** in Vercel:
   - `VITE_CLERK_PUBLISHABLE_KEY=<your_clerk_publishable_key>`
   - `VITE_STREAM_API_KEY=<your_stream_api_key>`
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api` *(must include `/api`)*
4. Click **Deploy** and copy your Vercel production URL (e.g., `https://talent-iq.vercel.app`).

---

## Step 4: Connect Frontend & Backend Origins

1. Return to **Render -> Environment** and update `CLIENT_URL` to your exact Vercel URL (or comma-separated URLs if you also want a custom domain or local dev allowed):
   ```text
   CLIENT_URL=https://talent-iq.vercel.app
   ```
   *(Trailing slashes are stripped automatically by `server.js`, and multiple origins can be comma-separated.)*
2. Trigger a manual redeploy (or save changes if auto-redeploy is enabled) on Render.
3. *(Optional)* In **Inngest Cloud**, register `https://<your-render-service>.onrender.com/api/inngest` as your app sync URL and configure Clerk webhooks to send `user.created` and `user.deleted` events.

---

## Step 5: Verify Production Deployment

1. Visit `https://<your-render-service>.onrender.com/health` -> expect HTTP `200` with `"status": "ok"` and `"database": "connected"`.
2. Visit `https://<your-render-service>.onrender.com/api-docs` -> verify Swagger UI loads and endpoints respond.
3. Visit `https://<your-vercel-app>.vercel.app`, sign in via Clerk, confirm redirect to `/dashboard`, create a session, and refresh `/dashboard` or `/session/<id>` to confirm Vercel SPA routing works.

---

## Production Considerations

- **Render Free Tier Cold Starts**: Free Render web services spin down after inactivity; the first API request after idle time may take ~30–50 seconds.
- **MongoDB Atlas M0 Keep-Alive**: Free M0 clusters pause after 60 days of inactivity. [.github/workflows/mongodb-keepalive.yml](../.github/workflows/mongodb-keepalive.yml) runs `npm run ping:db` ([backend/scripts/ping-db.js](../backend/scripts/ping-db.js)) every Monday at `09:00 UTC` (executing `db.admin().ping()` and a `findOne()` read on `users`). Add `DB_URL` under **GitHub Repository → Settings → Secrets and variables → Actions** to enable it.
- **Public Piston API**: Code execution calls `https://emkc.org/api/v2/piston/execute` directly from users' browsers; high-traffic production usage may require self-hosting Piston behind a backend proxy.
- **Swagger Exposure**: `/api-docs` is publicly accessible by default; restrict it by `NODE_ENV` in `backend/src/server.js` if API docs should remain private.
