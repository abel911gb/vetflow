# Skill: Test Generation & Repair Loop — VetFlow

## Inputs
- `specs/features/<prd-id>/user-stories/*.md`
- Failed test output (when invoked in repair mode)

## Outputs
- Playwright E2E tests in `packages/e2e/tests/` and/or minimal root-cause fixes in `src/`

## Mandatory Rules
1. Map every acceptance criterion (`Dado/Cuando/Entonces`) from the PRD's User Stories to automated test assertions.
2. Include at least one E2E assertion verifying language switching between Spanish (`es`) and English (`en`) on the feature's main screen.
3. In repair mode after a failing test:
   - Identify the root cause (never weaken or disable the test).
   - Apply the minimal fix in `src/`.
   - Re-run the test suite.
   - If still failing after 2 attempts, record `BLOCKED` in `specs/traceability.md` with the exact error output.
