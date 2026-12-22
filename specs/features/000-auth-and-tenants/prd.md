# PRD-000: Autenticación, Tenants, Personal y Configuración de Clínica (`MOD-00`)

- **ID**: `000-auth-and-tenants`
- **Módulo**: `MOD-00` (Base Fundacional / Prerequisito MVP)
- **Estado**: `ready`
- **Contrato asociado**: [`contracts/openapi.yaml`](./contracts/openapi.yaml)
- **Intake de origen**: [`specs/features/_incoming/000-auth-and-tenants.md`](../_incoming/000-auth-and-tenants.md)

---

## 1. Objetivo

Entregar el módulo fundacional de **VetFlow** (`MOD-00`), prerequisito técnico y de seguridad para `MOD-01` a `MOD-06`: alta y configuración operativa de la clínica (`Tenant`: `defaultLocale`, `currency`, `timezone`, `defaultTaxRatePct`); ciclo completo de autenticación JWT (`Access Token` + `Refresh Token` con `userId`, `tenantId`, `role` y `locale`), refresco, cierre de sesión y perfil `/me`; gestión de personal (`User`) con roles RBAC (`ADMIN`, `VET`, `RECEPTIONIST`) y desactivación lógica protegiendo al último `ADMIN` activo; y el App Shell autenticado bilingüe (`es` / `en`) con protección de rutas en Next.js (App Router).

---

## 2. Alcance

### Incluido (In Scope)
- Registro/onboarding inicial de clínica (`Tenant`) junto con su primer usuario `ADMIN` (`POST /api/v1/tenants/register`, habilitado como registro público self-service y controlado en backend por `PUBLIC_REGISTRATION_ENABLED=true`), y consulta/actualización de configuración operativa de la clínica (`name`, `defaultLocale`, `currency`, `timezone`, `defaultTaxRatePct`) (`FR-00.1`).
- Autenticación con credenciales (`POST /api/v1/auth/login` con desambiguación opcional por `tenantId` cuando un email pertenece a múltiples clínicas), rotación de sesión (`POST /api/v1/auth/refresh`), revocación/cierre de sesión (`POST /api/v1/auth/logout`), cambio de contraseña propia (`PATCH /api/v1/auth/me/password`) y consulta/edición de sesión actual (`GET/PATCH /api/v1/auth/me` con preferencia de idioma `locale`) (`FR-00.2`).
- Gestión de personal (`User`) dentro del mismo `tenantId`: alta por `ADMIN`, listado paginado y filtrable por `role` y `status` (accesible a `ADMIN`, `VET` y `RECEPTIONIST` para poblar selectores clínicos en `MOD-02`/`MOD-03`), consulta de detalle, actualización de perfil/rol/estado (incluida reactivación) y desactivación lógica protegiendo al último `ADMIN` activo (`409 Conflict`, `LAST_ADMIN_CANNOT_BE_DISABLED`) (`FR-00.3`, `BR-02`).
- Vistas de interfaz en Next.js (App Router): `/login` y `/register`, gestión de sesión mediante patrón BFF con cookies `HttpOnly`, App Shell protegido con navegación lateral/cabecera sensible al rol (`ADMIN`, `VET`, `RECEPTIONIST`), manejo transparente de refresco / redirección ante `401`, páginas de configuración de clínica y gestión de personal (`ADMIN`), y cambio dinámico de idioma mediante `LanguageSwitcher` (`FR-00.4`, `BR-04`).

### Excluido (Out of Scope)
- Entidades y endpoints propios de `MOD-01` (Propietarios y Mascotas), `MOD-02` (Citas), `MOD-03` (Historias Clínicas), `MOD-04` (Inventario), `MOD-05` (Facturación) y `MOD-06` (Recordatorios).
- Inicio de sesión social (OAuth/SSO), autenticación multifactor (MFA/2FA), recuperación de contraseña por email (hasta integrar proveedor de correo) o facturación de suscripciones SaaS de VetFlow.
- Implementación de código de aplicación dentro de `packages/` en esta fase de especificación.

