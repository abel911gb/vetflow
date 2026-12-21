# Skill: Frontend Implementation — VetFlow

## Inputs
- `specs/features/<prd-id>/prd.md`, `user-stories/*.md`, `contracts/openapi.yaml`
- `packages/shared/`
- `packages/frontend/AGENTS.md`

## Outputs
- Pages/components in `packages/frontend/src/` + bilingual messages in `messages/{en,es}.json` + component tests

## Mandatory Rules
1. Use types and Zod schemas from `@vetflow/shared` for forms and API calls.
2. **Bilingual i18n (`en` / `es`)**: Add every UI text, label, placeholder, toast, and validation message to BOTH `packages/frontend/messages/en.json` and `packages/frontend/messages/es.json` with identical key structure. Zero hardcoded strings in components.
3. Pass the active locale in the `Accept-Language` header on all API requests.
4. Implement explicit `loading`, `empty`, `error`, and `success` UI states.
5. Write at least one component test per User Story verifying visible acceptance criteria.
6. If the API contract misses a required UI field or route, log `CONTRACT_ISSUE` in `specs/traceability.md` instead of inventing endpoints.
7. Never modify files inside `packages/backend/`.
