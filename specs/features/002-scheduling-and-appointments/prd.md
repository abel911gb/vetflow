# PRD-002: Agenda y Citas (`MOD-02`)

- **ID**: `002-scheduling-and-appointments`
- **Módulo**: `MOD-02` (Prioridad MVP)
- **Estado**: `ready`
- **Contrato asociado**: [`contracts/openapi.yaml`](./contracts/openapi.yaml)
- **Intake de origen**: [`specs/features/_incoming/002-scheduling-and-appointments.md`](../_incoming/002-scheduling-and-appointments.md)
- **Dependencias de dominio**: [`000-auth-and-tenants`](../000-auth-and-tenants/prd.md) (`MOD-00` — `Tenant` con `timezone` IANA y `User` con `UserRole`), [`001-owners-and-pets`](../001-owners-and-pets/prd.md) (`MOD-01` — entidades `Owner` y `Pet`)

---

## 1. Objetivo

Entregar el segundo módulo vertical del MVP de **VetFlow** (`MOD-02`): gestión integral de agenda y citas veterinarias (`Appointment`), cubriendo reserva de citas, listado paginado con filtros operativos, validación estricta de pertenencia mascota-propietario, prevención de solapamiento horario por veterinario, ciclo de vida controlado de estados, reprogramación, cancelación con motivo obligatorio e historial auditable de cambios. Todo el módulo garantiza aislamiento estricto multi-tenant (`tenantId`) y soporte bilingüe completo (`es` / `en`) en API y frontend.

---

## 2. Alcance

