# Functional Requirements — VetFlow

> **Primary guide for the Analysis Agent (`01-analysis-agent`).**
> Every generated PRD, User Story (`US-*`), and acceptance criterion must trace back to the `FR-*` and `BR-*` codes defined below.
> **Language rule**: Keep filenames and identifiers in English, but write the narrative text and acceptance criteria of every generated `prd.md` and `user-stories/US-*.md` in **Spanish**.

## 1. Product Vision
**VetFlow** is a multi-tenant, bilingual (`en` / `es`) SaaS management platform for independent veterinary clinics (1 to 15 staff members). It centralizes pet owners, pets, appointment scheduling, medical records, inventory, invoicing, and automated reminders.

## 2. Actors & Roles (RBAC)
| Role | Description | Core Permissions |
| :--- | :--- | :--- |
| `ADMIN` | Clinic owner / tenant administrator | Clinic configuration, user & role management, inventory, invoicing, reporting, full access. |
| `VET` | Veterinarian | Manage own/clinic appointments, create/sign medical records and prescriptions, view owners and pets. |
| `RECEPTIONIST` | Front-desk / assistant | Create and update owners/pets, schedule/cancel appointments, basic billing, manage reminders. |

## 3. Modules & Functional Requirements

### Module 0: Auth, Tenants, Staff & Clinic Configuration (`MOD-00`) — **Foundation / MVP Prerequisite**
- **FR-00.1 Clinic Onboarding & Configuration (`Tenant`)**: Register a clinic (`Tenant`) with an initial `ADMIN` user, and allow `ADMIN` to read and update clinic settings (`name`, `defaultLocale`: `es` | `en`, `currency`, `timezone`, `defaultTaxRatePct`).
- **FR-00.2 Authentication & Session Lifecycle (`Auth`)**: Authenticate staff with credentials to issue a short-lived JWT Access Token and Refresh Token carrying `userId`, `tenantId`, `role`, and `locale`, plus token refresh, logout/session revocation, and current session profile (`/me`) with runtime locale preference updates.
- **FR-00.3 Staff & Role Management (`User`)**: `ADMIN` can create, list (paginated and filterable by `role` and active status), update profile/role (`ADMIN`, `VET`, `RECEPTIONIST`), and deactivate/reactivate staff users within the same tenant, protecting against deactivating or demoting the last active `ADMIN`. Authorized staff can query active staff (e.g., `VET`) for clinical/appointment assignment.
- **FR-00.4 Authenticated App Shell & Route Protection**: Provide bilingual (`es` / `en`) login/onboarding views, authenticated navigation shell across VetFlow modules, role-aware navigation/guards, and transparent session refresh / `401` redirect handling.

### Module 1: Owners & Pets (`MOD-01`) — **MVP Priority**
- **FR-01.1 Owner Management (`Owner`)**: Create, search, list (paginated), update, and soft-delete owners with first name, last name, phone, email, national ID, address, and preferred language (`es` | `en`).
- **FR-01.2 Pet Management (`Pet`)**: An owner may have one or multiple pets. Track name, species, breed, sex, estimated birth date, weight, color, microchip number (unique per tenant when provided), and status (`ACTIVE`, `DECEASED`, `INACTIVE`).
- **FR-01.3 Mandatory Ownership**: Every pet must belong to at least one active owner within the same tenant.
- **FR-01.4 Unified Search**: Fast search across pet name, microchip number, owner full name, and phone number.

### Module 2: Scheduling & Appointments (`MOD-02`) — **MVP Priority**
- **FR-02.1 Appointment Booking (`Appointment`)**: Schedule an appointment with owner, pet, veterinarian, start datetime, duration, reason, and notes.
- **FR-02.2 Ownership Validation**: When creating or updating an appointment, the selected pet **must belong** to the selected owner.
- **FR-02.3 Overlap Prevention**: A veterinarian cannot have two overlapping active appointments in the same time range.
- **FR-02.4 Appointment Lifecycle**: Allowed states: `SCHEDULED` -> `CONFIRMED` -> `IN_PROGRESS` -> `COMPLETED` | `CANCELLED` | `NO_SHOW`. Transitions from `CANCELLED` to `COMPLETED` are forbidden.
- **FR-02.5 Rescheduling & Cancellation**: Capture cancellation reason and retain change history.

