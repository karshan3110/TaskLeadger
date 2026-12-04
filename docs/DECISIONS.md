# Architecture Decisions

## ADR-001: Monetary Representation in Minor Units (Paise)
- **Context**: JavaScript `number` (IEEE-754 float) introduces rounding errors in financial calculations.
- **Decision**: Store all monetary values (`conversionRatePaise`, `monetaryValuePaise`, `fixedSalaryPaise`) as PostgreSQL `INTEGER` / `BIGINT` in paise (`100 paise = ₹1`).
- **Consequence**: Deterministic, exact arithmetic in both TypeScript and SQL.

## ADR-002: NextAuth / Auth.js v5 with DB-Checked `sessionVersion`
- **Context**: Stateless JWTs cannot be immediately revoked when an admin deactivates an employee account.
- **Decision**: Include `sessionVersion` in the JWT and verify `User.isActive` and `User.sessionVersion` in server-side `getAuthContext()` on protected requests.
- **Consequence**: Immediate session revocation and deactivation enforcement without sacrificing Next.js App Router compatibility.

## ADR-003: Next.js App Router + Modular Monolith
- **Context**: Keeping frontend, server actions, route handlers, and domain services in one TypeScript codebase avoids microservice overhead and ensures end-to-end type safety.
- **Decision**: Organize domain logic under `src/modules/<domain>/` independent of React UI components.
