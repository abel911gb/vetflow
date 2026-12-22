# Feature Intake 003 — Medical Records & Clinical Reports

## Objective
Deliver the third vertical MVP module (`MOD-03`) of VetFlow: creation and management of clinical visit records (`MedicalRecord`) with vitals, diagnosis, and treatment, strict clinical immutability once finalized (`SIGNED`) with authored timestamped addendums (`Addendum`), and a chronological pet clinical timeline, enforcing strict multi-tenant isolation, auditability, and full bilingual UI/API support (`es` / `en`).

## Requirements References
- Functional: `FR-03.1`, `FR-03.2`, `FR-03.3`, `BR-01`, `BR-03`, `BR-04` (with read/reference dependency on `MOD-01` `Pet` `FR-01.2` and optional link to `MOD-02` `Appointment` `FR-02.1`).
- Technical: `specs/technical-requirements.md` (Sections 2, 3, 4, 5, 6).

## Expected Flows in This PRD
1. `VET` (or `ADMIN` where permitted by RBAC) can create and update draft clinical visit records (`MedicalRecord`) linked to an active `Pet` (and optionally to an `Appointment`) within the same clinic (`tenantId`), capturing anamnesis, vitals (`weight`, `temperature`), `Diagnosis`, `Treatment`, and optional internal notes (`FR-03.1`).
2. `RECEPTIONIST` has read-only or restricted visibility aligned with RBAC rules (cannot create or sign clinical diagnoses/prescriptions; verify exact permissions or flag any ambiguity as `OPEN_QUESTION`).
3. Clinical immutability (`FR-03.2`): a draft `MedicalRecord` can be edited until it is finalized (`SIGNED`). Once `SIGNED`, the record cannot be deleted or overwritten (`409 Conflict` with error code `MEDICAL_RECORD_IMMUTABLE`); only timestamped, authored addendums (`Addendum` with `createdBy` and `createdAt` UTC) may be appended.
4. Pet clinical timeline (`FR-03.3`): provide a paginated/chronological clinical timeline endpoint and UI view for a pet displaying all visits, diagnoses, vaccinations, and treatments (ordered chronologically).
5. All UI views (clinical visit form, sign/lock action, addendum composer, pet clinical timeline), `Intl` date/number formatting, form validation copy, and API error messages work seamlessly in both Spanish and English (`es` / `en`). Keep Phase 2 modules (`MOD-04` Inventory, `MOD-05` Invoicing, `MOD-06` Reminders) out of scope.

## Instruction for Analysis Agent (`01-analysis-agent`)
Decompose this intake into `specs/features/003-medical-reports/` producing:
- `prd.md` (filename in English, **body text in Spanish**)
- `user-stories/US-001-*.md` ... `user-stories/US-00N-*.md` (filenames in English, **body text and Given/When/Then criteria in Spanish**)
- `contracts/openapi.yaml` (OpenAPI 3.1 in English)
Update `specs/index.md` and `specs/traceability.md`.
