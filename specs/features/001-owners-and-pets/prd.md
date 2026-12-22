# PRD-001: Gestión de Propietarios y Mascotas (`MOD-01`)

- **ID**: `001-owners-and-pets`
- **Módulo**: `MOD-01` (Prioridad MVP)
- **Estado**: `draft`
- **Contrato asociado**: [`contracts/openapi.yaml`](./contracts/openapi.yaml)
- **Intake de origen**: [`specs/features/_incoming/001-owners-and-pets.md`](../_incoming/001-owners-and-pets.md)

---

## 1. Objetivo

Entregar el primer módulo vertical del MVP de **VetFlow** (`MOD-01`): gestión integral de propietarios de mascotas (`Owner`) y sus mascotas (`Pet`), incluyendo creación, listado paginado, búsqueda unificada, consulta de detalle, actualización y borrado lógico (`soft delete`). Todo el módulo debe garantizar aislamiento estricto multi-tenant (`tenantId`) y soporte bilingüe completo (`es` / `en`) en API y frontend.

---

## 2. Alcance

### Incluido (In Scope)
- Gestión CRUD con borrado lógico para la entidad `Owner`: alta, listado paginado, consulta de detalle, actualización (incluido `preferredLocale`: `es` | `en`) y desactivación lógica.
- Gestión CRUD con borrado lógico para la entidad `Pet` vinculada obligatoriamente a un `Owner` activo del mismo tenant: alta, listado paginado (filtrable por `ownerId` y `status`), consulta de detalle, actualización (incluido cambio de propietario activo y estado clínico/administrativo `ACTIVE`, `DECEASED`, `INACTIVE`) y desactivación lógica.
- Validación de unicidad del número de microchip (`microchipNumber`) por clínica (`tenantId`) cuando se proporciona, respondiendo con `409 Conflict` (`MICROCHIP_ALREADY_EXISTS`).
- Búsqueda unificada paginada (`GET /api/v1/search`) por nombre de mascota, número de microchip, nombre completo del propietario y número de teléfono.
- Vistas de interfaz de usuario en Next.js (App Router) con estados explícitos de `loading`, `empty` y `error`, formularios validados y conmutador de idioma en tiempo de ejecución reutilizando la infraestructura base existente (`LanguageSwitcher`, `next-intl`, `@vetflow/shared` y `resolveLocale` en backend).

### Excluido (Out of Scope)
- Citas y agenda (`MOD-02`), historial clínico / visitas (`MOD-03`), inventario (`MOD-04`), facturación (`MOD-05`) y envío de recordatorios (`MOD-06`).
- Co-propiedad múltiple (`N:M`) entre varios propietarios y una misma mascota en un solo registro (sujeto a confirmación en `OPEN_QUESTION-06`).
- Gestión de usuarios, login, registro de clínicas o flujo completo de autenticación (referenciado como dependencia en `OPEN_QUESTION-01`).
- Implementación de código de aplicación dentro de `packages/` en esta fase de especificación.

### Infraestructura base ya existente en `packages/`
Durante la inspección de `packages/` se confirmó que la base técnica ya cuenta con:
- `packages/shared`: `SUPPORTED_LOCALES` (`['es', 'en']`), `DEFAULT_LOCALE = 'es'`, `PaginationQuerySchema`, `PaginationMetaSchema`, `createPaginatedResponseSchema` y `ApiErrorEnvelopeSchema`.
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
| `phone` | String (1..30) | Sí | Teléfono principal de contacto (indexado para búsqueda). |
| `email` | String (Email, <=255) | No | Correo electrónico del propietario. |
| `nationalId` | String (<=50) | No | Documento de identidad nacional (DNI, NIF, pasaporte, etc.). |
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
| `microchipNumber` | String (<=64) | No | Número de microchip; único por `tenantId` cuando se informa. |
| `status` | Enum `PetStatus` | Sí | Valores en inglés: `ACTIVE`, `DECEASED`, `INACTIVE` (por defecto `ACTIVE`). |
| `createdBy` | UUID | Sí | Usuario que creó el registro (`BR-03`). |
| `updatedBy` | UUID | Sí | Último usuario que modificó o eliminó lógicamente el registro (`BR-03`). |
| `createdAt` | DateTime (UTC) | Sí | Fecha/hora de creación. |
| `updatedAt` | DateTime (UTC) | Sí | Fecha/hora de última actualización. |
| `deletedAt` | DateTime (UTC) \| null | No | Marca de borrado lógico (`null` si está visible/no archivado). |

---

## 5. Reglas de negocio