### Infraestructura base existente en `packages/`
Durante la inspección de `packages/` se confirmó que la base técnica ya cuenta con:
- `packages/shared`: `SUPPORTED_LOCALES` (`['es', 'en']`), `DEFAULT_LOCALE = 'es'`, `PaginationQuerySchema`, `PaginationMetaSchema`, `createPaginatedResponseSchema` y `ApiErrorEnvelopeSchema`.
- `packages/backend`: `resolveLocale` para `Accept-Language`, logger estructurado (Pino) con `requestId` y `locale`, manejador estándar de errores y `GET /api/v1/health`. `packages/backend/prisma/schema.prisma` aún no define modelos de dominio (`Tenant`, `User`, `RefreshToken`).
- `packages/frontend`: `next-intl` configurado con `messages/es.json` y `messages/en.json` (namespace `common`), `LanguageSwitcher` y cookie `vetflow_locale`.

---

## 3. Referencias (`FR-*` / `BR-*`)

| Código | Descripción de trazabilidad |
| :--- | :--- |
| `FR-00.1` | Alta y configuración de clínica (`Tenant`): registrar clínica con `ADMIN` inicial y leer/actualizar `name`, `defaultLocale`, `currency`, `timezone` y `defaultTaxRatePct`. |
| `FR-00.2` | Autenticación y ciclo de sesión (`Auth`): login con emisión de Access Token + Refresh Token JWT (`userId`, `tenantId`, `role`, `locale`), refresh, logout/revocación y `/me` con actualización de idioma. |
| `FR-00.3` | Gestión de personal y roles (`User`): crear, listar (paginado, filtrable por `role` y estado), actualizar rol/perfil y desactivar/reactivar dentro del tenant; impedir desactivar o degradar al último `ADMIN` activo; consulta de personal activo (p. ej. `VET`) para módulos clínicos. |
| `FR-00.4` | App Shell autenticado y protección de rutas: vistas bilingües de login/onboarding, layout protegido con navegación por rol y refresco transparente / redirección `401`. |
| `BR-01` | Aislamiento multi-tenant estricto: `tenantId` se deriva únicamente del JWT autenticado (nunca del payload del cliente). |
| `BR-02` | Borrado lógico (`Soft Delete`): desactivación de usuarios mediante `status = INACTIVE` y `deletedAt` conservando trazabilidad de auditoría en el sistema. |
| `BR-03` | Trazabilidad y auditoría: `createdBy`, `updatedBy` y marcas UTC (`createdAt`, `updatedAt`, `deletedAt`, `revokedAt`). |
| `BR-04` | Soporte multilenguaje (`es` / `en`): cambio de idioma en tiempo real, errores API vía `Accept-Language`, sincronización de `User.locale` / `Tenant.defaultLocale` y paridad estricta en `es.json` / `en.json`. |

---

## 4. Modelo de datos conceptual

### Entidad `Tenant`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único de la clínica generado por el servidor. |
| `name` | String (1..150) | Sí | Nombre comercial de la clínica veterinaria. |
| `defaultLocale` | Enum (`es` \| `en`) | Sí | Idioma predeterminado de la clínica (por defecto `'es'`). |
| `currency` | String (3 chars ISO-4217) | Sí | Moneda de facturación/catálogo (p. ej. `EUR`, `USD`, `MXN`). |
| `timezone` | String (IANA, <=64) | Sí | Zona horaria IANA válida de la clínica (p. ej. `Europe/Madrid`, `UTC`), validada mediante `Intl.DateTimeFormat`. |
| `defaultTaxRatePct` | Decimal (0..100) | Sí | Tasa de impuesto predeterminada consumida por `MOD-05` (por defecto `0`). |
| `createdAt` | DateTime (UTC) | Sí | Fecha/hora de creación. |
| `updatedAt` | DateTime (UTC) | Sí | Fecha/hora de última actualización. |

