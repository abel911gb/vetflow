# PRD-001: Gestión de Propietarios y Mascotas (`MOD-01`)

- **ID**: `001-owners-and-pets`
- **Módulo**: `MOD-01` (Prioridad MVP)
- **Estado**: `ready`
- **Contrato asociado**: [`contracts/openapi.yaml`](./contracts/openapi.yaml)
- **Intake de origen**: [`specs/features/_incoming/001-owners-and-pets.md`](../_incoming/001-owners-and-pets.md)

---

## 1. Objetivo

Entregar el primer módulo vertical del MVP de **VetFlow** (`MOD-01`): gestión integral de propietarios de mascotas (`Owner`) y sus mascotas (`Pet`), incluyendo creación, listado paginado, búsqueda unificada, consulta de detalle, actualización y borrado lógico (`soft delete`). Todo el módulo debe garantizar aislamiento estricto multi-tenant (`tenantId`) y soporte bilingüe completo (`es` / `en`) en API y frontend.

---

## 2. Alcance

### Incluido (In Scope)
- Gestión CRUD con borrado lógico para la entidad `Owner`: alta, listado paginado, consulta de detalle, actualización (incluido `preferredLocale`: `es` | `en`) y desactivación lógica (`DELETE` restringido a `ADMIN` y `RECEPTIONIST`, bloqueado con `409 Conflict` si el propietario tiene mascotas activas).
- Gestión CRUD con borrado lógico para la entidad `Pet` vinculada obligatoriamente a un `Owner` activo del mismo tenant (relación `1:N`): alta, listado paginado (filtrable por `ownerId`, `status` y `q`), consulta de detalle, actualización (incluido cambio de propietario activo y estado clínico/administrativo `ACTIVE`, `DECEASED`, `INACTIVE`) y desactivación lógica (`DELETE` restringido a `ADMIN` y `RECEPTIONIST`).
- Validación de unicidad del número de microchip (`microchipNumber`) por clínica (`tenantId`) sobre mascotas no eliminadas (`WHERE deleted_at IS NULL`) cuando se proporciona, respondiendo con `409 Conflict` (`MICROCHIP_ALREADY_EXISTS`).
- Búsqueda unificada paginada (`GET /api/v1/search`) por nombre de mascota, número de microchip, nombre completo del propietario y número de teléfono.
- Vistas de interfaz de usuario en Next.js (App Router) con estados explícitos de `loading`, `empty` y `error`, formularios validados y conmutador de idioma en tiempo de ejecución reutilizando la infraestructura base existente (`LanguageSwitcher`, `next-intl`, `@vetflow/shared` y `resolveLocale` en backend).

### Excluido (Out of Scope)
- Citas y agenda (`MOD-02`), historial clínico / visitas (`MOD-03`), inventario (`MOD-04`), facturación (`MOD-05`) y envío de recordatorios (`MOD-06`).
- Co-propiedad múltiple (`N:M`) entre varios propietarios y una misma mascota (diferida a una iteración posterior; MVP utiliza relación `1:N` `Pet.ownerId`).
- Gestión de usuarios, login, registro de clínicas o flujo completo de autenticación (cubiertos por [`000-auth-and-tenants`](../000-auth-and-tenants/prd.md) y [`ADR-001`](../../../docs/adr/ADR-001-auth-and-multitenancy.md)).
- Implementación de código de aplicación dentro de `packages/` en esta fase de especificación.

### Infraestructura base y alineación con `MOD-00`
Durante la inspección de `packages/` y `000-auth-and-tenants` se confirmó que la base técnica ya cuenta con:
- `packages/shared`: `SUPPORTED_LOCALES` (`['es', 'en']`), `DEFAULT_LOCALE = 'es'`, `PaginationQuerySchema`, `PaginationMetaSchema`, `createPaginatedResponseSchema`, `ApiErrorEnvelopeSchema` y contratos/tipos de `MOD-00` (`JwtClaims`, `USER_ROLES`, `SupportedLocaleSchema`, `NormalizedEmailSchema`).
- `packages/backend`: `resolveLocale` para `Accept-Language`, logger estructurado (Pino) con `requestId` y `locale`, manejador estándar de errores y endpoint `GET /api/v1/health`. `prisma/schema.prisma` aún no define modelos de dominio.
- `packages/frontend`: `next-intl` configurado con `messages/es.json` y `messages/en.json` (namespace `common`), `LanguageSwitcher` y cookie `vetflow_locale`.

---

## 3. Referencias (`FR-*` / `BR-*`)

