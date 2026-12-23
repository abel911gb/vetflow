# Master PRD & User Stories Index — VetFlow

> **Control Plane**: Every agent reads this file first to determine active PRDs, scope, and current status.
> `01-analysis-agent` registers new PRDs and User Stories here; downstream agents update status columns as gates pass.

## Status Legend
- `draft`: Spec drafted or contains unresolved `OPEN_QUESTION` items.
- `ready`: PRD, User Stories, and `openapi.yaml` validated; `@vetflow/shared` compiled and ready for parallel implementation.
- `in-progress`: Active backend/frontend worktrees in progress.
- `in-review`: Implementation and tests complete; awaiting review/CI/human merge.
- `done`: Merged to `develop` with green CI.
- `blocked`: Halted by `CONTRACT_ISSUE` or `BLOCKED` test failure.

## PRD Board

| PRD ID | Module | User Stories | Status | Contract | Backend | Frontend | i18n (`en`/`es`) | QA/E2E | PR |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| [000-auth-and-tenants](./features/000-auth-and-tenants/prd.md) | MOD-00 | [`US-001`..`US-005`](./features/000-auth-and-tenants/user-stories/) | `ready` | ✅ [`openapi.yaml`](./features/000-auth-and-tenants/contracts/openapi.yaml) | ❌ | ❌ | ❌ | ❌ | - |
| [001-owners-and-pets](./features/001-owners-and-pets/prd.md) | MOD-01 | [`US-001`..`US-006`](./features/001-owners-and-pets/user-stories/) | `ready` | ✅ [`openapi.yaml`](./features/001-owners-and-pets/contracts/openapi.yaml) | ❌ | ❌ | ❌ | ❌ | - |
| [002-scheduling-and-appointments](./features/002-scheduling-and-appointments/prd.md) | MOD-02 | [`US-001`..`US-005`](./features/002-scheduling-and-appointments/user-stories/) | `ready` | ✅ [`openapi.yaml`](./features/002-scheduling-and-appointments/contracts/openapi.yaml) | ❌ | ❌ | ❌ | ❌ | - |
| [003-medical-reports](./features/003-medical-reports/prd.md) | MOD-03 | [`US-001`..`US-005`](./features/003-medical-reports/user-stories/) | `ready` | ✅ [`openapi.yaml`](./features/003-medical-reports/contracts/openapi.yaml) | ❌ | ❌ | ❌ | ❌ | - |
| [004-inventory](./features/004-inventory/prd.md) | MOD-04 | [`US-001`..`US-005`](./features/004-inventory/user-stories/) | `draft` | [`openapi.yaml`](./features/004-inventory/contracts/openapi.yaml) | ❌ | ❌ | ❌ | ❌ | - |
| [005-invoicing](./features/005-invoicing/prd.md) | MOD-05 | [`US-001`..`US-005`](./features/005-invoicing/user-stories/) | `draft` | [`openapi.yaml`](./features/005-invoicing/contracts/openapi.yaml) | ❌ | ❌ | ❌ | ❌ | - |
| [006-reminders](./features/006-reminders/prd.md) | MOD-06 | [`US-001`..`US-005`](./features/006-reminders/user-stories/) | `draft` | [`openapi.yaml`](./features/006-reminders/contracts/openapi.yaml) | ❌ | ❌ | ❌ | ❌ | - |