### Incluido (In Scope)
- Creación de citas (`Appointment`) asociadas a un `Owner` activo, una `Pet` activa perteneciente a dicho `Owner` y un veterinario (`veterinarianId`) del mismo tenant (`FR-02.1`, `FR-02.2`).
- Listado paginado y vista de agenda filtrable por rango de fechas (`from`, `to`), `veterinarianId`, `status`, `ownerId` y `petId`, además de consulta de detalle de cita.
- Validación de solapamiento horario `[startAt, endAt)` por veterinario dentro del mismo tenant en creación y reprogramación (`409 Conflict`, `APPOINTMENT_OVERLAP`) (`FR-02.3`).
- Máquina de estados para el ciclo de vida de la cita (`SCHEDULED`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW`), rechazando transiciones inválidas como `CANCELLED` -> `COMPLETED` (`409 Conflict`, `INVALID_APPOINTMENT_TRANSITION`) (`FR-02.4`).
- Reprogramación (fecha/hora, duración, veterinario, motivo/notas) y cancelación con motivo obligatorio (`cancellationReason`), conservando un historial auditable de cambios (`AppointmentChangeHistory`) (`FR-02.5`).
- Vistas de interfaz en Next.js (App Router): vista de agenda (listado/calendario), formulario de reserva/reprogramación, acciones de cambio de estado/cancelación y línea temporal de historial de cambios con estados explícitos (`loading`, `empty`, `error`), formateo vía `Intl` y conmutador de idioma (`LanguageSwitcher`).

### Excluido (Out of Scope)
- Registros clínicos / visitas médicas (`MOD-03`), inventario (`MOD-04`), facturación (`MOD-05`) y recordatorios automáticos (`MOD-06`).
- Bloqueos recurrentes de horarios, turnos de guardia o disponibilidad compleja por salas/equipos.
- Edición/creación de `Owner` o `Pet` desde este módulo (se referencian los endpoints y modelos de `MOD-01`).
- Implementación de código de aplicación dentro de `packages/` en esta fase de especificación.

### Infraestructura base y alineación con `MOD-00` y `MOD-01`
- Se reutilizan `SUPPORTED_LOCALES` (`['es', 'en']`), `DEFAULT_LOCALE = 'es'`, `PaginationQuerySchema`, `PaginationMetaSchema`, `createPaginatedResponseSchema` y `ApiErrorEnvelopeSchema` de `packages/shared`, así como `resolveLocale` en `packages/backend` y `LanguageSwitcher` + `next-intl` en `packages/frontend`.
- De [`000-auth-and-tenants`](../000-auth-and-tenants/contracts/openapi.yaml) (`ready`, [`ADR-001`](../../../docs/adr/ADR-001-auth-and-multitenancy.md)) se consumen `BearerAuth` JWT (`JwtClaims`), `UserSummarySchema` (`VeterinarianSummary` `{ id, firstName, lastName }`) y `Tenant.timezone` (IANA válido para cálculo de días/semanas y formato en frontend).
- De [`001-owners-and-pets`](../001-owners-and-pets/contracts/openapi.yaml) (`ready`) se reutilizan `OwnerSummarySchema` (`OwnerSummary`) y `PetSummarySchema` (`PetSummary`, `PetStatus = ACTIVE`). `packages/backend/prisma/schema.prisma` aún no contiene modelos de dominio.

---

## 3. Referencias (`FR-*` / `BR-*`)

| Código | Descripción de trazabilidad |
| :--- | :--- |
| `FR-02.1` | Reserva de cita (`Appointment`): programar cita con propietario, mascota, veterinario, fecha/hora de inicio, duración, motivo y notas. |
| `FR-02.2` | Validación de propiedad: al crear o actualizar una cita, la mascota seleccionada **debe pertenecer** al propietario seleccionado y ambos deben estar activos dentro del mismo tenant. |
| `FR-02.3` | Prevención de solapamientos: un veterinario no puede tener dos citas activas solapadas en el mismo rango horario `[startAt, endAt)` dentro del mismo tenant. |
| `FR-02.4` | Ciclo de vida de la cita: estados permitidos `SCHEDULED` -> `CONFIRMED` -> `IN_PROGRESS` -> `COMPLETED` \| `CANCELLED` \| `NO_SHOW`. Se prohíben transiciones inválidas como `CANCELLED` -> `COMPLETED`. |
| `FR-02.5` | Reprogramación y cancelación: capturar motivo de cancelación obligatorio y conservar historial auditable de cambios. |
| `FR-01.1`, `FR-01.2`, `FR-01.3` | Referencia de lectura/validación sobre `Owner` y `Pet` activos (`MOD-01`). |
| `BR-01` | Aislamiento multi-tenant estricto: `tenantId` se deriva únicamente del token JWT autenticado, nunca del payload. |
| `BR-03` | Trazabilidad y auditoría: `createdBy`, `updatedBy`, marcas UTC (`createdAt`, `updatedAt`) y registro histórico inmutable de cambios (`AppointmentChangeHistory`). |
| `BR-04` | Soporte multilenguaje (`es` / `en`): cambio de idioma en tiempo real, errores API vía `Accept-Language`, formato de fechas/horas con `Intl` y paridad de claves en `es.json` / `en.json`. |

---

## 4. Modelo de datos conceptual

### Entidad `Appointment`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único generado por el servidor. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado, derivado del JWT). |
| `ownerId` | UUID | Sí | Referencia a `Owner` activo (`deletedAt IS NULL`) del mismo `tenantId`. |
| `petId` | UUID | Sí | Referencia a `Pet` activa (`deletedAt IS NULL` y `status = ACTIVE`) perteneciente a `ownerId`. |
| `veterinarianId` | UUID | Sí | Referencia a un usuario `ACTIVE` (`deletedAt IS NULL`) con rol `VET` dentro del mismo `tenantId`. |
| `startAt` | DateTime (UTC) | Sí | Fecha y hora de inicio de la cita en UTC (ISO-8601). |
| `endAt` | DateTime (UTC) | Sí | Fecha y hora de fin calculada (`startAt + durationMinutes`), almacenada/indexada para consultas de solapamiento. |
| `durationMinutes` | Integer | Sí | Duración en minutos (`5..480`). |
| `reason` | String (1..500) | Sí | Motivo principal de la cita. |
| `notes` | String (<=2000) | No | Notas clínicas o administrativas previas (nullable). |
| `status` | Enum `AppointmentStatus` | Sí | Valores en inglés: `SCHEDULED`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW` (por defecto `SCHEDULED`). |
| `cancellationReason` | String (<=500) | No | Motivo obligatorio cuando `status = CANCELLED` (nullable en otros estados). |
| `createdBy` | UUID | Sí | Usuario que creó la cita (`BR-03`). |
| `updatedBy` | UUID | Sí | Último usuario que modificó la cita (`BR-03`). |
| `createdAt` | DateTime (UTC) | Sí | Fecha/hora de creación. |
| `updatedAt` | DateTime (UTC) | Sí | Fecha/hora de última actualización. |

### Entidad `AppointmentChangeHistory`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único del evento de historial. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado). |
| `appointmentId` | UUID | Sí | Cita asociada. |
| `action` | Enum `AppointmentChangeAction` | Sí | Valores en inglés: `CREATED`, `RESCHEDULED`, `STATUS_CHANGED`, `CANCELLED`, `UPDATED`. |
| `previousStartAt` | DateTime (UTC) \| null | No | Inicio anterior (cuando aplica). |
| `newStartAt` | DateTime (UTC) \| null | No | Nuevo inicio (cuando aplica). |
| `previousDurationMinutes` | Integer \| null | No | Duración anterior. |
| `newDurationMinutes` | Integer \| null | No | Nueva duración. |
| `previousVeterinarianId` | UUID \| null | No | Veterinario anterior. |
| `newVeterinarianId` | UUID \| null | No | Nuevo veterinario. |
| `previousStatus` | Enum `AppointmentStatus` \| null | No | Estado anterior. |
| `newStatus` | Enum `AppointmentStatus` \| null | No | Nuevo estado. |
| `reason` | String (<=500) \| null | No | Motivo de cancelación o reprogramación registrado. |
| `changedBy` | UUID | Sí | Usuario que ejecutó el cambio (`BR-03`). |
| `changedAt` | DateTime (UTC) | Sí | Marca temporal UTC del cambio (inmutable). |

---

## 5. Reglas de negocio

1. **Aislamiento multi-tenant y elegibilidad de veterinario (`BR-01`)**:
   - Toda lectura, filtro o mutación opera estrictamente sobre el `tenantId` del JWT. Intentar referenciar un `appointmentId`, `ownerId`, `petId` o `veterinarianId` de otro tenant responde `404 Not Found`.
   - `veterinarianId` debe corresponder a un usuario activo (`status = 'ACTIVE'`, `deletedAt === null`) en el mismo `tenantId` (si no, `404` `VETERINARIAN_NOT_FOUND`) cuyo rol sea exclusivamente `VET` (si tiene rol `ADMIN` o `RECEPTIONIST`, rechazar con `409 Conflict`, `VETERINARIAN_ROLE_INVALID`).
2. **Validación de propiedad, estado activo y fecha no pasada (`FR-02.1`, `FR-02.2`)**:
   - `ownerId` debe existir en `tenantId` con `deletedAt === null` (si no, `404` `OWNER_NOT_FOUND`).
   - `petId` debe existir en `tenantId` con `deletedAt === null` (si no, `404` `PET_NOT_FOUND`).
   - Si `pet.ownerId !== ownerId`, rechazar con `409 Conflict` (`PET_OWNER_MISMATCH`).
   - Si `pet.status !== 'ACTIVE'`, rechazar con `409 Conflict` (`PET_NOT_ACTIVE`).
   - Al crear o reprogramar, `startAt` no puede estar en el pasado aplicando una tolerancia de 5 minutos (`startAt >= now() - 5 min`), respondiendo `400 Bad Request` (`VALIDATION_ERROR`) en caso contrario; `durationMinutes` debe estar en `5..480`.
3. **Prevención de solapamiento por veterinario (`FR-02.3`)**:
   - Dos citas se solapan si comparten `tenantId` y `veterinarianId` y sus intervalos semiabiertos `[startAt, endAt)` se intersecan (`existing.startAt < newEndAt && existing.endAt > newStartAt`). Las citas contiguas (`09:00–09:30` y `09:30–10:00`) **no** se solapan.
   - Al reprogramar, la propia cita editada se excluye de la comprobación.
   - Solo bloquean disponibilidad las citas activas en estado `SCHEDULED`, `CONFIRMED` o `IN_PROGRESS`; las citas `COMPLETED`, `CANCELLED` y `NO_SHOW` **no** bloquean disponibilidad.
   - Cualquier solapamiento responde `409 Conflict` (`APPOINTMENT_OVERLAP`).
4. **Ciclo de vida y transiciones permitidas (`FR-02.4`)**:
   - `SCHEDULED` -> `CONFIRMED` | `IN_PROGRESS` | `CANCELLED` | `NO_SHOW`
   - `CONFIRMED` -> `IN_PROGRESS` | `CANCELLED` | `NO_SHOW`
   - `IN_PROGRESS` -> `COMPLETED` | `CANCELLED`
   - `COMPLETED`, `CANCELLED`, `NO_SHOW` son estados terminales (ninguna transición saliente permitida; por ejemplo, `CANCELLED` -> `COMPLETED` está estrictamente prohibida).
   - Toda transición inválida responde `409 Conflict` (`INVALID_APPOINTMENT_TRANSITION`).
5. **Reprogramación, cancelación e historial (`FR-02.5`, `BR-03`)**:
   - Pasar a `CANCELLED` exige `cancellationReason` no vacío (`400 Bad Request`, `VALIDATION_ERROR`).
   - No se puede editar ni reprogramar una cita en estado terminal (`COMPLETED`, `CANCELLED`, `NO_SHOW`) (`409 Conflict`, `INVALID_APPOINTMENT_TRANSITION`).
   - Al reprogramar `startAt`, `durationMinutes` o `veterinarianId` sobre una cita en estado `CONFIRMED`, su estado revierte automáticamente a `SCHEDULED` (reflejando `previousStatus: 'CONFIRMED'`, `newStatus: 'SCHEDULED'` en el historial). Si solo se modifican `reason`, `notes`, `ownerId` o `petId`, conserva `CONFIRMED`.
   - `rescheduleReason` es opcional (`<= 500` caracteres).
   - Toda creación, reprogramación, cambio de estado o cancelación genera de forma atómica un registro inmutable en `AppointmentChangeHistory`.
6. **Control de acceso basado en roles (RBAC) y paginación estándar**:
   - Todos los endpoints requieren JWT válido (`BearerAuth`, `401 Unauthorized` si falta o es inválido) y están habilitados para `ADMIN`, `VET` y `RECEPTIONIST` sobre todas las citas del mismo `tenantId`.
   - `GET /api/v1/appointments` y `GET /api/v1/appointments/{appointmentId}/history` usan `?page=1&limit=20` (máx. `100`) y retornan `{ data: [...], meta: { page, limit, total, totalPages } }`.
   - Todos los timestamps de la API operan en ISO-8601 UTC; el frontend utiliza `Tenant.timezone` para calcular límites diarios/semanales y formatear fechas/horas mediante `Intl.DateTimeFormat`.

---

## 6. Requisitos multilenguaje (`es` / `en`)

- **Backend**:
  - Resolver idioma mediante `resolveLocale(Accept-Language)` con respaldo al locale del usuario/tenant y `'es'`.
  - Retornar códigos estables en inglés (`SCREAMING_SNAKE_CASE`) en `error.code` y mensajes localizados en `error.message` y `error.details[].message`.
  - Enums almacenados y transportados en inglés (`AppointmentStatus`, `AppointmentChangeAction`).
- **Frontend**:
  - Cero textos visibles codificados en componentes; todas las etiquetas, estados de cita, acciones de historial, filtros y errores de validación viven en `packages/frontend/messages/es.json` y `en.json` bajo el namespace `appointments` (y `common`) con paridad estricta de claves.
  - Formatear fechas y horas (`startAt`, `endAt`, `changedAt`) mediante `Intl.DateTimeFormat` vinculado al locale activo, y duraciones/conteos mediante `Intl.NumberFormat`.
  - Conmutación dinámica de idioma con `LanguageSwitcher` sin perder el contexto ni los filtros activos de agenda.

---

## 7. Lista de Historias de Usuario

| ID | Título | Prioridad | Dependencias | Archivo |
| :--- | :--- | :--- | :--- | :--- |
| `US-001` | Reserva de cita veterinaria con validación de propiedad y solapamiento | `high` | `none` (requiere datos de `MOD-01`) | [`US-001-book-appointment.md`](./user-stories/US-001-book-appointment.md) |
| `US-002` | Listado paginado, filtros de agenda y detalle de cita | `high` | `US-001` | [`US-002-list-and-view-appointment.md`](./user-stories/US-002-list-and-view-appointment.md) |
| `US-003` | Reprogramación y edición de cita veterinaria | `medium` | `US-002` | [`US-003-reschedule-appointment.md`](./user-stories/US-003-reschedule-appointment.md) |
| `US-004` | Gestión del ciclo de vida y cancelación con motivo | `high` | `US-002` | [`US-004-manage-appointment-lifecycle-and-cancellation.md`](./user-stories/US-004-manage-appointment-lifecycle-and-cancellation.md) |
| `US-005` | Consulta del historial auditable de cambios de la cita | `medium` | `US-003`, `US-004` | [`US-005-view-appointment-change-history.md`](./user-stories/US-005-view-appointment-change-history.md) |

---

## 8. Decisiones Arquitectónicas Resueltas (ex `OPEN_QUESTION`)

Todas las preguntas abiertas fueron confirmadas y reflejadas en [`contracts/openapi.yaml`](./contracts/openapi.yaml) y `@vetflow/shared`:

1. **`OPEN_QUESTION-01` (Resuelta — Dependencias `MOD-00`/`MOD-01` y elegibilidad de `veterinarianId`)**: Con `000-auth-and-tenants` (`ADR-001`) y `001-owners-and-pets` en estado `ready`, `veterinarianId` debe pertenecer al mismo `tenantId` con `status = 'ACTIVE'` y `deletedAt === null` (`404 VETERINARIAN_NOT_FOUND` si no existe o es de otra clínica) y tener rol exclusivamente `VET` (`409 Conflict`, `VETERINARIAN_ROLE_INVALID` para `ADMIN` o `RECEPTIONIST`).
2. **`OPEN_QUESTION-02` (Resuelta — Matriz de transiciones y estados terminales)**: Se confirma el grafo pragmático (`SCHEDULED -> CONFIRMED | IN_PROGRESS | CANCELLED | NO_SHOW`, `CONFIRMED -> IN_PROGRESS | CANCELLED | NO_SHOW`, `IN_PROGRESS -> COMPLETED | CANCELLED`), siendo `COMPLETED`, `CANCELLED` y `NO_SHOW` estados terminales que impiden cualquier transición o reprogramación posterior (`409 INVALID_APPOINTMENT_TRANSITION`).
3. **`OPEN_QUESTION-03` (Resuelta — Citas `COMPLETED` frente a solapamientos)**: Solo bloquean disponibilidad las citas activas en estado `SCHEDULED`, `CONFIRMED` o `IN_PROGRESS`. `COMPLETED`, `CANCELLED` y `NO_SHOW` no generan solapamiento.
4. **`OPEN_QUESTION-04` (Resuelta — Fechas pasadas y reprogramación de cita `CONFIRMED`)**: Se rechaza `startAt` en el pasado al crear o reprogramar (`400 VALIDATION_ERROR`, con tolerancia de reloj de 5 minutos: `startAt >= now() - 5m`). Si se modifica `startAt`, `durationMinutes` o `veterinarianId` de una cita `CONFIRMED`, el estado revierte automáticamente a `SCHEDULED` registrándolo en el historial.
5. **`OPEN_QUESTION-05` (Resuelta — Zona horaria de clínica, duración y motivo)**: La API opera en ISO-8601 UTC (`startAt`, `endAt`, `from`, `to`) y el frontend aplica `Tenant.timezone` (`MOD-00`) para límites diarios/semanales y formato `Intl.DateTimeFormat`. `durationMinutes` se valida en `5..480` y `rescheduleReason` es opcional (`<= 500` caracteres).
6. **`OPEN_QUESTION-06` (Resuelta — Permisos RBAC en agenda)**: `ADMIN`, `VET` y `RECEPTIONIST` pueden listar, consultar, crear, reprogramar y transicionar/cancelar cualquier cita dentro de su clínica (`tenantId`).
