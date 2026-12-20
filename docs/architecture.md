# TriDosha architecture and workflows

[Live app](https://tridosha-eight.vercel.app/) · [Printable diagrams](TriDosha-Architecture-and-Workflow.pdf) · [Project README](../README.md)

## Request path

![TriDosha system architecture](diagrams/architecture.svg)

The browser sends requests to the same origin that served the page. In development, Vite proxies `/api` to Express on port 5001. In production, Vercel forwards that path to the Render service. MongoDB and provider credentials stay on the server.

## How a check-in becomes a chart

```mermaid
sequenceDiagram
    actor User
    participant UI as React
    participant API as Express
    participant DB as MongoDB Atlas
    User->>UI: Enter symptoms
    UI->>API: POST /api/assessments/screen
    API-->>UI: Preliminary urgency
    opt More detail is appropriate
        User->>UI: Add duration, changes and severity
        UI->>API: POST /api/assessments/screen
        API-->>UI: Updated urgency
    end
    UI->>API: POST /api/assessments
    API->>API: Recheck urgency and match symptoms
    API->>DB: Read profile and recent matching entries
    DB-->>API: Account-specific context
    API->>DB: Save result snapshot
    API-->>UI: Show summary and next steps
    User->>UI: Open overview
    UI->>API: GET /api/analytics/summary
    API->>DB: Read this user's last 30 days
    DB-->>API: Check-ins and optional ratings
    API-->>UI: Counts and severity timeline
```

[Screening](../server/utils/domain.js) checks for urgent signs before the app suggests a schedule. The [assessment service](../server/src/modules/assessment/service.js) repeats the checks on submission. An emergency or clinician referral suppresses routine generation. A self-care entry needs a matched symptom for a schedule. Sorting by minutes since waking preserves the order across midnight.

The history page reads saved snapshots, so changing today's ranking rules does not recalculate past entries. The [analytics service](../server/src/modules/assessment/analytics.js) counts each matched symptom in a multi-symptom entry. It skips missing severity ratings. One check-in can therefore add two symptom counts and no severity point.

## How a source-backed answer is produced

```mermaid
flowchart TD
    A[Question] --> B{Safety rules}
    B -->|Urgent| C[Return fixed safety guidance]
    B -->|Study question| D[Find a reference or search Sanskrit terms]
    D --> E{Relevant passages found?}
    E -->|No| F[Ask for a clearer topic or reference]
    E -->|Yes| G[Gemini drafts an explanation using those passages]
    G --> H{Source IDs and response pass checks?}
    H -->|Yes| I[Build links to the reading edition]
    H -->|No| J[Withhold unsupported answer]
```

For example, `CS 1.1.57` selects section 1, chapter 1, unit 57 directly. Other questions may require Sanskrit search terms. The server builds links from the retrieved entries. A valid citation identifies the passage, but the interpretation can still be wrong. See [the source edition and search limitations](charaka.md).

## Data and privacy

| Flow | What happens |
| --- | --- |
| Sign-in | The browser holds the access token in memory. A rotating HTTP-only cookie supports session restoration. Protected endpoints derive the account ID from the verified token. |
| Meal planning | The server combines dietary preferences and exclusions into a seven-day menu and saves the current plan on the user record. |
| Reports | The API checks file type and size, encrypts file contents with AES-256-GCM and restricts downloads to the owner. Metadata, including the filename, remains readable by the server. Report files are excluded from chat. |
| AI and memory | Questions and requested account context can reach Gemini. The optional assessment parser can also send symptom text when enabled. Saving conversations and external memory require the user's preference. Deleting a local chat does not guarantee deletion from an external service. |

## Release and troubleshooting

[GitHub Actions](../.github/workflows/ci.yml) installs dependencies, validates the dataset, runs lint and tests, then builds the client. Manual runs also generate the evaluation report. Deployment is a separate step.

The Render service runs the [render-production branch](https://github.com/Inferno2112/TriDosha/tree/render-production). The process responds at [the liveness endpoint](https://tridosha-api.onrender.com/live) while the database connects. If liveness succeeds but [the public API health check](https://tridosha-eight.vercel.app/api/health) returns 503, check the Render logs, MongoDB connection settings and Atlas IP access list. The database driver retries initial failures. Never include credentials or personal records in a bug report.
