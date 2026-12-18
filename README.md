# TriDosha AI

TriDosha AI is a preventive wellness and Ayurveda-inspired lifestyle companion. It helps users log mild daily symptoms, explore traditional dosha-aligned routines and dietary guidance, track symptom history, and converse with an Ayurvedic wellness assistant.

## Screenshots

> _Screenshots placeholder — add UI captures of the Landing page, Dashboard, Assessment flow, Result view, and Chat here._

## Architecture

```mermaid
flowchart LR
  User["Browser (React 19 + Vite 8 + Tailwind v4)"] -->|"REST + JWT Bearer (/api/auth, /api/health, /api/recommendations)"| Express["Express API (/server, port 5001)"]
  Express --> Mongo["MongoDB (Users & HealthLogs)"]
  Express --> Data["ayurvedaData.json (100 symptom profiles)"]
  User -->|"POST /api/chat (streaming)"| Chat["Vite API Plugin / Vercel Handler (client/api/chat.js)"]
  Chat --> Gemini["Google Gemini (@ai-sdk/google)"]
  Chat -.->|"Optional long-term memory"| Supermemory["Supermemory"]
```

## Project Structure

```text
TriDosha/
├── client/          # React 19 + Vite 8 + Tailwind v4 frontend (and current /api/chat handler)
├── server/          # Express + MongoDB REST API (auth, symptom assessment, history, recommendations)
├── .agents/         # Agent skill notes
└── package.json     # npm workspaces root with concurrently dev runner
```

## Setup

### Prerequisites

- Node.js 20+ and npm 10+
- MongoDB running locally on `127.0.0.1:27017` (or a valid MongoDB Atlas connection string)

### 1. Clone and install dependencies

```bash
git clone https://github.com/Inferno2112/TriDosha.git
cd TriDosha
npm i
```

### 2. Configure environment variables

Create `.env` files for both workspaces from their examples:

```bash
cp client/.env.example client/.env
cp server/.env.example server/.env
```

Edit `server/.env` and set `MONGO_URI` and a strong `JWT_SECRET`. Optionally add `GOOGLE_GENERATIVE_AI_API_KEY` to `client/.env` to enable `/chat`.

### 3. Run in development

```bash
npm run dev
```

- Client dev server: `http://localhost:5173`
- Express API server: `http://localhost:5001`

## Environment Variables

### Server (`server/.env`)

| Variable       | Required | Default | Description                                                                                           |
| -------------- | -------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `PORT`         | No       | `5001`  | Port for the Express API server                                                                       |
| `MONGO_URI`    | Yes      | —       | MongoDB connection URI (e.g. `mongodb://127.0.0.1:27017/TriDoshaAI`)                                  |
| `JWT_SECRET`   | Yes      | —       | Secret used to sign and verify JWT authentication tokens                                              |
| `CORS_ORIGINS` | Yes      | —       | Comma-separated list of allowed frontend origins (e.g. `http://localhost:5173,http://127.0.0.1:5173`) |

### Client (`client/.env`)

| Variable                       | Required    | Default                     | Description                                                                                                     |
| ------------------------------ | ----------- | --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`            | No          | `http://localhost:5001/api` | Base URL for the Express backend API                                                                            |
| `GOOGLE_GENERATIVE_AI_API_KEY` | For `/chat` | —                           | Server-side Gemini API key read by `client/vite.config.js` for `client/api/chat.js` (never prefix with `VITE_`) |
| `SUPERMEMORY_API_KEY`          | No          | —                           | Optional Supermemory API key for chat memory recall                                                             |

## Scripts

Run all commands from the repository root:

| Script          | Description                                    |
| --------------- | ---------------------------------------------- |
| `npm run dev`   | Starts both `server` and `client` concurrently |
| `npm run build` | Builds the production Vite bundle in `client/` |
| `npm run lint`  | Runs ESLint across `client` and `server`       |
| `npm test`      | Runs workspace test suites                     |

## Medical Disclaimer

TriDosha AI is an informational and preventive wellness tool inspired by traditional Ayurvedic principles. It does **not** provide medical diagnoses, prescribe treatments or dosages, or replace professional medical advice. Always consult a qualified physician or healthcare provider for severe, persistent, or concerning symptoms.