| Código | Descripción de trazabilidad |
| :--- | :--- |
| `FR-01.1` | Gestión de propietarios (`Owner`): crear, buscar, listar (paginado), actualizar y eliminar lógicamente con nombre, apellidos, teléfono, email, documento nacional, dirección e idioma preferido (`es` \| `en`). |
| `FR-01.2` | Gestión de mascotas (`Pet`): un propietario puede tener una o varias mascotas con nombre, especie, raza, sexo, fecha de nacimiento estimada, peso, color, número de microchip (único por tenant cuando se informa) y estado (`ACTIVE`, `DECEASED`, `INACTIVE`). |
| `FR-01.3` | Propiedad obligatoria: toda mascota debe pertenecer al menos a un propietario activo dentro del mismo tenant. |
| `FR-01.4` | Búsqueda unificada rápida por nombre de mascota, número de microchip, nombre completo del propietario y teléfono. |
| `BR-01` | Aislamiento multi-tenant estricto: `tenantId` se deriva únicamente del contexto de sesión autenticado (JWT), nunca del payload ni de parámetros de petición. |
| `BR-02` | Borrado lógico (`Soft Delete`): los propietarios y mascotas con historial se archivan/desactivan mediante `deletedAt` en lugar de eliminarse físicamente. |
| `BR-03` | Trazabilidad y auditoría: creaciones, actualizaciones y borrados lógicos registran `createdBy`, `updatedBy` y marcas de tiempo UTC (`createdAt`, `updatedAt`, `deletedAt`). |
| `BR-04` | Soporte multilenguaje (`es` / `en`): cambio de idioma en tiempo real, mensajes de validación/error de API localizados vía `Accept-Language`, formatos de fecha y decimales con `Intl` y paridad de claves en `es.json` / `en.json`. |

---

## 4. Modelo de datos conceptual

### Entidad `Owner`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único generado por el servidor. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado, derivado del JWT). |
| `firstName` | String (1..100) | Sí | Nombre del propietario. |
| `lastName` | String (1..100) | Sí | Apellidos del propietario. |
| `phone` | String (6..30) | Sí | Teléfono principal de contacto (indexado para búsqueda). Patrón `^[+]?[\d\s().-]{6,30}$` con al menos 6 dígitos. |
| `email` | String (Email, <=255) | No | Correo electrónico del propietario (opcional y no único por tenant; normalizado con `trim().toLowerCase()`). |
| `nationalId` | String (<=50) | No | Documento de identidad nacional (DNI, NIF, pasaporte, etc.; opcional y no único por tenant). |
| `address` | String (<=500) | No | Dirección postal. |
| `preferredLocale` | Enum (`es` \| `en`) | Sí | Idioma preferido para comunicaciones/recordatorios; por defecto `'es'`. |
| `createdBy` | UUID | Sí | Usuario que creó el registro (`BR-03`). |
| `updatedBy` | UUID | Sí | Último usuario que modificó o eliminó lógicamente el registro (`BR-03`). |
| `createdAt` | DateTime (UTC) | Sí | Fecha/hora de creación. |
| `updatedAt` | DateTime (UTC) | Sí | Fecha/hora de última actualización. |
| `deletedAt` | DateTime (UTC) \| null | No | Marca de borrado lógico (`null` si está activo). |

### Entidad `Pet`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único generado por el servidor. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado, derivado del JWT). |
| `ownerId` | UUID | Sí | Referencia a `Owner` activo del mismo `tenantId` (`FR-01.3`). |
| `name` | String (1..100) | Sí | Nombre de la mascota. |
| `species` | Enum `PetSpecies` | Sí | Valores en inglés: `DOG`, `CAT`, `BIRD`, `RABBIT`, `RODENT`, `REPTILE`, `OTHER`. |
| `breed` | String (<=100) | No | Raza de la mascota. |
| `sex` | Enum `PetSex` | Sí | Valores en inglés: `MALE`, `FEMALE`, `UNKNOWN` (por defecto `UNKNOWN`). |
| `estimatedBirthDate` | Date (`YYYY-MM-DD`) | No | Fecha estimada de nacimiento (no puede ser futura). |
| `weightKg` | Decimal (> 0) | No | Peso en kilogramos. |
| `color` | String (<=100) | No | Color o patrón de pelaje/plumaje. |
| `microchipNumber` | String (<=64) | No | Número de microchip normalizado (`trim()`); único por `tenantId` entre mascotas no eliminadas (`deletedAt IS NULL`). |
| `status` | Enum `PetStatus` | Sí | Valores en inglés: `ACTIVE`, `DECEASED`, `INACTIVE` (por defecto `ACTIVE`). |
| `createdBy` | UUID | Sí | Usuario que creó el registro (`BR-03`). |
| `updatedBy` | UUID | Sí | Último usuario que modificó o eliminó lógicamente el registro (`BR-03`). |
| `createdAt` | DateTime (UTC) | Sí | Fecha/hora de creación. |
| `updatedAt` | DateTime (UTC) | Sí | Fecha/hora de última actualización. |
| `deletedAt` | DateTime (UTC) \| null | No | Marca de borrado lógico (`null` si está visible/no archivado). |

