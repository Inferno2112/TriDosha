# TriDosha AI — Development & Testing Guide

## Architecture
This repository is an npm workspaces monorepo with two workspaces:
- `/client` (`tridosha-ai-client`): React 19 + Vite 8 + Tailwind v4 SPA (`react-router-dom` v7, `framer-motion`). Currently also mounts `/api/chat` in dev via `client/vite-plugins/api-plugin.js` -> `client/api/chat.js` (to be moved into `/server` in Phase 1).
- `/server` (`tridosha-ai-server`): Express + MongoDB (Mongoose) CommonJS API running on port `5001` (`PORT` env var). Provides JWT auth, symptom assessment, health history, and Ayurvedic recommendations backed by `server/data/ayurvedaData.json`.

## Local Development
```bash
npm i
cp client/.env.example client/.env
cp server/.env.example server/.env
# Ensure MongoDB is running and server/.env has valid MONGO_URI + JWT_SECRET
npm run dev
```

Root scripts:
- `npm run dev` — starts `server` (`nodemon server.js`) and `client` (`vite`) concurrently.
- `npm run build` — builds the production client bundle (`client/dist`).
- `npm run lint` — runs ESLint across both `client` and `server`.
- `npm test` — runs workspace test suites (`npm run test --workspaces --if-present`).

## Environment Variables
- **Server (`server/.env`)**:
  - `PORT` (default `5001`)
  - `MONGO_URI` (MongoDB connection string)
  - `JWT_SECRET` (JWT signing secret)
  - `CORS_ORIGINS` (comma-separated allowed origins, e.g. `http://localhost:5173,http://127.0.0.1:5173`)
- **Client (`client/.env`)**:
  - `VITE_API_BASE_URL` (optional, defaults to `http://localhost:5001/api`)
  - `GOOGLE_GENERATIVE_AI_API_KEY` (server-side only for `client/api/chat.js`; never prefix with `VITE_`)
  - `SUPERMEMORY_API_KEY` (optional server-side key for chat memory)

## Auth Model (Current State)
- `POST /api/auth/register` and `POST /api/auth/login` hash passwords with `bcryptjs` and issue a JWT Bearer token signed with `JWT_SECRET`.
- The client stores `token` and `user` in `localStorage` via `client/src/utils/storage.js` and attaches `Authorization: Bearer <token>` in `client/src/utils/api.js`.
- Protected routes (`/dashboard`, `/assessment`, `/result`, `/history`, `/chat`, `/settings`) are gated by `client/src/components/ProtectedRoute.jsx`.
- Protected API routes (`POST /api/health/symptom`, `GET /api/health/history`) verify the Bearer token via `server/middleware/authMiddleware.js`.

## Endpoints (Current State)
- `GET /api/health-check`, `GET /api/test` — liveness checks
- `POST /api/auth/register`, `POST /api/auth/login` — authentication
- `POST /api/health/symptom`, `GET /api/health/history` — authenticated symptom logging and history
- `GET /api/recommendations`, `GET /api/recommendations/:symptom` — Ayurvedic symptom lookup
- `POST /api/chat` — Gemini streaming chat (`client/api/chat.js` via Vite plugin in dev / Vercel in prod)

## npm Install Notes
- `.npmrc` sets `legacy-peer-deps=true` because `@supermemory/tools` declares an optional peer conflict with `@ai-sdk/provider-utils` pulled in by `ai@5` / `@ai-sdk/google@2`.

## Useful References
- AI SDK Google provider docs: https://ai-sdk.dev/providers/ai-sdk-providers/google-generative-ai
- AI SDK `useChat` transport layer: https://v5.ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat
