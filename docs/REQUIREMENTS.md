# Requirements Overview

TaskLedger is delivered across four releases. Only **Release 1 (Functional MVP)** is currently in scope.

## Release 1 — Functional MVP

1. **Project Foundation (Milestone 1)**: Next.js App Router, strict TypeScript, Tailwind CSS, shadcn/ui, PostgreSQL + Prisma, Auth.js, role-based authorization, development seed accounts, responsive role-based dashboards, testing setup.
2. **Organization Management (Milestone 2)**: User accounts (admin-created, no public registration), departments, teams, manager/employee team assignments, projects, organization and team isolation.
3. **Task Management (Milestone 3)**: Task creation with effort/complexity/impact credit calculation, acceptance criteria, dependencies, state machine service, Kanban board (dnd-kit), WIP limit (default 2 active tasks) with concurrency control, task history.
4. **Submission & Review (Milestone 4)**: Private file storage, file validation & quarantine boundary, versioned work submissions, Manager Review Centre, rework feedback loop, formal approval.
5. **Credit Engine (Milestone 5)**: Versioned credit policies, conversion rate snapshots (default 1 CP = ₹5), atomic approval + credit issuance, append-only `CreditTransaction` ledger, employee wallet, outstanding incentive liabilities.
6. **MVP Completion (Milestone 6)**: Real dashboard metrics, persistent notifications, audit log viewer, responsive & accessibility verification, security & E2E testing, deployment docs.

## Deferred Releases

- **Release 2**: Manager accountability metrics, performance analytics, dispute management, workload balancing, anti-gaming anomaly flags.
- **Release 3**: Salary structures, monthly payroll periods, credit reconciliation, payroll approval/finalization, salary slips, PDF/CSV/Excel exports.
- **Release 4**: Multi-organization SaaS onboarding, subscriptions, org-specific configurations, integrations.
