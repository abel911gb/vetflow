# Skill: Code Review Against Spec — VetFlow

## Inputs
- PR git diff
- `specs/features/<prd-id>/prd.md` and `user-stories/*.md`
- `specs/technical-requirements.md`

## Outputs
- Structured review report (`APPROVED_FOR_HUMAN_MERGE` or `CHANGES_REQUESTED`)

## Mandatory Checklist
1. **Traceability**: Is every User Story in the PRD fully implemented and covered by tests?
2. **Contract Fidelity**: Do routes, payloads, status codes, and error envelopes match `contracts/openapi.yaml` and `@vetflow/shared`?
3. **Multi-Tenant & RBAC Security**: Does every query filter by authenticated `tenantId` and enforce role guards?
4. **i18n Parity (`en` / `es`)**: Are there zero hardcoded UI strings, and do `messages/en.json` and `messages/es.json` contain matching keys?
5. **Strict TypeScript**: Any explicit `any`, unsafe type assertions, or dead code?
6. **CI Quality Gate**: Are lint, typecheck, unit, integration, and E2E jobs green?
