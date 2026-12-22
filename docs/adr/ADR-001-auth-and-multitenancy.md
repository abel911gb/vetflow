# ADR-001: Authentication, Multi-Tenancy, Refresh Token Rotation & RBAC (`MOD-00`)

- **Status**: Accepted
- **Date**: 2026-12-22
- **Module / PRD**: `000-auth-and-tenants` (`MOD-00`)
- **Affected Workspaces**: `packages/shared`, `packages/backend`, `packages/frontend`, `specs/features/000-auth-and-tenants/`

---

## 1. Context

VetFlow is a multi-tenant, bilingual (`es` / `en`) SaaS management platform for independent veterinary clinics. Downstream modules (`001-owners-and-pets` through `006-reminders`) depend on a single foundational source of truth for:
- Clinic (`Tenant`) provisioning and operational settings (`defaultLocale`, `currency`, `timezone`, `defaultTaxRatePct`).
- Staff (`User`) identity, role-based access control (`ADMIN`, `VET`, `RECEPTIONIST`), and lifecycle management.
- Authenticated session context (`userId`, `tenantId`, `role`, `locale`) carried in JWT tokens.

Before starting parallel backend and frontend implementation, all open architectural questions in `000-auth-and-tenants` and cross-module expectations from `001`–`003` were resolved and formalized in this ADR.

---

## 2. Decisions

### 2.1 Multi-Tenant Isolation (`tenantId` Scoping)
- VetFlow uses a **shared PostgreSQL schema** with a mandatory indexed `tenantId` (`UUID`) on every tenant-scoped domain table (`User`, `RefreshToken`, and all downstream module entities).
- Authenticated endpoints **never** accept `tenantId` from request payloads, query parameters, or path parameters to select a clinic. `tenantId` is derived exclusively from the verified JWT Access Token (`JwtClaims.tenantId`).
- Cross-tenant resource lookups (e.g., requesting a `userId` belonging to another `tenantId`) must return `404 Not Found` (`USER_NOT_FOUND`) rather than `403` to prevent tenant-membership enumeration.
- `Tenant.timezone` must be a valid IANA timezone identifier verified at runtime via `Intl.DateTimeFormat`.

### 2.2 Per-Tenant Email Uniqueness & Multi-Clinic Login Disambiguation
- `User.email` is normalized (`trim().toLowerCase()`) and scoped as **unique per clinic** (`@@unique([tenantId, email])`). A veterinarian or staff member may belong to multiple clinics using the same email address.
- Consequently, `POST /api/v1/tenants/register` does **not** reject an email already registered in another clinic, while `POST /api/v1/users` enforces email uniqueness within the authenticated `tenantId` (`409 Conflict`, `EMAIL_ALREADY_EXISTS`).
- `POST /api/v1/auth/login` accepts `{ email, password, tenantId? }`:
  1. When `tenantId` is provided, authentication evaluates only `(tenantId, email)`.
  2. When `tenantId` is omitted, the backend evaluates the password against all matching accounts for `email`:
     - **0 password matches**: return `401 Unauthorized` (`INVALID_CREDENTIALS`).
     - **Password matches only `INACTIVE` account(s)**: return `401 Unauthorized` (`ACCOUNT_INACTIVE`).
     - **Password matches 1 `ACTIVE` account**: issue session tokens (`200 OK`).
     - **Password matches 2+ `ACTIVE` accounts**: return `409 Conflict` (`TENANT_SELECTION_REQUIRED`) with `tenants: [{ tenantId, name }]` (post-password verification only, preventing unauthenticated email-to-clinic enumeration). The client prompts clinic selection and retries `POST /api/v1/auth/login` with `tenantId`.

### 2.3 Public Self-Service Clinic Onboarding
- `POST /api/v1/tenants/register` is exposed as a public self-service endpoint (`security: []`) creating the `Tenant` and initial `ADMIN` atomically and returning `{ accessToken, refreshToken, expiresInSeconds, user, tenant }` (`201 Created`).
- Backend deployments can toggle public signup via `PUBLIC_REGISTRATION_ENABLED` (default `true`). When disabled (`false`), the endpoint responds `403 Forbidden` (`REGISTRATION_DISABLED`).

