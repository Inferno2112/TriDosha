# ADR-0001: Single Express Backend & Short-Lived JWT + Rotating Refresh Cookie

## Decision
1. **Single Backend (D1)**: Consolidated all APIs—including streaming `/api/chat`—into `/server` (Express + MongoDB) and removed `client/api/chat.js` and `client/vite-plugins/api-plugin.js`.
2. **Authentication (1.4)**: Short-lived JWT access tokens (`15m`, sent via `Authorization: Bearer`) paired with an `httpOnly`, `sameSite=lax` (and `secure` in production) rotating refresh token cookie stored SHA-256 hashed in the `RefreshToken` MongoDB collection.

## Why
- Running chat inside the long-lived Express server avoids serverless timeouts, shares one JWT auth middleware (`req.user.id`), and enables unified rate limiting, logging, and Zod validation.
- Keeping access tokens short-lived (`15m`) limits exposure if stolen from browser memory/storage, while rotating refresh cookies allow seamless re-authentication (`POST /api/auth/refresh`) and reuse detection (revoking all user refresh tokens if a rotated token is replayed).

## Alternatives Considered
- **Long-lived (7-day) Bearer tokens in `localStorage`**: Simpler, but cannot be revoked cleanly and carries higher XSS exposure.
- **Session cookies only**: Would require CSRF tokens on every state-changing endpoint; keeping the access token in the `Authorization` header avoids CSRF on API mutations while `httpOnly` protects the refresh secret.
