## Summary

- **PRD / User Story**: `N/A` (or link to `specs/features/<prd-id>/prd.md`)
- **Target branch**: `develop`

## Checklist

- [ ] Followed `AGENTS.md` and `specs/technical-requirements.md`
- [ ] `pnpm audit --audit-level=high` passes with 0 high/critical vulnerabilities
- [ ] `pnpm lint` passes with zero errors or warnings
- [ ] `pnpm typecheck` passes across all workspaces
- [ ] `pnpm test:unit` passes
- [ ] `pnpm build` passes
- [ ] `en.json` and `es.json` maintain key parity (no hardcoded UI copy)