### Entidad `User`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único del usuario generado por el servidor. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado). |
| `email` | String (Email, <=255) | Sí | Correo electrónico de acceso normalizado (`trim().toLowerCase()`), único por clínica (`@@unique([tenantId, email])`). |
| `passwordHash` | String | Sí | Hash seguro de contraseña (nunca expuesto en respuestas API). |
| `firstName` | String (1..100) | Sí | Nombre del miembro del personal. |
| `lastName` | String (1..100) | Sí | Apellidos del miembro del personal. |
| `role` | Enum `UserRole` | Sí | Valores en inglés: `ADMIN`, `VET`, `RECEPTIONIST`. |
| `locale` | Enum (`es` \| `en`) | Sí | Preferencia de idioma del usuario (por defecto `Tenant.defaultLocale`). |
| `status` | Enum `UserStatus` | Sí | Valores en inglés: `ACTIVE`, `INACTIVE` (por defecto `ACTIVE`). |
| `createdBy` | UUID \| null | No | Usuario que creó la cuenta (`null` en el `ADMIN` inicial de onboarding). |
| `updatedBy` | UUID \| null | No | Último usuario que modificó o desactivó la cuenta. |
| `createdAt` | DateTime (UTC) | Sí | Fecha/hora de creación. |
| `updatedAt` | DateTime (UTC) | Sí | Fecha/hora de última actualización. |
| `deletedAt` | DateTime (UTC) \| null | No | Marca UTC de desactivación lógica (`BR-02`). |

### Entidad `RefreshToken`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único del token/sesión. |
| `tenantId` | UUID | Sí | Clínica asociada. |
| `userId` | UUID | Sí | Usuario propietario de la sesión. |
| `tokenHash` | String | Sí | Hash criptográfico del refresh token (nunca almacenado en claro). |
| `expiresAt` | DateTime (UTC) | Sí | Fecha de expiración de la sesión. |
| `revokedAt` | DateTime (UTC) \| null | No | Fecha UTC de revocación por rotación o logout (`null` si vigente). |
| `createdAt` | DateTime (UTC) | Sí | Fecha/hora de emisión. |

---

## 5. Reglas de negocio

1. **Aislamiento multi-tenant estricto (`BR-01`)**:
   - Todo endpoint autenticado obtiene `tenantId`, `userId`, `role` y `locale` exclusivamente desde el JWT verificado. Nunca se acepta `tenantId` en el payload para leer o mutar recursos de otra clínica.
   - `GET/PATCH /api/v1/tenant` operan siempre sobre el `tenantId` del JWT actual (sin parámetro `:tenantId` en ruta).
   - Cualquier intento de acceder a un `userId` de otro tenant responde `404 Not Found` (`USER_NOT_FOUND`).
2. **Seguridad de credenciales, tokens y multi-clínica (`FR-00.2`)**:
   - Las contraseñas deben cumplir `8..128` caracteres con al menos una letra y un dígito, se almacenan únicamente con hash **`argon2id`** y jamás se retornan en la API.
   - El JWT Access Token tiene TTL de **15 minutos** (`expiresInSeconds = 900`) y contiene los claims obligatorios `{ userId, tenantId, role, locale }`.
   - `User.email` es único por `tenantId` (`@@unique([tenantId, email])`), permitiendo que una misma persona trabaje en múltiples clínicas con el mismo correo:
     - Si `POST /api/v1/auth/login` recibe `{ email, password }` sin `tenantId`: valida la contraseña contra las cuentas coincidentes; si coincide exactamente en 1 cuenta `ACTIVE`, emite la sesión (`200 OK`); si coincide en 2 o más cuentas `ACTIVE`, responde `409 Conflict` (`TENANT_SELECTION_REQUIRED`) devolviendo `tenants: [{ tenantId, name }]` para que el usuario seleccione clínica y reenvíe el login con `tenantId`; si solo coincide en cuentas `INACTIVE`, responde `401` (`ACCOUNT_INACTIVE`); si no hay coincidencia válida, responde `401` (`INVALID_CREDENTIALS`).
     - Si `POST /api/v1/auth/login` incluye `tenantId`, valida únicamente la cuenta `(tenantId, email)`.
   - El refresco (`POST /api/v1/auth/refresh`, TTL de **7 días** / `604800` s) rota el `RefreshToken` (almacenado con hash SHA-256 y revocando el token anterior); usar un token expirado o revocado responde `401 Unauthorized` (`INVALID_REFRESH_TOKEN`).
   - En `POST /api/v1/auth/logout`, si se envía `refreshToken` en el cuerpo revoca ese token (cuando pertenece al usuario/tenant autenticado); si se omite el cuerpo o `refreshToken`, revoca todas las sesiones activas del usuario.
   - `PATCH /api/v1/auth/me/password` verifica `currentPassword` (`401 INVALID_CREDENTIALS` si falla), exige nueva contraseña válida distinta a la actual, actualiza el hash `argon2id` y revoca todos los `RefreshToken` activos del usuario (`204 No Content`).
   - En Next.js App Router, los tokens se gestionan mediante patrón **BFF** con cookies `HttpOnly`, `SameSite=Lax` y `Secure` (en producción), adjuntando `Authorization: Bearer` hacia Fastify sin exponer tokens en `localStorage`.
