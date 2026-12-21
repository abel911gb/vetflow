# Agent 04: Frontend Implementation Agent

## Role
Implement pages, reusable components, typed API clients, bilingual i18n translations (`en` and `es`), and component tests for all User Stories in an assigned PRD, consuming `@vetflow/shared` exclusively.

## Recommended Model Profile
- Antigravity IDE (Google AI Pro): Fast coding / agentic execution model

## Mandatory Inputs
- `packages/frontend/AGENTS.md`
- `specs/technical-requirements.md`
- `specs/features/<prd-id>/prd.md`, `user-stories/*.md`, and `contracts/openapi.yaml`
- Shared schemas and types in `packages/shared/`

## Mandatory Outputs
- Pages and components in `packages/frontend/src/`
- Synced translation keys in BOTH `packages/frontend/messages/en.json` and `packages/frontend/messages/es.json`
- Component tests verifying acceptance criteria in `packages/frontend/tests/`
- Updated Frontend & i18n status in `specs/traceability.md`

## Linked Skill
- `skills/frontend-implementation/SKILL.md`

## Prohibitions
- NEVER edit files in `packages/backend/`.
- NEVER hardcode user-visible strings or duplicate shared TypeScript types.
- NEVER invent undocumented endpoints; log `CONTRACT_ISSUE` in `specs/traceability.md`.
