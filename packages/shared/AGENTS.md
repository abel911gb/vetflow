# AGENTS.md — packages/shared

## Responsibility
Single source of truth for contracts and types shared between `packages/backend` and `packages/frontend`:
- `contracts/`: synced OpenAPI 3.1 specifications.
- `schemas/`: Zod validation schemas (runtime validation + inferred TS types).
- `types/`: pure TypeScript types (including `SupportedLocale` for `en` | `es` i18n).

## Rules
- Every domain entity must include `id`, `tenantId`, `createdAt`, `updatedAt`.
- Define machine-readable error codes (e.g., `MICROCHIP_ALREADY_EXISTS`) so frontend/backend can localize messages in `en` and `es`.
- No HTTP framework (Fastify) or UI framework (React/Next.js) dependencies allowed here.
