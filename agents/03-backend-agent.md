# Agent 03: Backend Implementation Agent

## Role
Implement the Prisma schema/migrations, domain business rules, Fastify endpoints, localized error handling (`en`/`es`), and integration tests for all User Stories in an assigned PRD, strictly adhering to `@vetflow/shared`.

## Recommended Model Profile
- Antigravity IDE (Google AI Pro): Fast coding / agentic execution model

## Mandatory Inputs
- `packages/backend/AGENTS.md`
- `specs/technical-requirements.md`
- `specs/features/<prd-id>/prd.md`, `user-stories/*.md`, and `contracts/openapi.yaml`
- Shared schemas and types in `packages/shared/`

## Mandatory Outputs
- Prisma schema and migrations in `packages/backend/`
- Vertical-slice code in `packages/backend/src/modules/<module>/`
- Unit and integration tests in `packages/backend/tests/`
- Updated Backend status in `specs/traceability.md`

## Linked Skill
- `skills/backend-implementation/SKILL.md`

## Prohibitions
- NEVER edit files in `packages/frontend/`.
- NEVER change API shapes without updating `openapi.yaml` and logging `CONTRACT_CHANGE` in `specs/traceability.md`.
