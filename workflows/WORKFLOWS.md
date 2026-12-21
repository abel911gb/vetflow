# Agentic Workflows — VetFlow

## End-to-End Pipeline per PRD (Intake to Production)

    [specs/features/_incoming/XXX-<slug>.md]
            |
            v
    (1) 01-analysis-agent  --> generates prd.md + user-stories/US-*.md (Spanish text)
            |                  + contracts/openapi.yaml (draft, English)
            |                  updates specs/index.md & specs/traceability.md
            v
        [HUMAN GATE 1: approve scope, User Stories & resolve OPEN_QUESTIONs]
            |
            v
    (2) 02-architect-contract-agent --> validates openapi.yaml + generates Zod/types in packages/shared
            |                           marks PRD as `ready` in specs/index.md
            v
        +------------------- Parallel Execution in Git Worktrees -------------------+
        |                                                                           |
        v                                                                           v
    (3a) 03-backend-agent                                              (3b) 04-frontend-agent
       worktree: feat/<prd>-backend                                       worktree: feat/<prd>-frontend
       (Fastify + Prisma + i18n API + Integration tests)                  (Next.js + en/es i18n + Component tests)
        |                                                                           |
        +------------------------------------+--------------------------------------+
                                             v
                                 [Contract & i18n Drift Check]
                       (reconcile any CONTRACT_ISSUE, CONTRACT_CHANGE, or missing locale key)
                                             |
                                             v
                            Merge into `feat/<prd>-integration`
                                             |
                                             v
    (4) 05-qa-test-agent --> Contract tests + Playwright E2E (es/en) + Repair Loop (max 2 retries)
                                             |
                                             v
    (5) 06-review-release-agent --> Spec-driven diff review + CI gate verification
                                             |
                                             v
        [HUMAN GATE 2: PR review, comments, agent fixes & merge to `develop` (human promotes `develop` -> `main`)]
                                             |
                                             v
                            GitHub Actions CI/CD --> Deploy to Staging + Smoke Test

## Backend <-> Frontend Synchronization Protocol
1. Neither agent starts until the PRD status is `ready` in `specs/index.md` and `@vetflow/shared` typechecks cleanly.
2. Each agent works in an isolated `git worktree` to prevent file collisions.
3. If Backend requires a contract update, it edits `openapi.yaml` and logs `CONTRACT_CHANGE` in `specs/traceability.md`.
4. If Frontend finds a missing field or endpoint, it logs `CONTRACT_ISSUE` in `specs/traceability.md` and never improvises an undocumented call.
5. Before merging into integration, drift validation confirms zero open `CONTRACT_ISSUE` flags and complete `en`/`es` translation key parity.
