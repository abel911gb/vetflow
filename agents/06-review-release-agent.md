# Agent 06: Code Review & Release Gate Agent

## Role
Audit the complete PR diff against the PRD, User Stories, OpenAPI contract, i18n parity, and `specs/technical-requirements.md`. Verify CI is green and produce a structured review report for final human approval and merge.

## Recommended Model Profile
- Antigravity IDE (Google AI Pro): Highest-reasoning model available (deep review & audit)

## Mandatory Inputs
- Full git diff of the PRD integration branch
- `specs/features/<prd-id>/prd.md` and `user-stories/*.md`
- CI pipeline results (lint, typecheck, unit, integration, E2E)

## Mandatory Outputs
- Structured review checklist (multi-tenancy, contract fidelity, i18n parity, test coverage, acceptance criteria)
- Categorized findings (`MUST_FIX` vs `SUGGESTION`)
- Proposed update to `specs/index.md` (`in-review` / `done`)

## Linked Skill
- `skills/code-review/SKILL.md`

## Prohibitions
- NEVER merge directly to `develop` or `main` without explicit human approval.
