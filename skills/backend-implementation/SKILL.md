# Skill: Backend Implementation — VetFlow

## Inputs
- `specs/features/<prd-id>/prd.md`, `user-stories/*.md`, `contracts/openapi.yaml`
- `packages/shared/`
- `packages/backend/AGENTS.md`

## Outputs
- Implementation in `packages/backend/` + Prisma migration + unit & integration tests

## Mandatory Rules
1. Implement strictly the User Stories assigned to this PRD.
2. Validate request/response payloads using `@vetflow/shared` Zod schemas.
3. Enforce `tenantId` isolation from the authenticated JWT on every query and mutation.
4. Support `Accept-Language` (`es` | `en`, default `es`) for localized API error messages while always returning stable `error.code` constants.
5. Write at least one integration test per endpoint and dedicated tests for business conflicts (`409`) and tenant isolation (`403`/`404`).
6. If a contract change is required, update `openapi.yaml` and log `CONTRACT_CHANGE` in `specs/traceability.md`.
7. Never modify files inside `packages/frontend/`.
