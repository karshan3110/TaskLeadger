# TaskLedger REST API (`/api/v1`)

All endpoints return JSON and use HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `429`, `500`).
Errors follow `{ "error": string, "code": string, "details"?: [...] }`.

## Health
- `GET /api/v1/health` — Returns `{ status: "ok", service: "taskledger-server", database: "connected" }`

## Authentication (`/api/v1/auth`)
- `POST /api/v1/auth/login` — Authenticates email + password (Argon2id), sets `HttpOnly` `tl_session` cookie, creates `UserSession` row.
- `POST /api/v1/auth/logout` — Revokes current `UserSession` and clears cookie.
- `GET /api/v1/auth/me` — Returns authenticated user profile, organization, and unread notification count.
- `POST /api/v1/auth/revoke-all` — Increments `User.sessionVersion`, revokes all active `UserSession` rows, and clears cookie.

## Dashboards (`/api/v1/dashboard`)
- `GET /api/v1/dashboard/admin` (`ADMIN` only) — Organization workforce, project, task, policy, and recent audit metrics.
- `GET /api/v1/dashboard/manager` (`MANAGER` only) — Authorized team and task status metrics.
- `GET /api/v1/dashboard/employee` (`EMPLOYEE` only) — Personal task and verified credit ledger metrics.
