# TaskLedger — Client-Server Architecture Migration Plan

## Objective
Transition TaskLedger from a Next.js full-stack monolith to a separated three-tier architecture:
- `client/`: React + Vite + TypeScript + React Router + Tailwind CSS + TanStack Query (`localhost:5173`)
- `server/`: Node.js + Express.js + TypeScript + Prisma + PostgreSQL + Argon2id + persistent server sessions (`localhost:5000`)
- `docs/` & `tests/`: Shared documentation and cross-application Playwright E2E tests

## Migration Steps (Milestone 1)
1. **Preserve Database & Migrations**: Copy `prisma/schema.prisma` and `prisma/migrations/` into `server/prisma/`. Add `UserSession` model via a new non-destructive Prisma migration. Reuse existing `taskledger_db` (`localhost:5432`, `taskledger_user`).
2. **Build `server/`**: Implement Express app with Helmet, CORS, rate limiting, structured logging, Zod env validation, Argon2id password hashing, HttpOnly persistent sessions, RBAC middleware, `/api/v1/health`, `/api/v1/auth/*`, and `/api/v1/dashboard/*`.
3. **Build `client/`**: Implement Vite + React + TypeScript app with React Router, Axios, TanStack Query, React Hook Form + Zod, Tailwind CSS, light/dark mode, collapsible sidebar, Login page, and Admin/Manager/Employee dashboards.
4. **Verify**: Run Vitest unit tests, Supertest Express integration tests, Playwright cross-app E2E tests, lint, typecheck, and production builds for both `client/` and `server/`.
5. **Cleanup**: Remove obsolete root Next.js files (`src/`, `next.config.ts`, `next-env.d.ts`, root `prisma/`) only after all Milestone 1 checks pass.
