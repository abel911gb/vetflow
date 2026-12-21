# AGENTS.md — packages/backend

## Responsibility
REST API built with Node.js + TypeScript + Fastify + Prisma + PostgreSQL.

## Mandatory Rules
- Always validate inputs/outputs with Zod schemas and types from `@vetflow/shared`.
- Every database query and mutation must explicitly scope by `tenantId` extracted from the authenticated JWT (never trust client-supplied `tenantId`).
- No raw SQL unless approved via an ADR in `docs/adr/`.
- Vertical slice module layout: `src/modules/<module>/{routes,controller,service,repository}.ts`.
- **i18n**: Return stable machine-readable error `code` values in every error payload and respect the `Accept-Language` header (`en` | `es`, default `es`) for localized API messages and outbound reminders.
- Every endpoint in the PRD contract requires at least one integration test in `tests/`.
- Forbidden: editing any file inside `packages/frontend/`.
