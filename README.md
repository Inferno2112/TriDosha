# TriDosha AI

**[Open the live app](https://tridosha-eight.vercel.app/)** · [Architecture and workflow PDF](docs/TriDosha-Architecture-and-Workflow.pdf) · [Technical walkthrough](docs/architecture.md)

[![CI](https://github.com/Inferno2112/TriDosha/actions/workflows/ci.yml/badge.svg)](https://github.com/Inferno2112/TriDosha/actions/workflows/ci.yml)

## About

TriDosha is a personal wellness journal for people exploring Ayurveda. Record how you feel, see patterns across 30 days, and plan meals around your preferences. Ask a question about the Charaka Samhita in English, Hindi or Hinglish and open the cited Sanskrit passage to check the explanation.

**For education and journaling only.** Consult a qualified clinician for diagnosis or treatment. In an emergency, seek help immediately. Use synthetic data and sample reports when exploring the public demo.

## Try the app

1. [Create an account](https://tridosha-eight.vercel.app/signup) or [log in](https://tridosha-eight.vercel.app/login) with email.
2. Open **Health check-in** and enter a sample such as “cold and cough.” Follow the prompts for duration, severity, changes and schedule.
3. Reopen the saved result in **Health history**. The dashboard charts symptom frequency and self-reported severity as you add entries.
4. Choose **Meal planner** to build a seven-day menu. Open **My reports** to store a sample PDF or image.
5. Under **Ask Charaka**, try “Explain CS 1.1.57.” Follow the source link to compare the response with the original passage.

## Architecture

![A React browser client sends API requests through Vercel to Express on Render. Express connects to MongoDB Atlas, the Sanskrit index and optional AI services.](docs/diagrams/architecture.svg)

| Component | Responsibility |
| --- | --- |
| [React client](client/src) | Vite, Tailwind CSS, React Router and Recharts power the journal and dashboard. |
| [Express API](server/src) | Validates input, checks identity, applies safety rules and serves account records. |
| [MongoDB models](server/src/models) | Store accounts, assessments, meal plans, encrypted report files and opt-in conversations. |
| [Charaka search](server/src/modules/knowledge/charaka.js) | Searches 120 chapters in eight sections and builds citations from retrieved source IDs. |
| [Chat service](server/src/modules/ai) | Uses Gemini for explanations and supports optional Supermemory integration. |

## Check-in workflow

![The user signs in and reports symptoms. Safety checks route the user to emergency help, clinician review or a self-care check. Completed results appear in history.](docs/diagrams/workflow.svg)

Read the [request and data flows](docs/architecture.md) for session handling, AI retrieval, report privacy and deployment checks.

## Deployment

| Service | Link | What it verifies |
| --- | --- | --- |
| Vercel | [Live website](https://tridosha-eight.vercel.app/) | The public web client loads. |
| Render | [Server liveness](https://tridosha-api.onrender.com/live) | The Express process can respond. |
| Vercel → Render → Atlas | [API readiness](https://tridosha-eight.vercel.app/api/health) | The website reaches the backend and its database connection is ready. |

The free Render instance can take time to wake up after inactivity. If sign-in is unavailable, check both endpoints before resetting your credentials.

## Run locally

Use Node 24, npm and MongoDB. From the repository root, create a local configuration on first setup. Keep an existing server/.env if you already have one.

```sh
cp -n server/.env.example server/.env
openssl rand -hex 32
```

Set JWT_SECRET in server/.env to the random value printed above. Set MONGO_URI to your local database and start MongoDB. Leave provider keys empty for offline checks.

```sh
npm ci
npm run dev
```

Open [the client](http://localhost:5173) and create a test account. Check [API health](http://localhost:5001/api/health). The Vite proxy forwards /api requests. Docker users can instead run `docker compose up --build` after setting the secret. Compose runs its own MongoDB with a named volume.

## API reference

| Endpoint under /api | Methods and purpose |
| --- | --- |
| health, knowledge/symptoms?q= | GET database readiness or symptom candidates |
| auth/providers, auth/google | GET available sign-in configuration or POST a Google credential when enabled |
| assessments/screen | POST a preliminary safety check without saving an assessment |
| meals | GET or PUT the current weekly menu |
| reports, reports/:id | List and upload files, download or delete an owned report |
| auth/register, auth/login, auth/refresh, auth/logout | POST session lifecycle |
| auth/me | GET account |
| assessments, assessments/:id | POST a check-in, GET paginated history or one stored result |
| analytics/summary | GET last 30 days |
| prakriti/questions, prakriti/submit | GET prompts and last score, POST 20 choices |
| chat | POST authenticated UI messages |
| conversations, conversations/:id | GET list or messages, PATCH title, DELETE conversation |
| users/me/preferences, users/me/export, users/me | PATCH memory consent, GET export, DELETE account |

Access tokens live in memory. A rotating HTTP-only cookie restores sessions on reload. The browser keeps the current profile and latest result in session storage. Serve the API through a same-site proxy in production and set explicit CORS origins.

## Checks

```sh
npm run validate:data
npm run lint
npm test
npm run test:coverage --workspace=server
npm run build
npm run eval
```

The integration tests use temporary MongoDB. Set MONGOMS_SYSTEM_BINARY to a local mongod executable to avoid a binary download. With the dev servers and Google Chrome running, `node e2e/smoke.cjs` checks signup, quiz, overnight assessment, history and emergency chat at 360 px. It deletes its temporary account.

See [offline evaluation](docs/evals.md) and [design notes](docs/decisions/refinement.md). The production entry bundle went from 1,352.53 to 265.55 kB minified on the local Node 24 build. The landing page now uses a local SVG illustration.

## Google login, meals and reports

Email signup works without Google configuration. For [Google Identity Services](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), create a Web application OAuth client. Add the actual browser origin (for example `http://localhost:5173`) to Authorized JavaScript origins, set GOOGLE_CLIENT_ID in server/.env to the public Web client ID, then restart the API. No OAuth client secret goes into the browser. Keep this ID separate from the Gemini API key. Password accounts are never auto-linked by email.

The weekly menu saves food preferences, exclusions and meals for the signed-in account through GET and PUT /api/meals. The suggestions are illustrative, without allergy certification or disease-specific nutrition calculations.

Before uploading reports generate a separate 32-byte key with `openssl rand -hex 32` and store it as REPORT_KEY in server/.env. Keep an access-controlled backup. Replacing or losing it makes existing uploads unreadable. File contents use AES-256-GCM with per-file nonces. Metadata including filenames remains readable by the server. Reports are excluded from AI and memory. GET /api/reports lists metadata. POST sends raw PDF, JPEG or PNG up to 5 MiB locally. The deployed web interface limits files to 4 MiB. GET or DELETE /api/reports/:id operates on a single owned report. The export contains metadata only. Download each file separately. Validation checks signatures and size, without malware scanning. Use synthetic files until a security and privacy review is complete.

See [Charaka study chat](docs/charaka.md) for the Sanskrit corpus and its limitations.

## Provider configuration

Set GOOGLE_GENERATIVE_AI_API_KEY and choose a supported GEMINI_MODEL to enable general chat. Messages and requested records can then be sent to Gemini. ENABLE_AI_PARSER defaults to false. Enabling it also sends eligible assessment text for structured parsing. Configure SUPERMEMORY_API_KEY only after reviewing third-party retention. The Settings toggle enables local chat history and, if configured, external memory. Deleting a chat removes local messages. Account deletion attempts external cleanup, which can fail independently.

## Limitations and disclaimer

This educational prototype is unsuitable for clinical decisions. Input rules can miss emergencies or flag unrelated text. Do not rely on the app to decide whether to seek help. The quiz and seasonal weights are illustrative and require expert review. All 100 legacy profiles are unreviewed. No remedy instructions are published from them. A qualified reviewer must supply sources, preparation, precautions and complete remedies before marking any entry reviewed. Use `npm run embed:corpus` after review to build embeddings. Provider calls may incur fees.

The offline evaluation uses development fixtures. The evaluation does not establish live model quality, clinical accuracy or reliable external memory deletion. Docker startup and Lighthouse scores remain unverified. Chat buffers the response for safety checks before delivery. The token counter is an estimate and cannot enforce a hard spending cap. Use provider limits before connecting a paid key.