3. **Protección del último `ADMIN` activo (`FR-00.3`)**:
   - No se puede desactivar (`DELETE /users/{userId}` o `PATCH` con `status = INACTIVE`) ni cambiar el rol a `VET`/`RECEPTIONIST` del único usuario `ADMIN` con `status = ACTIVE` del tenant. En ese caso, la operación responde `409 Conflict` (`LAST_ADMIN_CANNOT_BE_DISABLED`).
   - `DELETE /api/v1/users/{userId}` establece `status = INACTIVE`, `deletedAt = now()`, `updatedBy = currentUserId` y revoca todos los `RefreshToken` vigentes del usuario. Un `ADMIN` puede reactivarlo mediante `PATCH /api/v1/users/{userId}` con `status: 'ACTIVE'` (limpiando `deletedAt = null`).
4. **Control de acceso basado en roles (RBAC)**:
   - `POST /api/v1/tenants/register` es público self-service cuando `PUBLIC_REGISTRATION_ENABLED=true` (si está deshabilitado en el entorno responde `403 Forbidden`, `REGISTRATION_DISABLED`).
   - `PATCH /api/v1/tenant`, `POST /api/v1/users`, `PATCH /api/v1/users/{userId}` y `DELETE /api/v1/users/{userId}` son exclusivos de `ADMIN` (`403 Forbidden` para `VET` y `RECEPTIONIST`).
   - `GET /api/v1/tenant`, `GET /api/v1/auth/me`, `PATCH /api/v1/auth/me`, `PATCH /api/v1/auth/me/password`, `GET /api/v1/users` y `GET /api/v1/users/{userId}` están disponibles para los tres roles autenticados (`ADMIN`, `VET`, `RECEPTIONIST`) dentro del mismo tenant.
   - `PATCH /api/v1/auth/me` solo permite actualizar `firstName`, `lastName` y `locale`; cualquier intento de enviar `role`, `tenantId` o `status` es rechazado (`400` `VALIDATION_ERROR`).
5. **Paginación estándar**: `GET /api/v1/users` usa `?page=1&limit=20` (máx. `100`) y retorna `{ data: [...], meta: { page, limit, total, totalPages } }`.

---

## 6. Requisitos multilenguaje (`es` / `en`)

- **Backend**:
  - Resolver idioma mediante `resolveLocale(Accept-Language)` con respaldo al `locale` del usuario en JWT, luego `Tenant.defaultLocale` y `'es'`.
  - Mantener códigos estables en inglés (`SCREAMING_SNAKE_CASE`) en `error.code` y mensajes localizados en `error.message` y `error.details[].message`.
  - Enums almacenados y transportados en inglés (`UserRole`, `UserStatus`, `SupportedLocale`).
- **Frontend**:
  - Cero textos visibles codificados directamente; etiquetas de login, onboarding, navegación del App Shell, configuración de clínica, gestión de personal, roles (`Administrador`/`Admin`, `Veterinario`/`Veterinarian`, `Recepcionista`/`Receptionist`) y errores residen en `packages/frontend/messages/es.json` y `en.json` bajo los namespaces `auth`, `tenant`, `staff`, `navigation` y `common` con paridad estricta de claves.
  - Sincronizar `LanguageSwitcher` con `vetflow_locale` y, cuando el usuario esté autenticado, persistir su preferencia mediante `PATCH /api/v1/auth/me`.

---

## 7. Lista de Historias de Usuario

