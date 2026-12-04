# Testing Strategy

## Test Layers

1. **Unit Tests (`tests/unit/`)**: Vitest tests for authorization guards, credit calculation formulas, state machine transition rules, and validation schemas.
2. **Integration Tests (`tests/integration/`)**: Vitest tests against an isolated PostgreSQL test database (`TEST_DATABASE_URL`) covering database constraints, idempotent credit issuance, WIP concurrency, and cross-org/cross-team isolation.
3. **End-to-End Tests (`tests/e2e/`)**: Playwright tests verifying authentication, role-based redirects, unauthorized access rejection, and the full task-to-credit lifecycle.

## Commands

```bash
npm run test:unit
npm run test:integration
npm run test:e2e
```
