# TriDosha AI

[![CI](https://github.com/Inferno2112/TriDosha/actions/workflows/ci.yml/badge.svg)](https://github.com/Inferno2112/TriDosha/actions/workflows/ci.yml)

TriDosha is a wellness journal with symptom search, a draft Prakriti quiz, daily schedules, saved assessments and an optional chat assistant.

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

## Architecture

```mermaid
flowchart LR
    Browser[React and Vite] -->|/api| API[Express]
    API --> MongoDB
    API --> Rules[Matching, triage and schedules]
    API -->|Optional| Gemini
    API -->|Opt-in chat memory| Supermemory
```

| Endpoint under /api | Methods and purpose |
| --- | --- |
| health, knowledge/symptoms?q= | GET public liveness or candidate search |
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

Before uploading reports generate a separate 32-byte key with `openssl rand -hex 32` and store it as REPORT_KEY in server/.env. Keep an access-controlled backup. Replacing or losing it makes existing uploads unreadable. File contents use AES-256-GCM with per-file nonces. Metadata including filenames remains readable by the server. Reports are excluded from AI and memory. GET /api/reports lists metadata. POST sends raw PDF, JPEG or PNG up to 5 MiB. GET or DELETE /api/reports/:id operates on a single owned report. The export contains metadata only. Download each file separately. Validation checks signatures and size, without malware scanning. Use synthetic files until a security and privacy review is complete.

See [Charaka study chat](docs/charaka.md) for the Sanskrit corpus and its limitations.

## Provider configuration

Set GOOGLE_GENERATIVE_AI_API_KEY and choose a supported GEMINI_MODEL to enable general chat. Messages and requested records can then be sent to Gemini. ENABLE_AI_PARSER defaults to false. Enabling it also sends eligible assessment text for structured parsing. Configure SUPERMEMORY_API_KEY only after reviewing third-party retention. The Settings toggle enables local chat history and, if configured, external memory. Deleting a chat removes local messages. Account deletion attempts external cleanup, which can fail independently.

## Limitations and disclaimer

This educational prototype is unsuitable for clinical decisions. Input rules can miss emergencies or flag unrelated text. Do not rely on the app to decide whether to seek help. The quiz and seasonal weights are illustrative and require expert review. All 100 legacy profiles are unreviewed. No remedy instructions are published from them. A qualified reviewer must supply sources, preparation, precautions and complete remedies before marking any entry reviewed. Use `npm run embed:corpus` after review to build embeddings. Provider calls may incur fees.

The offline evaluation uses development fixtures. Live model quality, citation validity, external memory deletion, Docker startup, public hosting and Lighthouse scores remain unverified. Chat buffers the response for safety checks before delivery. The token counter is an estimate and cannot enforce a hard spending cap. Use provider limits before connecting a paid key.
