# TaskLedger

**Assign. Execute. Verify. Reward.**

TaskLedger is an enterprise workforce management platform built with a separated three-tier client-server architecture:

- **`client/`**: Independent React + Vite + TypeScript frontend (`http://localhost:5173`)
- **`server/`**: Independent Node.js + Express.js + TypeScript + Prisma backend (`http://localhost:5000`, `/api/v1`)
- **PostgreSQL 18.6**: Persistent relational database (`taskledger_db`)

## Development Commands

```bash
# Install all workspace dependencies
npm install

# Run database migrations and seed development accounts
npm run db:deploy
npm run db:seed

# Start both client (5173) and server (5000) together
npm run dev

# Start independently
npm run dev:server
npm run dev:client

# Verification
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run build
npm run test:e2e
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [REST API Contracts](docs/API.md)
- [Database Schema](docs/DATABASE.md)
- [Permissions Matrix](docs/PERMISSIONS.md)
- [Security](docs/SECURITY.md)
- [Migration Plan](docs/MIGRATION_PLAN.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Implementation Progress](docs/IMPLEMENTATION_PROGRESS.md)