---

## 5. Reglas de negocio

1. **Aislamiento multi-tenant (`BR-01`)**: Todas las consultas, búsquedas y mutaciones deben filtrar por `tenantId` extraído del token JWT. Cualquier intento de acceder o vincular un `ownerId` o `petId` perteneciente a otro tenant debe responder `404 Not Found` (sin filtrar existencia entre tenants).
2. **Propiedad obligatoria en mismo tenant (`FR-01.3`)**: No se puede crear ni reasignar una mascota sin un `ownerId` válido que exista en el mismo `tenantId` y no esté eliminado lógicamente (`deletedAt === null`). En caso contrario, se devuelve `404 Not Found` (`OWNER_NOT_FOUND`). Al intentar archivar lógicamente un propietario (`DELETE /api/v1/owners/{ownerId}`) que posea al menos una mascota no eliminada (`deletedAt === null`) en estado `ACTIVE`, la operación se rechaza con `409 Conflict` (`OWNER_HAS_ACTIVE_PETS`).
3. **Unicidad de microchip por clínica (`FR-01.2`)**: Si se informa `microchipNumber` (valor no vacío tras `trim()`), no puede existir otra mascota no eliminada (`deletedAt === null`) dentro del mismo `tenantId` con el mismo valor (índice único parcial `WHERE deleted_at IS NULL AND microchip_number IS NOT NULL`). La colisión responde `409 Conflict` con código `MICROCHIP_ALREADY_EXISTS`. Las mascotas fallecidas se marcan con `status = 'DECEASED'` (sin `deletedAt`), manteniendo protegido su microchip.
4. **Borrado lógico y auditoría (`BR-02`, `BR-03`)**: Los endpoints `DELETE` establecen `deletedAt = now()` y `updatedBy = currentUserId` en lugar de ejecutar `DELETE` físico en SQL. Los listados y búsquedas estándar excluyen registros con `deletedAt != null`.
5. **Validación de fecha de nacimiento estimada**: `estimatedBirthDate` (`YYYY-MM-DD`), cuando se informa, no puede ser posterior a la fecha actual UTC (`400 Bad Request`, `VALIDATION_ERROR`).
6. **Paginación estándar**: Todos los endpoints de colección usan `?page=1&limit=20` (máximo `limit=100`) y retornan `{ data: [...], meta: { page, limit, total, totalPages } }`.
7. **Control de acceso basado en roles (RBAC)**:
   - Todos los endpoints requieren sesión JWT válida (`BearerAuth`, `401 Unauthorized` si falta token o es inválido).
   - `GET /api/v1/owners`, `GET /api/v1/owners/{ownerId}`, `POST /api/v1/owners`, `PATCH /api/v1/owners/{ownerId}`, `GET /api/v1/pets`, `GET /api/v1/pets/{petId}`, `POST /api/v1/pets`, `PATCH /api/v1/pets/{petId}` y `GET /api/v1/search` están habilitados para `ADMIN`, `VET` y `RECEPTIONIST`.
   - `DELETE /api/v1/owners/{ownerId}` y `DELETE /api/v1/pets/{petId}` están restringidos exclusivamente a `ADMIN` y `RECEPTIONIST` (`403 Forbidden`, `FORBIDDEN` para `VET`).

---

## 6. Requisitos multilenguaje (`es` / `en`)

- **Backend**:
  - Leer la cabecera `Accept-Language` usando `resolveLocale` (respaldo en el `locale` del usuario/tenant y luego `'es'`).
  - Todas las respuestas de error usan el sobre estándar `{ error: { code, message, details } }`, donde `code` es estable en `SCREAMING_SNAKE_CASE` en inglés y `message` / `details[].message` están localizados al idioma resuelto (`es` o `en`).
  - Los enums de dominio (`PetSpecies`, `PetSex`, `PetStatus`, `SupportedLocale`) se almacenan y transportan en inglés en la API.
- **Frontend**:
  - Cero cadenas de texto visibles codificadas directamente (*hardcoded*); todas las etiquetas, botones, títulos, opciones de selectores (`species`, `sex`, `status`, `preferredLocale`), mensajes de validación y estados vacíos/error deben residir en `packages/frontend/messages/es.json` y `packages/frontend/messages/en.json` bajo los namespaces `owners`, `pets`, `search` y `common`.
  - Mantener paridad estricta de claves entre `es.json` y `en.json`.
  - Permitir cambiar entre español e inglés en tiempo de ejecución mediante `LanguageSwitcher` sin pérdida de navegación.
  - Formatear fechas (`estimatedBirthDate`, `createdAt`) y pesos (`weightKg`) mediante APIs `Intl` vinculadas al locale activo.

