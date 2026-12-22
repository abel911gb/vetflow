# Feature Intake 002 — Scheduling & Appointments

## Objective
Deliver the second vertical MVP module (`MOD-02`) of VetFlow: appointment booking, paginated schedule listing and filtering, pet-to-owner ownership validation, veterinarian time-slot overlap prevention, lifecycle state transitions, rescheduling, and cancellation with change history, enforcing strict multi-tenant isolation, auditability, and full bilingual UI/API support (`es` / `en`).

## Requirements References
- Functional: `FR-02.1`, `FR-02.2`, `FR-02.3`, `FR-02.4`, `FR-02.5`, `BR-01`, `BR-03`, `BR-04` (with read/reference dependency on `MOD-01` `Owner` and `Pet` entities: `FR-01.1`, `FR-01.2`, `FR-01.3`).
- Technical: `specs/technical-requirements.md` (Sections 2, 3, 4, 5, 6).

## Expected Flows in This PRD
1. `RECEPTIONIST`, `VET`, or `ADMIN` can schedule, list (paginated, filterable by date range, veterinarian, status, owner, or pet), and view appointments (`Appointment`) with `ownerId`, `petId`, `veterinarianId`, start datetime (`startAt`), duration (`durationMinutes`), `reason`, and optional `notes`.
2. Ownership validation (`FR-02.2`): when creating or updating an appointment, the selected `Pet` must belong to the selected `Owner` and both must be active within the same clinic (`tenantId`); mismatches are rejected with a clear error code (e.g., `PET_OWNER_MISMATCH`).
3. Overlap prevention (`FR-02.3`): a veterinarian cannot have two overlapping active appointments in the same time range `[startAt, endAt)` within the same tenant (`409 Conflict` with error code `APPOINTMENT_OVERLAP`).
4. Appointment lifecycle (`FR-02.4`): enforce allowed status transitions (`SCHEDULED` -> `CONFIRMED` -> `IN_PROGRESS` -> `COMPLETED` | `CANCELLED` | `NO_SHOW`), strictly forbidding invalid transitions such as `CANCELLED` -> `COMPLETED` (`409 Conflict` with error code `INVALID_APPOINTMENT_TRANSITION`).
5. Rescheduling & cancellation (`FR-02.5`): support rescheduling date/time, duration, or veterinarian (re-running ownership and overlap checks), require a cancellation reason when cancelling an appointment, and retain an auditable change history (`createdBy`, `updatedBy`, timestamps, and transition/reschedule entries).
6. All UI views (schedule list/calendar view, booking/reschedule form, status & cancellation actions, change history), date/time formatting via `Intl`, validation copy, and API error messages work seamlessly in both Spanish and English (`es` / `en`). Keep `MOD-03` (Medical Records) and Phase 2 modules (`MOD-04`, `MOD-05`, `MOD-06`) out of scope.

## Instruction for Analysis Agent (`01-analysis-agent`)
Decompose this intake into `specs/features/002-scheduling-and-appointments/` producing:
- `prd.md` (filename in English, **body text in Spanish**)
- `user-stories/US-001-*.md` ... `user-stories/US-00N-*.md` (filenames in English, **body text and Given/When/Then criteria in Spanish**)
- `contracts/openapi.yaml` (OpenAPI 3.1 in English)
Update `specs/index.md` and `specs/traceability.md`.