1. **Aislamiento multi-tenant (`BR-01`)**: Todas las consultas, búsquedas y mutaciones deben filtrar por `tenantId` extraído del token JWT. Cualquier intento de acceder o vincular un `ownerId` o `petId` perteneciente a otro tenant debe responder `404 Not Found` (sin filtrar existencia entre tenants).
2. **Propiedad obligatoria en mismo tenant (`FR-01.3`)**: No se puede crear ni reasignar una mascota sin un `ownerId` válido que exista en el mismo `tenantId` y no esté eliminado lógicamente (`deletedAt === null`). En caso contrario, se devuelve `404 Not Found` (`OWNER_NOT_FOUND`) o `409 Conflict` (`OWNER_INACTIVE`) según corresponda.
3. **Unicidad de microchip por clínica (`FR-01.2`)**: Si se informa `microchipNumber` (valor no vacío tras `trim`), no puede existir otra mascota dentro del mismo `tenantId` con el mismo valor (comparación normalizada). La colisión responde `409 Conflict` con código `MICROCHIP_ALREADY_EXISTS`.
4. **Borrado lógico y auditoría (`BR-02`, `BR-03`)**: Los endpoints `DELETE` establecen `deletedAt = now()` y `updatedBy = currentUserId` en lugar de ejecutar `DELETE` físico en SQL. Los listados y búsquedas estándar excluyen registros con `deletedAt != null`.
5. **Validación de fecha de nacimiento estimada**: `estimatedBirthDate`, cuando se informa, no puede ser posterior a la fecha actual UTC (`400 Bad Request`, `VALIDATION_ERROR`).
6. **Paginación estándar**: Todos los endpoints de colección usan `?page=1&limit=20` (máximo `limit=100`) y retornan `{ data: [...], meta: { page, limit, total, totalPages } }`.
7. **Control de acceso basado en roles (RBAC)**: Los endpoints requieren sesión autenticada (`401 Unauthorized` si falta token o es inválido) y rol autorizado (`403 Forbidden` si el rol no tiene permiso). Ver `OPEN_QUESTION-02` sobre permisos exactos del rol `VET` y operación `DELETE`.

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

## 8. Preguntas Abiertas (`OPEN_QUESTION`)

> [!IMPORTANT]
> Las siguientes decisiones requieren confirmación humana antes de pasar este PRD a estado `ready` e iniciar la implementación.

1. **`OPEN_QUESTION-01` (Dependencia de Autenticación JWT y Modelos `Tenant`/`User`)**:
   - **Contexto**: `specs/technical-requirements.md` (Sección 5) exige JWT con `userId`, `tenantId`, `role` y `locale` y prohíbe recibir `tenantId` en el payload. Sin embargo, `packages/backend/prisma/schema.prisma` aún no define `Tenant`, `User` ni middleware de autenticación, y no existe un PRD previo de Auth/Tenants en `specs/index.md`.
   - **Pregunta**: ¿Debe crearse primero un PRD de Auth/Tenants (`000-auth-and-tenants`) o se autoriza que la fase de arquitectura/backend de `001-owners-and-pets` incorpore las tablas base `Tenant`/`User` y el middleware JWT/RBAC?

2. **`OPEN_QUESTION-02` (Permisos del rol `VET` y restricción de `DELETE`)**:
   - **Contexto**: `specs/functional-requirements.md` (Sección 2) indica que `VET` consulta propietarios y mascotas mientras que `RECEPTIONIST` los crea y actualiza; en cambio, `specs/features/_incoming/001-owners-and-pets.md` señala que `RECEPTIONIST`, `VET` o `ADMIN` pueden crear, listar, buscar, actualizar y eliminar lógicamente propietarios.
   - **Pregunta**: ¿Confirmamos acceso CRUD + soft-delete para los tres roles (`ADMIN`, `VET`, `RECEPTIONIST`) como indica el intake, o debemos restringir escritura a `ADMIN`/`RECEPTIONIST` y/o limitar el borrado lógico (`DELETE`) únicamente a `ADMIN`?

3. **`OPEN_QUESTION-03` (Borrado lógico de propietario con mascotas `ACTIVE`)**:
   - **Contexto**: `FR-01.3` exige que toda mascota pertenezca al menos a un propietario activo, y `BR-02` define el borrado lógico para registros con historial.
   - **Pregunta**: Al intentar eliminar lógicamente (`DELETE /api/v1/owners/{ownerId}`) a un propietario que tiene mascotas en estado `ACTIVE`, ¿el sistema debe rechazar la operación con `409 Conflict` (`OWNER_HAS_ACTIVE_PETS`) hasta reasignar/desactivar sus mascotas, o debe desactivar en cascada todas sus mascotas?

4. **`OPEN_QUESTION-04` (Alcance de unicidad de `microchipNumber` frente a registros eliminados)**:
   - **Contexto**: `FR-01.2` requiere que `microchipNumber` sea único por tenant cuando se informa (`409` `MICROCHIP_ALREADY_EXISTS`).
   - **Pregunta**: Si una mascota fue eliminada lógicamente (`deletedAt IS NOT NULL`), ¿puede volver a registrarse su número de microchip en otra mascota activa del mismo tenant (índice único parcial `WHERE deleted_at IS NULL`), o la unicidad aplica de por vida incluyendo registros eliminados?

5. **`OPEN_QUESTION-05` (Obligatoriedad/formato de `phone` y unicidad de `nationalId` / `email`)**:
   - **Contexto**: `FR-01.1` enumera nombre, apellidos, teléfono, email, documento nacional, dirección e idioma preferido; `FR-01.4` requiere búsqueda por teléfono.
   - **Pregunta**: ¿Se confirma `phone` como campo obligatorio con validación básica de formato (por ejemplo E.164 o dígitos/guiones flexibles)? ¿`nationalId` y `email` deben ser únicos por tenant cuando se proporcionan, o se permiten duplicados (ej. familiares que comparten email)?

6. **`OPEN_QUESTION-06` (Co-propiedad de mascotas y catálogo de especies)**:
   - **Contexto**: `FR-01.3` menciona "al menos un propietario activo", mientras que el intake describe vincular una o varias mascotas desde la ficha de un propietario (`1:N`).
   - **Pregunta**: Para el MVP de `MOD-01`, ¿modelamos relación `1:N` (`Pet.ownerId`) dejando la co-propiedad `N:M` para una iteración futura? Asimismo, ¿el catálogo cerrado `DOG`, `CAT`, `BIRD`, `RABBIT`, `RODENT`, `REPTILE`, `OTHER` es suficiente para el MVP?