| ID | Título | Prioridad | Dependencias | Archivo |
| :--- | :--- | :--- | :--- | :--- |
| `US-001` | Alta inicial de clínica (`Tenant`) y configuración operativa | `high` | `none` | [`US-001-clinic-onboarding-and-configuration.md`](./user-stories/US-001-clinic-onboarding-and-configuration.md) |
| `US-002` | Inicio de sesión JWT, refresco de token y cierre de sesión | `high` | `US-001` | [`US-002-auth-login-refresh-and-logout.md`](./user-stories/US-002-auth-login-refresh-and-logout.md) |
| `US-003` | Consulta de sesión actual (`/me`) y preferencia de idioma | `high` | `US-002` | [`US-003-current-session-profile-and-locale.md`](./user-stories/US-003-current-session-profile-and-locale.md) |
| `US-004` | Gestión de personal, roles RBAC y protección del último administrador | `high` | `US-002` | [`US-004-staff-management-and-rbac.md`](./user-stories/US-004-staff-management-and-rbac.md) |
| `US-005` | App Shell autenticado, navegación por rol y protección de rutas | `high` | `US-002`, `US-003` | [`US-005-authenticated-app-shell-and-route-guards.md`](./user-stories/US-005-authenticated-app-shell-and-route-guards.md) |

---

## 8. Decisiones Arquitectónicas Resueltas (ex `OPEN_QUESTION`)

Todas las preguntas abiertas fueron resueltas y formalizadas en [ADR-001](../../../docs/adr/ADR-001-auth-and-multitenancy.md) y en el contrato [`contracts/openapi.yaml`](./contracts/openapi.yaml):

1. **`OPEN_QUESTION-01` (Resuelta — Registro público self-service)**: `POST /api/v1/tenants/register` permanece habilitado como registro público self-service para onboarding SaaS (`security: []`), gobernado por la variable de entorno `PUBLIC_REGISTRATION_ENABLED` (`true` por defecto; si es `false`, responde `403` `REGISTRATION_DISABLED`).
2. **`OPEN_QUESTION-02` (Resuelta — Unicidad de `User.email` por tenant y login multi-clínica)**: `User.email` es único por clínica (`@@unique([tenantId, email])`), permitiendo que una misma persona pertenezca a múltiples clínicas con el mismo correo. `LoginRequest` incluye `tenantId` opcional: si tras validar la contraseña coincide 1 cuenta `ACTIVE` emite sesión (`200`); si coinciden 2 o más y falta `tenantId`, responde `409 Conflict` (`TENANT_SELECTION_REQUIRED`) con `tenants: [{ tenantId, name }]` para desambiguar.
3. **`OPEN_QUESTION-03` (Resuelta — Sesiones, TTLs y hash)**: La API utiliza `BearerAuth` (`Authorization: Bearer`) y refresh tokens rotados; en Next.js App Router se implementa patrón BFF con cookies `HttpOnly`, `SameSite=Lax` y `Secure` (en producción). Access Token = `15 min` (`900` s), Refresh Token = `7 días` (`604800` s), contraseñas con `argon2id` y `RefreshToken.tokenHash` con `SHA-256`.
4. **`OPEN_QUESTION-04` (Resuelta — Lectura de `/api/v1/users`)**: `GET /api/v1/users` y `GET /api/v1/users/{userId}` están habilitados para `ADMIN`, `VET` y `RECEPTIONIST` del mismo `tenantId` (devolviendo `User` sin `passwordHash`), mientras que `POST`/`PATCH`/`DELETE` permanecen exclusivos de `ADMIN`.
5. **`OPEN_QUESTION-05` (Resuelta — Contraseñas y cambio propio)**: Política mínima de `8..128` caracteres con al menos 1 letra y 1 dígito. Se añade `PATCH /api/v1/auth/me/password` (`204 No Content`) para cambio de contraseña propia, revocando los refresh tokens activos del usuario.
6. **`OPEN_QUESTION-06` (Resuelta — Desactivación lógica y reactivación)**: `DELETE /api/v1/users/{userId}` desactiva lógicamente (`status = INACTIVE`, `deletedAt`, revocación de `RefreshToken`) y `PATCH /api/v1/users/{userId}` con `status = ACTIVE` reactiva la cuenta limpiando `deletedAt`.
