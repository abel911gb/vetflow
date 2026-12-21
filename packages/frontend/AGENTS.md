# AGENTS.md — packages/frontend

## Responsibility
Web application built with Next.js (App Router) + React + TypeScript strict mode.

## Mandatory Rules
- Consume types and Zod schemas exclusively from `@vetflow/shared`. Never duplicate API interfaces.
- Use `named exports` for reusable components.
- **i18n (Mandatory)**: Never hardcode user-facing copy in JSX/TSX. Every label, button, validation error, toast, and empty state must use translation keys defined in BOTH `messages/en.json` and `messages/es.json`, and respect the active user/tenant locale (`en` | `es`).
- Send the active locale via `Accept-Language` header on API requests.
- If a UI view requires a field or endpoint missing from `contracts/openapi.yaml`, do NOT invent the request: log `CONTRACT_ISSUE` in `specs/traceability.md`.
- Every screen/flow covered by a User Story must have component tests verifying its acceptance criteria.
- Forbidden: editing any file inside `packages/backend/`.