### Module 3: Medical Records (`MOD-03`) — **MVP Priority**
- **FR-03.1 Clinical Visit Record (`MedicalRecord`)**: Linked to a pet and optionally to an appointment. Includes anamnesis, vitals (weight, temperature), diagnosis (`Diagnosis`), treatment (`Treatment`), and internal notes.
- **FR-03.2 Clinical Immutability**: Once a medical record is finalized (`SIGNED`), it cannot be deleted or overwritten; only timestamped, authored addendums may be appended.
- **FR-03.3 Pet Clinical Timeline**: Chronological timeline displaying all visits, vaccinations, and treatments for a pet.

### Module 4: Inventory (`MOD-04`) — **Phase 2**
- **FR-04.1 Product Catalog (`Product`)**: Medications, vaccines, food, and consumables with SKU, unit, sale price, current stock, and minimum stock threshold.
- **FR-04.2 Stock Movements (`StockMovement`)**: Audited `IN`, `OUT`, and `ADJUSTMENT` records with actor, timestamp, and reason. Stock levels can never change without a movement record.
- **FR-04.3 Low-Stock Alerts**: Query products where current stock is less than or equal to minimum threshold.

### Module 5: Invoicing (`MOD-05`) — **Phase 2**
- **FR-05.1 Invoice Generation (`Invoice` / `InvoiceLine`)**: Issue invoices tied to an owner (and optionally an appointment/visit) combining services and inventory items.
- **FR-05.2 Automatic Stock Deduction**: Transitioning an invoice to `ISSUED` automatically logs `OUT` stock movements for product lines.
- **FR-05.3 Invoice States**: `DRAFT` -> `ISSUED` -> `PAID` | `VOID`. `PAID` and `VOID` invoices are immutable.

### Module 6: Reminders (`MOD-06`) — **Phase 2**
- **FR-06.1 Reminder Scheduling (`Reminder`)**: Schedule reminders for vaccinations, deworming, follow-ups, or upcoming appointments with target date and channel (`EMAIL`, `WHATSAPP`, `SMS`).
- **FR-06.2 Delivery Tracking**: States `PENDING` -> `SENT` | `FAILED` | `CANCELLED`, with retry auditability and message rendering in the owner's preferred locale (`es` | `en`).

## 4. Cross-Cutting Business Rules
- **BR-01 Multi-Tenant Isolation**: Clinics can never read or mutate data belonging to another tenant.
- **BR-02 Soft Delete**: Owners, pets, and products with historical records are archived/deactivated instead of hard-deleted.
- **BR-03 Audit Trail**: Critical creations and state transitions record `createdBy`, `updatedBy`, and UTC timestamps.
- **BR-04 Multilingual Support (`es` / `en`)**: Users can switch the application language seamlessly between Spanish and English at runtime; dates, numbers, validation errors, UI labels, and client reminders adapt to the active/preferred locale.

## 5. Instructions for the Analysis Agent
When decomposing a file from `specs/features/_incoming/` into a PRD and User Stories:
1. Always reference applicable `FR-*` and `BR-*` codes (including `BR-04` for every UI/API story).
2. Split each PRD into atomic User Stories deliverable in small PRs (1–3 endpoints or 1 core UI view per story).
3. Write the **filenames in English** (`prd.md`, `user-stories/US-001-create-owner.md`), and write the **body text and Given/When/Then acceptance criteria in Spanish**.
4. Include at least **3 verifiable acceptance criteria** per User Story (happy path, business validation, error/edge case).
5. Do not pull Phase 2 requirements into MVP PRDs unless an explicit dependency is documented.
