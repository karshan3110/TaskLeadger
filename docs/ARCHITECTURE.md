# System Architecture

TaskLedger uses a separated **three-tier client-server architecture**:

1. **Presentation Tier (`client/`)**:
   - React 19 + Vite + TypeScript (strict)
   - React Router for SPA routing & role-based route guards
   - TanStack Query + Axios (`withCredentials: true`) for REST API communication
   - Tailwind CSS v4 + shadcn/ui-style primitives + Lucide React + Sonner
   - Runs on `http://localhost:5173` in development (with `/api` proxy to `localhost:5000`)

2. **Application Tier (`server/`)**:
   - Node.js + Express.js + TypeScript (strict)
   - Layered modular monolith: `routes -> controllers -> services -> repositories -> Prisma`
   - Security middleware: Helmet, CORS, `express-rate-limit`, `HttpOnly` persistent sessions (`UserSession`), Argon2id password hashing, Zod validation, structured JSON logging
   - Versioned REST API under `/api/v1` on `http://localhost:5000`

3. **Data Tier (`PostgreSQL 18.6`)**:
   - Managed via Prisma ORM in `server/prisma/`
   - Accessed exclusively by `server/`
