# PRD-002: Agenda y Citas (`MOD-02`)

- **ID**: `002-scheduling-and-appointments`
- **Módulo**: `MOD-02` (Prioridad MVP)
- **Estado**: `draft`
- **Contrato asociado**: [`contracts/openapi.yaml`](./contracts/openapi.yaml)
- **Intake de origen**: [`specs/features/_incoming/002-scheduling-and-appointments.md`](../_incoming/002-scheduling-and-appointments.md)
- **Dependencia de dominio**: [`001-owners-and-pets`](../001-owners-and-pets/prd.md) (`MOD-01` — entidades `Owner` y `Pet`)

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

### Infraestructura base y alineación con `MOD-01`
- Se reutilizan `SUPPORTED_LOCALES` (`['es', 'en']`), `DEFAULT_LOCALE = 'es'`, `PaginationQuerySchema`, `PaginationMetaSchema` y `ApiErrorEnvelopeSchema` de `packages/shared`, así como `resolveLocale` en `packages/backend` y `LanguageSwitcher` + `next-intl` en `packages/frontend`.
- Las referencias a `Owner` (`OwnerSummary`) y `Pet` (`PetSummary`, `PetStatus = ACTIVE`) se alinean con [`001-owners-and-pets/contracts/openapi.yaml`](../001-owners-and-pets/contracts/openapi.yaml). `packages/backend/prisma/schema.prisma` aún no contiene modelos de dominio.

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
| `veterinarianId` | UUID | Sí | Referencia al veterinario asignado dentro del mismo `tenantId`. |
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

1. **Aislamiento multi-tenant (`BR-01`)**: Toda lectura, filtro o mutación opera estrictamente sobre el `tenantId` del JWT. Intentar referenciar un `appointmentId`, `ownerId`, `petId` o `veterinarianId` de otro tenant responde `404 Not Found`.
2. **Validación de propiedad y estado activo (`FR-02.2`)**:
   - `ownerId` debe existir en `tenantId` con `deletedAt === null` (si no, `404` `OWNER_NOT_FOUND`).
   - `petId` debe existir en `tenantId` con `deletedAt === null` (si no, `404` `PET_NOT_FOUND`).
   - Si `pet.ownerId !== ownerId`, rechazar con `409 Conflict` (`PET_OWNER_MISMATCH`).
   - Si `pet.status !== 'ACTIVE'`, rechazar con `409 Conflict` (`PET_NOT_ACTIVE`).
3. **Prevención de solapamiento por veterinario (`FR-02.3`)**:
   - Dos citas se solapan si comparten `tenantId` y `veterinarianId` y sus intervalos semiabiertos `[startAt, endAt)` se intersecan (`existing.startAt < newEndAt && existing.endAt > newStartAt`). Las citas contiguas (`09:00–09:30` y `09:30–10:00`) **no** se solapan.
   - Al reprogramar, la propia cita editada se excluye de la comprobación.
   - Las citas en estado `CANCELLED` o `NO_SHOW` no bloquean disponibilidad. (Ver `OPEN_QUESTION-03` sobre `COMPLETED`).
   - Cualquier solapamiento responde `409 Conflict` (`APPOINTMENT_OVERLAP`).
4. **Ciclo de vida y transiciones permitidas (`FR-02.4`)**:
   - `SCHEDULED` -> `CONFIRMED` | `IN_PROGRESS` | `CANCELLED` | `NO_SHOW`
   - `CONFIRMED` -> `IN_PROGRESS` | `CANCELLED` | `NO_SHOW`
   - `IN_PROGRESS` -> `COMPLETED` | `CANCELLED`
   - `COMPLETED`, `CANCELLED`, `NO_SHOW` son estados terminales (ninguna transición saliente permitida; por ejemplo, `CANCELLED` -> `COMPLETED` está estrictamente prohibida).
   - Toda transición inválida responde `409 Conflict` (`INVALID_APPOINTMENT_TRANSITION`). Ver `OPEN_QUESTION-02`.
5. **Reprogramación, cancelación e historial (`FR-02.5`, `BR-03`)**:
   - Pasar a `CANCELLED` exige `cancellationReason` no vacío (`400 Bad Request`, `VALIDATION_ERROR`).
   - No se puede reprogramar una cita en estado terminal (`COMPLETED`, `CANCELLED`, `NO_SHOW`) (`409 Conflict`, `INVALID_APPOINTMENT_TRANSITION`).
   - Toda creación, reprogramación, cambio de estado o cancelación genera de forma atómica un registro inmutable en `AppointmentChangeHistory`.
