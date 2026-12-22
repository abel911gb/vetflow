# Feature Intake 005 — Invoicing & Automatic Stock Deduction

## Objective
Deliver the Phase 2 Invoicing module (`MOD-05`) of VetFlow: draft and issued invoice management (`Invoice` / `InvoiceLine`) tied to an owner and optionally an appointment or clinical visit combining services and inventory items, automatic `OUT` stock movement deduction upon issuing, and strict state-machine immutability for `PAID` and `VOID` invoices, enforcing strict multi-tenant isolation, auditability, and full bilingual UI/API support (`es` / `en`).

## Requirements References
- Functional: `FR-05.1`, `FR-05.2`, `FR-05.3`, `BR-01`, `BR-03`, `BR-04` (with cross-module dependencies on `MOD-01` `Owner` `FR-01.1`, optional `MOD-02` `Appointment` `FR-02.1` / `MOD-03` `MedicalRecord` `FR-03.1`, and `MOD-04` `Product` / `StockMovement` `FR-04.1`, `FR-04.2`).
- Technical: `specs/technical-requirements.md` (Sections 2, 3, 4, 5, 6).

## Expected Flows in This PRD
1. `ADMIN` or `RECEPTIONIST` can create, list (paginated, filterable by status, owner, or date range), view, and update `DRAFT` invoices (`Invoice` with `InvoiceLine` items) linked to an active `Owner` (and optionally an `Appointment` or `MedicalRecord`) within the same clinic (`tenantId`), combining service lines and `MOD-04` inventory `Product` lines (`FR-05.1`). Clarify `VOID` and `VET` visibility permissions (or flag any ambiguity as `OPEN_QUESTION`).
2. Automatic stock deduction (`FR-05.2`): transitioning an invoice from `DRAFT` to `ISSUED` atomically validates stock availability and records audited `OUT` `StockMovement` entries (`MOD-04`) for every inventory product line (rejecting with `409 Conflict` / `INSUFFICIENT_STOCK` if any product lacks sufficient stock, without leaving partial mutations).
3. Invoice lifecycle & immutability (`FR-05.3`): enforce allowed transitions `DRAFT` -> `ISSUED` -> `PAID` | `VOID` (clarify whether `DRAFT` -> `VOID` or cancellation of drafts is permitted, or flag as `OPEN_QUESTION`). Once `PAID` or `VOID`, invoices are immutable (`409 Conflict` with error code `INVOICE_IMMUTABLE`); edits and invalid transitions are rejected, and all transitions record actor (`updatedBy`) and UTC timestamps (`BR-03`).
4. All UI views (invoice list, draft composer combining services and inventory products, invoice detail, issue/pay/void actions), `Intl` currency/number/date formatting, form validation copy, and API error messages work seamlessly in both Spanish and English (`es` / `en`). Keep `MOD-06` (Reminders) out of scope.

## Instruction for Analysis Agent (`01-analysis-agent`)
Decompose this intake into `specs/features/005-invoicing/` producing:
- `prd.md` (filename in English, **body text in Spanish**)
- `user-stories/US-001-*.md` ... `user-stories/US-00N-*.md` (filenames in English, **body text and Given/When/Then criteria in Spanish**)
- `contracts/openapi.yaml` (OpenAPI 3.1 in English)
Update `specs/index.md` and `specs/traceability.md`.
