# Feature Intake 004 — Inventory & Stock Control

## Objective
Deliver the Phase 2 Inventory module (`MOD-04`) of VetFlow: product catalog management (`Product`) with soft-delete archival, audited stock movements (`StockMovement`) as the sole mechanism to mutate inventory levels, and low-stock alert queries, enforcing strict multi-tenant isolation, auditability, and full bilingual UI/API support (`es` / `en`).

## Requirements References
- Functional: `FR-04.1`, `FR-04.2`, `FR-04.3`, `BR-01`, `BR-02`, `BR-03`, `BR-04`.
- Technical: `specs/technical-requirements.md` (Sections 2, 3, 4, 5, 6).

## Expected Flows in This PRD
1. `ADMIN` can create, list (paginated, filterable by category, status, or search term), view, update, and archive/soft-delete products (`Product`) across categories (`MEDICATION`, `VACCINE`, `FOOD`, `CONSUMABLE`) with unique `sku` per clinic (`tenantId`, returning `409 Conflict` with error code `SKU_ALREADY_EXISTS`), unit, sale price, current stock, and minimum stock threshold (`FR-04.1`, `BR-02`). Clarify read access for `VET` and `RECEPTIONIST` (or flag any ambiguity as `OPEN_QUESTION`).
2. Audited stock movements (`FR-04.2`): record `IN`, `OUT`, and `ADJUSTMENT` movements (`StockMovement`) capturing actor (`createdBy`), UTC timestamp, quantity/delta, and mandatory `reason`. `currentStock` on a `Product` can never be mutated directly via product update endpoints without an associated `StockMovement` record; prevent resulting stock below zero (`409 Conflict`, e.g., `INSUFFICIENT_STOCK`).
3. Low-stock alerts (`FR-04.3`): provide a paginated query endpoint and UI alert view returning active products where `currentStock <= minStockThreshold`.
4. All UI views (product catalog list & detail, product form, stock movement drawer/history, low-stock alerts panel), `Intl` currency/number/date formatting, form validation copy, and API error messages work seamlessly in both Spanish and English (`es` / `en`). Keep `MOD-05` (Invoicing) and `MOD-06` (Reminders) out of scope.

## Instruction for Analysis Agent (`01-analysis-agent`)
Decompose this intake into `specs/features/004-inventory/` producing:
- `prd.md` (filename in English, **body text in Spanish**)
- `user-stories/US-001-*.md` ... `user-stories/US-00N-*.md` (filenames in English, **body text and Given/When/Then criteria in Spanish**)
- `contracts/openapi.yaml` (OpenAPI 3.1 in English)
Update `specs/index.md` and `specs/traceability.md`.
