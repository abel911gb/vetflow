# Technical Requirements — VetFlow

> **Primary technical standard for all agents (Analysis, Architect, Backend, Frontend, QA, Review).**
> No agent may deviate from these constraints without first proposing an ADR in `docs/adr/`.

## 1. System Architecture
- **Repository Model**: Monorepo managed with **pnpm workspaces**.
- **Design Style**: Vertical-slice modular architecture + **Contract-First** API development (OpenAPI 3.1 + Zod in `packages/shared`).
- **Multi-Tenancy**: Shared database schema with mandatory indexed `tenantId` on all domain tables, enforced via auth middleware and repository scoping.

## 2. Official Technology Stack
| Layer | Technology | Standard / Constraint |
| :--- | :--- | :--- |
| **Runtime** | Node.js 24 LTS (24.24.0+) | ESM (`"type": "module"`). |
| **Language** | TypeScript 5.x | `strict: true`, `noUncheckedIndexedAccess: true`, no explicit `any`. |
| **Backend API** | Fastify 5 + Zod | Strict validation of params, query, body, and responses via `@vetflow/shared`. |
| **ORM / Database** | Prisma + PostgreSQL 16 | Versioned migrations. No raw SQL without an approved ADR. |
| **Frontend** | Next.js (App Router) + React 19 | Tailwind CSS, typed consumption of `@vetflow/shared`, explicit `loading/empty/error` states. |
| **i18n** | `next-intl` (Frontend) + Locale Resolver (Backend) | Full bilingual support (`es`, `en`). Zero hardcoded UI copy. |
| **Contracts** | OpenAPI 3.1 + Zod | Single source of truth in `specs/features/<prd-id>/contracts/openapi.yaml` and `packages/shared/`. |
| **Testing** | Vitest + Playwright | Unit, integration (ephemeral Postgres / Testcontainers in CI), and E2E tests. |
| **Lint & Format** | ESLint + Prettier (or Biome) | Zero warnings allowed in CI. |
| **MCP (Phase 2)** | Model Context Protocol | Expose domain use cases (`owners_create`, `pets_list`, etc.) as MCP tools. |

## 3. REST API Standards
- Version prefix: `/api/v1/<resource>` (e.g., `/api/v1/owners`, `/api/v1/pets`).
- Standard HTTP status codes: `200`, `201`, `204`, `400` (validation), `401`, `403`, `404`, `409` (business conflict such as appointment overlap or duplicate microchip), `500`.
- Unified JSON error envelope:

      {
        "error": {
          "code": "DOMAIN_CONFLICT",
          "message": "Localized message based on Accept-Language",
          "details": []
        }
      }

- Mandatory pagination on collection endpoints: `?page=1&limit=20` returning `{ data: [], meta: { page, limit, total, totalPages } }`.

## 4. Internationalization (i18n) Architecture (`en` / `es`)
- **Supported locales**: `['es', 'en']` defined centrally in `packages/shared/types/i18n.ts` (`DEFAULT_LOCALE = 'es'`).
- **Frontend**:
  - Locale-aware routing or cookie/user-preference switcher via `next-intl`.
  - Translation catalogs stored in `packages/frontend/messages/en.json` and `packages/frontend/messages/es.json`.
  - CI/Review check: both `en.json` and `es.json` must maintain key parity (no missing translations).
  - Format dates, currencies, and decimals using `Intl` APIs bound to the active locale.
- **Backend**:
  - Parse `Accept-Language` header (fallback to tenant/user default locale, then `es`).
  - Every API error must include a stable `error.code` (English `SCREAMING_SNAKE_CASE`) plus a localized `error.message`.
  - Store domain enum values in English (`ACTIVE`, `CANCELLED`, `DOG`) and translate them at the presentation layer.

## 5. Security & Authentication
- JWT authentication (short-lived Access Token + Refresh Token) carrying `userId`, `tenantId`, `role`, and `locale`.
- Declarative route-level RBAC guards (`ADMIN`, `VET`, `RECEPTIONIST`).
- Never accept `tenantId` from request payloads; derive strictly from authenticated session context.
- Keep secrets strictly in `.env` (never committed; maintain `.env.example`).

## 6. Testing & Quality Gates
A PRD moves to `done` in `specs/index.md` only when all gates pass:
1. **Typecheck**: `pnpm typecheck` passes across all workspaces.
2. **Lint**: `pnpm lint` passes with zero errors/warnings.
3. **Contract & i18n Parity**: `@vetflow/shared` matches `contracts/openapi.yaml`, and `en.json`/`es.json` keys are in sync.
4. **Unit & Integration Tests**: >= 80% coverage on domain services and 100% of PRD endpoints covered.
5. **Frontend Component Tests**: Every User Story UI acceptance criterion tested (including language switching / localized labels where applicable).
6. **E2E Tests**: At least one critical end-to-end journey per PRD in `packages/e2e`.

## 7. CI/CD, Deployment & Git Worktree Conventions
- **CI**: GitHub Actions (`.github/workflows/ci.yml`) triggered on every push and Pull Request (human or agent).
- **Environments**: `dev` (Docker Compose PostgreSQL), `staging` (auto-deploy on merge to `develop` with migrations + `/health` smoke test), `production` (manual promotion after human approval).
- **Observability**: Structured JSON logs (Pino) with `requestId`, `tenantId`, and `locale`; OpenTelemetry-ready.
- **Commits**: Conventional Commits in English (`feat(owners): ...`, `test(pets): ...`, `docs(specs): ...`).
- **Branching per PRD**:
  - `spec/<prd-id>` (analysis & contracts)
  - `feat/<prd-id>-backend` (isolated backend worktree)
  - `feat/<prd-id>-frontend` (isolated frontend worktree)
  - `feat/<prd-id>-integration` (merged integration branch for QA & final PR)
- All feature and spec branches must branch off `develop` and open PRs targeting `develop`. No direct pushes to `develop` or `main`. Only the human owner promotes `develop` into `main` via release PR.