6. **Paginación estándar**: `GET /api/v1/appointments` y `GET /api/v1/appointments/{appointmentId}/history` usan `?page=1&limit=20` (máx. `100`) y retornan `{ data: [...], meta: { page, limit, total, totalPages } }`.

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

## 8. Preguntas Abiertas (`OPEN_QUESTION`)

> [!IMPORTANT]
> Las siguientes decisiones requieren confirmación humana antes de pasar este PRD a estado `ready` e iniciar la implementación.

1. **`OPEN_QUESTION-01` (Dependencia de `MOD-01`, `Tenant`/`User`/Veterinarios y elegibilidad de `veterinarianId`)**:
   - **Contexto**: `MOD-02` referencia `Owner` y `Pet` (`001-owners-and-pets`, actualmente en `draft`) y requiere un `veterinarianId` válido en el mismo tenant, mientras `packages/backend/prisma/schema.prisma` aún no define `Tenant` ni `User`.
   - **Pregunta**: ¿Deben resolverse primero los modelos `Tenant`/`User` y `001-owners-and-pets` antes de implementar `002-scheduling-and-appointments`? Además, ¿solo usuarios con rol `VET` pueden asignarse como `veterinarianId`, o también un `ADMIN` que atienda consultas?

2. **`OPEN_QUESTION-02` (Transiciones exactas permitidas en el ciclo de vida `FR-02.4`)**:
   - **Contexto**: `FR-02.4` indica `SCHEDULED -> CONFIRMED -> IN_PROGRESS -> COMPLETED | CANCELLED | NO_SHOW` y prohíbe `CANCELLED -> COMPLETED`.
   - **Pregunta**: ¿Confirmamos que `SCHEDULED` puede pasar directamente a `IN_PROGRESS` (p. ej., llegada sin confirmación previa), a `CANCELLED` y a `NO_SHOW`, o debe exigirse pasar por `CONFIRMED` antes de `IN_PROGRESS` / `NO_SHOW`? ¿Un estado terminal (`COMPLETED`, `CANCELLED`, `NO_SHOW`) prohíbe cualquier transición y reprogramación posterior?

3. **`OPEN_QUESTION-03` (Comportamiento de citas `COMPLETED` frente a solapamientos `FR-02.3`)**:
   - **Contexto**: `FR-02.3` impide dos citas activas solapadas para un mismo veterinario; `CANCELLED` y `NO_SHOW` liberan el horario.
   - **Pregunta**: ¿Las citas en estado `COMPLETED` deben bloquear la creación o reprogramación de otra cita en ese mismo rango horario pasado, o solo bloquean `SCHEDULED`, `CONFIRMED` e `IN_PROGRESS`?

4. **`OPEN_QUESTION-04` (Citas en el pasado y efecto de reprogramar una cita `CONFIRMED`)**:
   - **Contexto**: `FR-02.1` y `FR-02.5` cubren reserva y reprogramación sin especificar si se permiten fechas pasadas ni si el estado cambia al reprogramar.
   - **Pregunta**: ¿Debe rechazarse `startAt` en el pasado al crear o reprogramar (`400 VALIDATION_ERROR`), o se permite para carga histórica? Asimismo, al reprogramar `startAt` o `veterinarianId` de una cita `CONFIRMED`, ¿permanece `CONFIRMED` o debe volver automáticamente a `SCHEDULED`?

5. **`OPEN_QUESTION-05` (Zona horaria de clínica, límites de duración y motivo de reprogramación)**:
   - **Contexto**: Los contratos operan con timestamps UTC (`startAt`, `from`, `to`) y `durationMinutes`.
   - **Pregunta**: ¿El filtro diario de agenda (`from`, `to`) se evalúa directamente en ISO-8601 UTC enviado por el cliente (usando la zona horaria del navegador/clínica para calcular límites de día), o `Tenant` almacenará una zona horaria IANA propia? ¿Se aprueba el rango `5..480` minutos para `durationMinutes` y que el motivo de reprogramación (`rescheduleReason`) sea opcional?

6. **`OPEN_QUESTION-06` (Alcance de permisos RBAC por rol en agenda)**:
   - **Contexto**: El intake indica que `RECEPTIONIST`, `VET` o `ADMIN` pueden programar, listar, ver, reprogramar y cancelar citas.
   - **Pregunta**: ¿Cualquier `VET` puede reprogramar o cancelar citas asignadas a otro veterinario de la misma clínica, o un `VET` solo puede modificar/transicionar sus propias citas mientras `ADMIN` y `RECEPTIONIST` gestionan toda la agenda?