---

## 7. Lista de Historias de Usuario

| ID | Título | Prioridad | Dependencias | Archivo |
| :--- | :--- | :--- | :--- | :--- |
| `US-001` | Alta de propietario de mascota | `high` | `none` | [`US-001-create-owner.md`](./user-stories/US-001-create-owner.md) |
| `US-002` | Listado paginado y detalle de propietario | `high` | `US-001` | [`US-002-list-and-view-owner.md`](./user-stories/US-002-list-and-view-owner.md) |
| `US-003` | Actualización y borrado lógico de propietario | `medium` | `US-002` | [`US-003-update-and-soft-delete-owner.md`](./user-stories/US-003-update-and-soft-delete-owner.md) |
| `US-004` | Registro y consulta de mascotas vinculadas a propietario | `high` | `US-002` | [`US-004-register-and-list-pets.md`](./user-stories/US-004-register-and-list-pets.md) |
| `US-005` | Actualización y borrado lógico de mascota | `medium` | `US-004` | [`US-005-update-and-soft-delete-pet.md`](./user-stories/US-005-update-and-soft-delete-pet.md) |
| `US-006` | Búsqueda unificada de propietarios y mascotas | `high` | `US-001`, `US-004` | [`US-006-unified-owners-pets-search.md`](./user-stories/US-006-unified-owners-pets-search.md) |

---

## 8. Decisiones Arquitectónicas Resueltas (ex `OPEN_QUESTION`)

Todas las preguntas abiertas fueron confirmadas y reflejadas en [`contracts/openapi.yaml`](./contracts/openapi.yaml) y `@vetflow/shared`:

1. **`OPEN_QUESTION-01` (Resuelta — Alineación con `000-auth-and-tenants` y `ADR-001`)**: `000-auth-and-tenants` (`ready`) y [`ADR-001`](../../../docs/adr/ADR-001-auth-and-multitenancy.md) definen `Tenant`, `User`, `RefreshToken`, `BearerAuth` JWT (`{ userId, tenantId, role, locale }`) y el middleware RBAC. `MOD-01` deriva `tenantId`, `createdBy` y `updatedBy` exclusivamente del token autenticado.
2. **`OPEN_QUESTION-02` (Resuelta — Matriz RBAC para `VET` y `DELETE`)**: `ADMIN`, `VET` y `RECEPTIONIST` tienen acceso a lectura (`GET`), creación (`POST`) y actualización (`PATCH`) en `/owners`, `/pets` y `/search`. Las operaciones de borrado lógico (`DELETE /api/v1/owners/{ownerId}` y `DELETE /api/v1/pets/{petId}`) quedan restringidas a `ADMIN` y `RECEPTIONIST` (`403 Forbidden` para `VET`).
3. **`OPEN_QUESTION-03` (Resuelta — Borrado lógico de propietario con mascotas `ACTIVE`)**: `DELETE /api/v1/owners/{ownerId}` se rechaza con `409 Conflict` (`OWNER_HAS_ACTIVE_PETS`) mientras existan mascotas no eliminadas (`deletedAt === null`) en estado `ACTIVE` asociadas a ese propietario.
4. **`OPEN_QUESTION-04` (Resuelta — Unicidad de `microchipNumber` en registros activos)**: El índice único de `microchipNumber` por `tenantId` aplica únicamente sobre registros no eliminados (`WHERE deleted_at IS NULL AND microchip_number IS NOT NULL`, valor normalizado con `trim()`), liberando el microchip solo si la mascota errónea fue archivada lógicamente (`DELETE`).
5. **`OPEN_QUESTION-05` (Resuelta — Formato de `phone` y no-unicidad de `email`/`nationalId`)**: `phone` es obligatorio con formato flexible `^[+]?[\d\s().-]{6,30}$` (mínimo 6 dígitos); `email` (normalizado a minúsculas) y `nationalId` son opcionales y no únicos dentro del tenant.
6. **`OPEN_QUESTION-06` (Resuelta — Relación `1:N` y catálogo `PetSpecies`)**: Se confirma relación `1:N` (`Pet.ownerId`) para el MVP (compatible con `MOD-02` y `MOD-03`) y el catálogo cerrado `PetSpecies` (`DOG`, `CAT`, `BIRD`, `RABBIT`, `RODENT`, `REPTILE`, `OTHER`).
