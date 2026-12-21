# Feature Intake 001 — Owners & Pets Management

## Objective
Deliver the first vertical MVP module (`MOD-01`) of VetFlow: creation, paginated listing, unified search, update, and soft-deletion of pet owners (`Owner`) and their pets (`Pet`), enforcing strict multi-tenant isolation and full bilingual UI/API support (`es` / `en`).

## Requirements References
- Functional: `FR-01.1`, `FR-01.2`, `FR-01.3`, `FR-01.4`, `BR-01`, `BR-02`, `BR-03`, `BR-04`.
- Technical: `specs/technical-requirements.md` (Sections 2, 3, 4, 5, 6).

## Expected Flows in This PRD
1. `RECEPTIONIST`, `VET`, or `ADMIN` can create, list (paginated), search, update, and soft-delete an owner (including the owner's `preferredLocale`: `es` | `en`).
2. From an owner's profile (or by selecting an owner), staff can register and manage one or multiple pets linked to that owner.
3. Microchip numbers must be unique per clinic (`tenantId`) when provided (`409 Conflict` with error code `MICROCHIP_ALREADY_EXISTS`).
4. Unified search locates owners or pets by pet name, microchip, owner name, or phone number.
5. All UI views, form validation messages, and API error messages work seamlessly in both Spanish and English with a language switcher.

## Instruction for Analysis Agent (`01-analysis-agent`)
Decompose this intake into `specs/features/001-owners-and-pets/` producing:
- `prd.md` (filename in English, **body text in Spanish**)
- `user-stories/US-001-*.md` ... `user-stories/US-00N-*.md` (filenames in English, **body text and Given/When/Then criteria in Spanish**)
- `contracts/openapi.yaml` (OpenAPI 3.1 in English)
Update `specs/index.md` and `specs/traceability.md`.
