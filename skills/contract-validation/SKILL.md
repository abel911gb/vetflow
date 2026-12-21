# Skill: Contract Validation — VetFlow

## Inputs
- `specs/features/<prd-id>/contracts/openapi.yaml`
- `specs/features/<prd-id>/user-stories/*.md`
- `packages/shared/`

## Outputs
- Validated `openapi.yaml` with zero ambiguities
- Zod schemas in `packages/shared/schemas/<module>.schema.ts`
- Exported TypeScript types & domain error codes in `packages/shared/types/<module>.types.ts`

## Mandatory Rules
1. Confirm every User Story acceptance criterion is backed by concrete endpoints, fields, and error codes in the contract.
2. Every domain entity response schema must include `id`, `tenantId`, `createdAt`, `updatedAt`.
3. Re-export all schemas, error codes, and types from `packages/shared/index.ts`.
4. Verify `pnpm --filter @vetflow/shared typecheck` passes cleanly.
