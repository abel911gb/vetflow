# Feature Intake 000 — Auth, Tenants, Staff & Clinic Configuration

## Objective
Deliver the foundational Auth, Multi-Tenancy, Staff, and Clinic Configuration module (`MOD-00`) of VetFlow: clinic (`Tenant`) onboarding and operational settings (`currency`, `timezone`, `defaultTaxRatePct`, `defaultLocale`), JWT authentication (`Access Token` + `Refresh Token` carrying `userId`, `tenantId`, `role`, `locale`) with `/me` session management, staff (`User`) CRUD with RBAC role assignment (`ADMIN`, `VET`, `RECEPTIONIST`) and soft deactivation, and the authenticated bilingual App Shell (`es` / `en`) required as a prerequisite by `MOD-01` through `MOD-06`.

## Requirements References
- Functional: `FR-00.1`, `FR-00.2`, `FR-00.3`, `FR-00.4`, `BR-01`, `BR-02`, `BR-03`, `BR-04`.
- Technical: `specs/technical-requirements.md` (Sections 2, 3, 4, 5, 6).

## Expected Flows in This PRD
1. Clinic onboarding & configuration (`FR-00.1`): create/bootstrap a clinic (`Tenant`) with an initial `ADMIN` user, and allow `ADMIN` to inspect and update clinic configuration (`name`, `defaultLocale`: `es` | `en`, `currency`, `timezone` IANA, `defaultTaxRatePct`) consumed by downstream modules (`MOD-02`, `MOD-04`, `MOD-05`). Clarify whether self-service public clinic signup is enabled or seeded/admin-provisioned (flag as `OPEN_QUESTION` if needed).
2. Authentication & session lifecycle (`FR-00.2`): `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`, and `PATCH /api/v1/auth/me` (including user `locale` preference). Passwords must be securely hashed, invalid credentials return localized `401` (`INVALID_CREDENTIALS`), and JWT claims strictly populate `userId`, `tenantId`, `role`, and `locale` (never trusting client-supplied `tenantId`).
3. Staff & RBAC management (`FR-00.3`): `ADMIN` can create, list (paginated, filterable by `role` and `status`), view, update, and deactivate/reactivate staff accounts (`User`) within the same `tenantId`, preventing deactivation or demotion of the last active `ADMIN` (`409 Conflict`, e.g., `LAST_ADMIN_CANNOT_BE_DISABLED`). Authorized staff (`ADMIN`, `RECEPTIONIST`, `VET`) can query active staff (e.g., `role=VET`) so `MOD-02` and `MOD-03` can populate veterinarian selectors. Clarify email uniqueness scope (global vs per-tenant login) as `OPEN_QUESTION`.
4. Authenticated App Shell & route protection (`FR-00.4`): provide `/login` (and clinic onboarding view if public), protected App Shell layout in Next.js (App Router) with sidebar/header navigation across modules, session refresh / `401` handling, clinic settings page (`ADMIN`), staff management views (`ADMIN`), and seamless runtime `es`/`en` switching (`LanguageSwitcher`) with zero hardcoded copy. Keep `MOD-01`..`MOD-06` domain entities/endpoints out of scope.

## Instruction for Analysis Agent (`01-analysis-agent`)
Decompose this intake into `specs/features/000-auth-and-tenants/` producing:
- `prd.md` (filename in English, **body text in Spanish**)
- `user-stories/US-001-*.md` ... `user-stories/US-00N-*.md` (filenames in English, **body text and Given/When/Then criteria in Spanish**)
- `contracts/openapi.yaml` (OpenAPI 3.1 in English)
Update `specs/index.md` and `specs/traceability.md`.
