# Task State Machine

All task status changes must pass through the centralized `TaskStateMachine` service. Generic update endpoints cannot mutate `status`.

## States

- `BACKLOG`
- `ASSIGNED`
- `ACCEPTED`
- `IN_PROGRESS`
- `BLOCKED`
- `UNDER_REVIEW`
- `REWORK`
- `COMPLETED`
- `CANCELLED`

## Authorized Transitions

| From | To | Authorized Actor | Mandatory Guards & Side Effects |
| :--- | :--- | :--- | :--- |
| `BACKLOG` | `ASSIGNED` | Authorized `MANAGER` | Valid assignee in team; creates notification |
| `ASSIGNED` | `ACCEPTED` | Assigned `EMPLOYEE` | Locks `creditPoints`, `conversionRatePaise`, `acceptanceCriteria`, requirements |
| `ACCEPTED` | `IN_PROGRESS` | Assigned `EMPLOYEE` | Enforces WIP limit (default 2 active tasks) under DB transaction |
| `IN_PROGRESS` | `BLOCKED` | Assigned `EMPLOYEE` | Requires non-empty `blockerReason` |
| `BLOCKED` | `IN_PROGRESS` | Assigned `EMPLOYEE` | Enforces WIP limit |
| `IN_PROGRESS` | `UNDER_REVIEW` | Assigned `EMPLOYEE` | Requires valid `TaskSubmission` |
| `UNDER_REVIEW` | `REWORK` | Authorized `MANAGER` | Requires actionable feedback & unmet criteria; no credits issued |
| `REWORK` | `IN_PROGRESS` | Assigned `EMPLOYEE` | Enforces WIP limit |
| `UNDER_REVIEW` | `COMPLETED` | Authorized `MANAGER` | Verifies criteria; atomically completes task & issues `TASK_REWARD` |
| Non-terminal | `CANCELLED` | Authorized `MANAGER` / `ADMIN` | Requires mandatory justification; never allowed from `COMPLETED` |

Every transition inserts an immutable `TaskStatusHistory` record with `actorId`, `previousState`, `newState`, `reason`, and `createdAt`.
