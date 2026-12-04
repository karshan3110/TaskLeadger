# Security Architecture

## Implemented Controls (Client-Server Milestone 1)

- **Password Hashing**: Argon2id (`argon2` with `argon2id`) for all user passwords.
- **Persistent Server-Managed Sessions**: Random 256-bit session tokens stored as SHA-256 hashes in PostgreSQL `UserSession` table with `expiresAt`, `revokedAt`, `sessionVersion`, IP address, and User-Agent.
- **Cookie Security**: `HttpOnly`, `SameSite=Lax`, and `Secure` in production (`NODE_ENV === "production"`).
- **Session Revocation & Deactivation**: `requireAuth` validates `UserSession.revokedAt === null`, `expiresAt > now`, `User.isActive`, `Organization.isActive`, and `User.sessionVersion` on every protected request.
- **No Public Registration**: Accounts are provisioned exclusively by `ADMIN`.
- **Express Security Middleware**: Helmet security headers, strict CORS (`origin: CLIENT_ORIGIN`, `credentials: true`), and rate limiting on `POST /api/v1/auth/login`.
- **Frontend Isolation**: `client/` has zero database credentials or secrets and communicates solely over `/api/v1`.
