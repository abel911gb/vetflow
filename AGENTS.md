# AGENTS.md — VetFlow Monorepo (Root Context)

## Repository Purpose
VetFlow is a multi-tenant SaaS management platform for independent veterinary clinics, built using **Spec-Driven Development (SDD)** and AI-led engineering workflows in Antigravity IDE.

## Mandatory Global Rules for All Agents
1. **Single Source of Truth**: Before writing or modifying code, always read:
   - `specs/functional-requirements.md`
   - `specs/technical-requirements.md`
   - `specs/index.md`
   - The assigned feature's `prd.md`, `user-stories/US-*.md`, and `contracts/openapi.yaml`.
2. **Strict Scope**: Work strictly on the assigned PRD and User Stories. Do not refactor unrelated modules.
3. **Contract-First Boundary**: Backend and Frontend never import code directly from each other. All shared contracts live in `specs/features/<prd-id>/contracts/openapi.yaml` and `packages/shared/`.
4. **Explicit Uncertainty & Escalation**:
   - Missing business rule -> add `OPEN_QUESTION` in the PRD or `specs/traceability.md`. Never invent domain logic.
   - API/UI mismatch -> log `CONTRACT_ISSUE` in `specs/traceability.md`.
   - Failing tests after 2 repair attempts -> log `BLOCKED` with exact error output.
5. **Code Quality**: TypeScript `strict: true`. No explicit `any` in domain logic or contracts.
6. **Language Policy**:
   - **English**: All filenames, directory names, code, identifiers, API routes, git commits, technical/functional requirements, agent definitions, skills, workflows, and OpenAPI specs.
   - **Spanish**: The narrative body text and acceptance criteria inside generated PRDs (`prd.md`) and User Stories (`user-stories/US-*.md`).
   - **Multilingual App (`en` / `es`)**: All user-facing UI strings, validation messages, and notifications must support both English and Spanish via i18n keys. Never hardcode user-visible text.

## Agent & Workflow Directory
- Agent definitions: `agents/`
- Reusable task skills: `skills/*/SKILL.md`
- Orchestration workflows: `workflows/WORKFLOWS.md`

## Git Branching Policy
- Primary integration branch: `develop` (all `spec/*` and `feat/*` branches must start from `develop` and open PRs targeting `develop`).
- Production branch: `main` (updated exclusively by the human owner via release PR from `develop`).
- Agents must NEVER push directly to `develop` or `main`.
