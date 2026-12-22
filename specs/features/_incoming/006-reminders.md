# Feature Intake 006 — Automated Reminders & Delivery Tracking

## Objective
Deliver the Phase 2 Reminders module (`MOD-06`) of VetFlow: scheduling automated or staff-managed reminders (`Reminder`) for vaccinations, deworming, clinical follow-ups, and upcoming appointments across `EMAIL`, `WHATSAPP`, and `SMS` channels, with delivery status tracking (`PENDING` -> `SENT` | `FAILED` | `CANCELLED`), retry auditability, and message rendering in the owner's preferred locale (`es` | `en`), enforcing strict multi-tenant isolation and full bilingual UI/API support.

## Requirements References
- Functional: `FR-06.1`, `FR-06.2`, `BR-01`, `BR-03`, `BR-04` (with cross-module read/reference dependencies on `MOD-01` `Owner` / `preferredLocale` and `Pet`, and optional links to `MOD-02` `Appointment` or `MOD-03` `MedicalRecord`).
- Technical: `specs/technical-requirements.md` (Sections 2, 3, 4, 5, 6).

## Expected Flows in This PRD
1. `RECEPTIONIST`, `VET`, or `ADMIN` can schedule, list (paginated, filterable by status, channel, type, target date range, owner, or pet), view, and cancel reminders (`Reminder`) for vaccinations, deworming, follow-ups, or upcoming appointments with `targetDate` (UTC), delivery `channel` (`EMAIL`, `WHATSAPP`, `SMS`), linked active `Owner` and `Pet` (and optional `Appointment` or `MedicalRecord`) within the same clinic (`tenantId`) (`FR-06.1`). Clarify RBAC permissions for manual dispatch/retry vs automatic scheduler (or flag any ambiguity as `OPEN_QUESTION`).
2. Delivery tracking & retry auditability (`FR-06.2`): enforce allowed lifecycle transitions `PENDING` -> `SENT` | `FAILED` | `CANCELLED` (and retry flow from `FAILED` back to `PENDING` or `SENT` with retry counter, failure reason, and `ReminderDeliveryAttempt` / audit log entries recording actor/worker and UTC timestamps). Terminal states `SENT` and `CANCELLED` cannot be mutated back to `PENDING` (`409 Conflict` with error code `INVALID_REMINDER_TRANSITION`).
3. Localized message rendering (`FR-06.2`, `BR-04`): reminder content/templates render strictly in the target owner's `preferredLocale` (`es` | `en`, falling back to `DEFAULT_LOCALE = 'es'` if unset) and validate required contact info for the chosen channel (e.g., `email` for `EMAIL`, `phone` for `WHATSAPP` / `SMS`).
4. All UI views (reminders list & filters, schedule/edit reminder form, localized message preview, delivery/retry history, cancel action), `Intl` date/time formatting, form validation copy, and API error messages work seamlessly in both Spanish and English (`es` / `en`). Keep unrelated billing/inventory mutations out of scope.

## Instruction for Analysis Agent (`01-analysis-agent`)
Decompose this intake into `specs/features/006-reminders/` producing:
- `prd.md` (filename in English, **body text in Spanish**)
- `user-stories/US-001-*.md` ... `user-stories/US-00N-*.md` (filenames in English, **body text and Given/When/Then criteria in Spanish**)
- `contracts/openapi.yaml` (OpenAPI 3.1 in English)
Update `specs/index.md` and `specs/traceability.md`.
