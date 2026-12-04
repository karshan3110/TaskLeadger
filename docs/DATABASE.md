# Database Architecture

TaskLedger uses **PostgreSQL** with **Prisma ORM**. All core entities across Releases 1–4 are modeled upfront so migrations remain clean and backward-compatible.

## Core Entities

- **Organization & Structure**: `Organization`, `Department`, `Team`, `TeamMember`, `Project`
- **Identity & Auth**: `User` (with `role: Role`, `isActive`, `sessionVersion` for revocation), `Account`, `Session`
- **Task Execution**: `Task`, `TaskAssignment`, `TaskDependency`, `TaskStatusHistory`, `TaskChangeRequest`, `AcceptanceCriterion`, `Subtask`
- **Verification**: `TaskSubmission`, `Attachment`, `TaskReview`, `TaskComment`
- **Credits & Ledger**: `CreditPolicy`, `CreditTransaction` (append-only, unique constraint on `(relatedTaskId, transactionType)` for `TASK_REWARD` to prevent duplicate rewards)
- **Future Releases (Schema Ready)**: `SalaryStructure`, `PayrollPeriod`, `PayrollItem`, `PayrollCreditSettlement`, `PerformanceReview`, `Dispute`, `DisputeMessage`
- **Observability**: `Notification`, `AuditLog`

## Integrity & Isolation Rules

- **Organization Isolation**: Every tenant-scoped record carries `organizationId` and is indexed with it.
- **Immutable Ledger**: `CreditTransaction` has no `updatedAt` and no update/delete service paths; corrections use `ADJUSTMENT` or `REVERSAL` compensating entries.
- **Exact Money**: Monetary amounts are stored as `Int` in minor currency units (paise: `100 paise = ₹1`) to eliminate floating-point rounding errors.
- **Idempotency**: `CreditTransaction.idempotencyKey` is `@unique` to prevent duplicate credit issuance under concurrent requests.