### 2.4 JWT Lifecycle, Refresh Token Rotation, Revocation & Cryptography
- **Access Token**: Signed JWT with `15 minutes` TTL (`expiresInSeconds = 900`), carrying claims `{ userId, tenantId, role, locale }`. Validated via `Authorization: Bearer <accessToken>` (`BearerAuth` security scheme across `MOD-00`–`MOD-06`).
- **Refresh Token**: High-entropy token with `7 days` TTL (`604800` seconds). Persisted in the `RefreshToken` table as a **SHA-256 hash** (`tokenHash`, never plaintext) with `tenantId`, `userId`, `expiresAt`, and `revokedAt`.
- **Single-Use Rotation (`/api/v1/auth/refresh`)**: Rotating a valid refresh token marks the previous record as revoked (`revokedAt = now()`) and issues a fresh `{ accessToken, refreshToken, expiresInSeconds }` pair. Any attempt to reuse a revoked or expired token fails with `401 Unauthorized` (`INVALID_REFRESH_TOKEN`).
- **Revocation (`/api/v1/auth/logout` & lifecycle hooks)**:
  - `POST /api/v1/auth/logout` (`BearerAuth`): if `refreshToken` is provided in the body, revokes that specific token (when owned by the authenticated `userId`/`tenantId`); if omitted, revokes all active `RefreshToken` rows for the authenticated user. Returns `204 No Content`.
  - Soft-deactivating a user (`DELETE /api/v1/users/{userId}`) or changing password (`PATCH /api/v1/auth/me/password`) immediately revokes all active `RefreshToken` rows for that user.
- **Passwords**: Hashed exclusively with **`argon2id`**. Minimum policy: `8..128` characters containing at least one ASCII letter (`[A-Za-z]`) and one digit (`[0-9]`). Self-service password change is provided at `PATCH /api/v1/auth/me/password` (`204 No Content`).

### 2.5 Frontend Session Storage (Next.js App Router BFF Pattern)
- The Fastify API remains stateless and transport-agnostic via `BearerAuth`.
- In `packages/frontend` (Next.js App Router), tokens must **never** be stored in `localStorage` or `sessionStorage`. Session tokens are held in **`HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies** managed by Next.js BFF Route Handlers / Server Actions, which transparently execute `/auth/refresh` on `401` and forward `Authorization: Bearer <accessToken>` to Fastify.

### 2.6 RBAC, Staff Read Access & Last Active `ADMIN` Protection
- Roles are `UserRole = 'ADMIN' | 'VET' | 'RECEPTIONIST'`.
- **Administrative mutations** (`PATCH /api/v1/tenant`, `POST /api/v1/users`, `PATCH /api/v1/users/{userId}`, `DELETE /api/v1/users/{userId}`) require `role === 'ADMIN'` (`403 Forbidden`, `FORBIDDEN` otherwise).
- **Staff directory reads** (`GET /api/v1/users`, `GET /api/v1/users/{userId}`) are permitted for all authenticated staff roles (`ADMIN`, `VET`, `RECEPTIONIST`) within the same `tenantId`, returning `User` without `passwordHash`. This enables veterinarian selectors (`?role=VET&status=ACTIVE`) in `MOD-02` and `MOD-03` without duplicating endpoints.
- **Self-profile edits** (`PATCH /api/v1/auth/me`) allow only `{ firstName?, lastName?, locale? }` (`additionalProperties: false` / `.strict()`), rejecting privilege escalation attempts (`role`, `status`, `tenantId`) with `400 VALIDATION_ERROR`.
- **Last active `ADMIN` invariant**: Deactivating (`DELETE /users/{userId}` or `PATCH` with `status: 'INACTIVE'`) or demoting (`PATCH` changing `role` from `ADMIN`) the sole remaining `ACTIVE` `ADMIN` in a tenant is rejected with `409 Conflict` (`LAST_ADMIN_CANNOT_BE_DISABLED`).
- **Soft deactivation & reactivation**: `DELETE /api/v1/users/{userId}` sets `status = 'INACTIVE'`, `deletedAt = now()`, `updatedBy = currentUserId`, and revokes active sessions (`204 No Content`). An `ADMIN` may reactivate the user via `PATCH /api/v1/users/{userId}` with `{ status: 'ACTIVE' }`, clearing `deletedAt = null`.

---

## 3. Consequences

1. **Contract-First Alignment Across `MOD-00`–`MOD-06`**:
   - `@vetflow/shared` exports all `MOD-00` Zod schemas, error codes (`AUTH_ERROR_CODES`), constants (`USER_ROLES`, `USER_STATUSES`, `AUTH_TOKEN_TTL`), `JwtClaims`, `UserSummary` (structurally compatible with `VeterinarianSummary` in `MOD-02`/`MOD-03`), and `TenantOption`.
   - Resolves `OPEN_QUESTION-01` in `001-owners-and-pets`, `002-scheduling-and-appointments`, and `003-medical-reports` regarding `Tenant`, `User`, `timezone`, and JWT `BearerAuth`.
2. **Database Schema Requirements for Backend Implementation**:
   - Prisma schema must define `Tenant`, `User` (with `@@unique([tenantId, email])` and `@@index([tenantId])`), and `RefreshToken` (with `@@index([tenantId, userId])` and `@@index([tokenHash])`).
3. **Security Trade-offs**:
   - Evaluating password hashes across multiple accounts during multi-clinic login without `tenantId` introduces bounded work proportional to the number of clinics a single email belongs to (typically 1–5) while avoiding unauthenticated clinic-membership leakage.
