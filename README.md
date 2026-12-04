# TaskLedger

**Assign. Execute. Verify. Reward.**

TaskLedger is an enterprise workforce management platform that connects task execution, verified employee performance, and financial incentives through a transparent, auditable credit-based reward system.

## Core Principles

- **Verified Contribution Over Volume**: Rewards are issued only upon authorized manager approval of documented work.
- **Immutable Financial Ledger**: Employee credit wallets are append-only ledgers; balances are derived from valid transactions.
- **Server-Side Authorization**: Every operation enforces identity, active status, organization isolation, role, team membership, and resource ownership on the server.
- **Incremental Delivery**: Built across 4 structured releases, starting with Release 1 (MVP).

## Tech Stack

- **Frontend**: Next.js (App Router), React, TypeScript (strict), Tailwind CSS, shadcn/ui, Lucide React, React Hook Form, Zod, dnd-kit, Recharts, Sonner
- **Backend**: Next.js Server Actions & Route Handlers, Prisma ORM, PostgreSQL, Auth.js, bcryptjs, Supabase Private Storage
- **Testing**: Vitest, Playwright

## Getting Started

1. Copy `.env.example` to `.env` and configure `DATABASE_URL`, `AUTH_SECRET`, and storage credentials.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run database migrations and seed development accounts:
   ```bash
   npx prisma migrate dev
   npm run db:seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## Documentation

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE.md)
- [Permissions Matrix](docs/PERMISSIONS.md)
- [Task State Machine](docs/STATE_MACHINE.md)
- [Security](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Architecture Decisions](docs/DECISIONS.md)
- [Implementation Progress](docs/IMPLEMENTATION_PROGRESS.md)
# TaskLeadger
