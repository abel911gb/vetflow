# PRD-006: Recordatorios Automáticos y Seguimiento de Entregas (`MOD-06`)

- **ID**: `006-reminders`
- **Módulo**: `MOD-06` (Fase 2)
- **Estado**: `draft`
- **Contrato asociado**: [`contracts/openapi.yaml`](./contracts/openapi.yaml)
- **Intake de origen**: [`specs/features/_incoming/006-reminders.md`](../_incoming/006-reminders.md)
- **Dependencias de dominio**: [`001-owners-and-pets`](../001-owners-and-pets/prd.md) (`MOD-01` — `Owner`, `preferredLocale`, contacto y `Pet`), y vínculos opcionales con [`002-scheduling-and-appointments`](../002-scheduling-and-appointments/prd.md) (`MOD-02`) y [`003-medical-reports`](../003-medical-reports/prd.md) (`MOD-03`)

---

## 1. Objetivo

Entregar el módulo de Recordatorios de Fase 2 de **VetFlow** (`MOD-06`): programación de recordatorios automatizados o gestionados por el personal (`Reminder`) para vacunaciones, desparasitaciones, seguimientos clínicos y próximas citas a través de los canales `EMAIL`, `WHATSAPP` y `SMS`; seguimiento completo del ciclo de entrega (`PENDING` -> `SENT` | `FAILED` | `CANCELLED`) con auditoría de intentos y reintentos (`ReminderDeliveryAttempt`); y renderizado de mensajes en el idioma preferido del propietario (`Owner.preferredLocale`: `es` | `en`). Todo el módulo garantiza aislamiento multi-tenant (`tenantId`), trazabilidad (`BR-03`) y soporte bilingüe en UI y API (`BR-04`).

---

## 2. Alcance

### Incluido (In Scope)
- Programación, listado paginado (filtrable por `status`, `channel`, `type`, rango de `targetDate`, `ownerId` y `petId`), consulta de detalle y actualización en estado `PENDING` de recordatorios (`FR-06.1`).
- Validación de pertenencia entre `Owner` y `Pet` activos en el mismo tenant (`MOD-01`), validación opcional de `Appointment` (`MOD-02`) o `MedicalRecord` (`MOD-03`), y verificación de dato de contacto requerido en el propietario según el canal elegido (`email` para `EMAIL`; `phone` para `WHATSAPP` / `SMS`).
- Renderizado y previsualización de plantillas localizadas estrictamente en `Owner.preferredLocale` (`es` | `en`, respaldo `'es'`) (`FR-06.2`, `BR-04`).
- Seguimiento de ciclo de vida de entrega (`PENDING` -> `SENT` | `FAILED` | `CANCELLED`), flujo de reintentos desde `FAILED`, bloqueo de transiciones desde estados terminales `SENT` y `CANCELLED` (`409 Conflict`, `INVALID_REMINDER_TRANSITION`), y registro paginado de intentos (`ReminderDeliveryAttempt`) (`FR-06.2`).
- Vistas de interfaz en Next.js (App Router): listado y filtros de recordatorios, formulario de programación/edición, vista previa localizada del mensaje, historial de entregas/reintentos y acción de cancelación con estados explícitos (`loading`, `empty`, `error`), formateo vía `Intl` y conmutador de idioma (`LanguageSwitcher`).

### Excluido (Out of Scope)
- Mutaciones en Facturación (`MOD-05`) o Inventario (`MOD-04`).
- Campañas masivas de marketing, mensajería bidireccional (chat entrante de WhatsApp/SMS) o editor avanzado drag-and-drop de plantillas HTML.
- Implementación de código de aplicación dentro de `packages/` en esta fase de especificación.

### Infraestructura base y alineación entre módulos
- Se reutilizan `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `PaginationQuerySchema`, `PaginationMetaSchema` y `ApiErrorEnvelopeSchema` de `packages/shared`, `resolveLocale` en `packages/backend` y `LanguageSwitcher` + `next-intl` en `packages/frontend`.
- Los resúmenes `OwnerSummary` (incluido `preferredLocale`, `phone` y `email`), `PetSummary`, `AppointmentSummary` y `MedicalRecordSummary` se alinean con los contratos de `001-owners-and-pets`, `002-scheduling-and-appointments` y `003-medical-reports`.

---

## 3. Referencias (`FR-*` / `BR-*`)

| Código | Descripción de trazabilidad |
| :--- | :--- |
| `FR-06.1` | Programación de recordatorios (`Reminder`): programar recordatorios para vacunaciones, desparasitación, seguimientos o próximas citas con fecha objetivo y canal (`EMAIL`, `WHATSAPP`, `SMS`). |
| `FR-06.2` | Seguimiento de entregas: estados `PENDING` -> `SENT` \| `FAILED` \| `CANCELLED`, auditoría de reintentos y renderizado del mensaje en el idioma preferido del propietario (`es` \| `en`). |
| `FR-01.1`, `FR-01.2`, `FR-01.3`, `FR-02.1`, `FR-03.1` | Integración de lectura/referencia con `Owner` (`preferredLocale`, `email`, `phone`), `Pet`, `Appointment` y `MedicalRecord`. |
| `BR-01` | Aislamiento multi-tenant estricto: `tenantId` se deriva únicamente del token JWT autenticado, nunca del payload. |
| `BR-03` | Trazabilidad y auditoría: `createdBy`, `updatedBy`, marcas UTC y bitácora inmutable de intentos de entrega (`ReminderDeliveryAttempt`). |
| `BR-04` | Soporte multilenguaje (`es` / `en`): UI y errores API en el idioma del usuario (`Accept-Language`) y contenido del recordatorio renderizado en `Owner.preferredLocale`. |

---

## 4. Modelo de datos conceptual

### Entidad `Reminder`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único generado por el servidor. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado, derivado del JWT). |
| `ownerId` | UUID | Sí | Propietario activo (`deletedAt IS NULL`) del mismo `tenantId`. |
| `petId` | UUID | Sí | Mascota activa vinculada a `ownerId` dentro del mismo `tenantId`. |
| `appointmentId` | UUID \| null | No | Cita opcional (`MOD-02`) del mismo `tenantId`. |
| `medicalRecordId` | UUID \| null | No | Registro clínico opcional (`MOD-03`) del mismo `tenantId`. |
| `type` | Enum `ReminderType` | Sí | Valores en inglés: `VACCINATION`, `DEWORMING`, `FOLLOW_UP`, `APPOINTMENT`. |
| `channel` | Enum `ReminderChannel` | Sí | Valores en inglés: `EMAIL`, `WHATSAPP`, `SMS`. |
| `targetDate` | DateTime (UTC) | Sí | Fecha y hora objetivo programada para el envío. |
| `targetLocale` | Enum (`es` \| `en`) | Sí | Locale resuelto desde `Owner.preferredLocale` (respaldo `'es'`). |
| `customMessage` | String (<=1000) \| null | No | Mensaje o nota personalizada opcional ingresada por el personal. |
| `renderedSubject` | String (<=255) \| null | No | Asunto renderizado en `targetLocale` (aplica principalmente a `EMAIL`). |
| `renderedMessage` | String (1..2000) | Sí | Cuerpo del mensaje renderizado en `targetLocale`. |
| `status` | Enum `ReminderStatus` | Sí | Valores en inglés: `PENDING`, `SENT`, `FAILED`, `CANCELLED` (por defecto `PENDING`). |
| `retryCount` | Integer (>= 0) | Sí | Contador acumulado de reintentos ejecutados (por defecto `0`). |
| `lastAttemptAt` | DateTime (UTC) \| null | No | Marca temporal UTC del último intento de entrega. |
| `sentAt` | DateTime (UTC) \| null | No | Marca temporal UTC de entrega exitosa (`status = SENT`). |
| `failureReason` | String (<=500) \| null | No | Último motivo de error reportado cuando `status = FAILED`. |
| `cancellationReason` | String (<=500) \| null | No | Motivo registrado si el recordatorio fue cancelado (`CANCELLED`). |
| `createdBy` / `updatedBy` | UUID | Sí | Usuario creador y último modificador (`BR-03`). |
| `createdAt` / `updatedAt` | DateTime (UTC) | Sí | Marcas temporales UTC. |

### Entidad `ReminderDeliveryAttempt`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único del intento de entrega. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado). |
| `reminderId` | UUID | Sí | Recordatorio asociado. |
| `attemptNumber` | Integer (>= 1) | Sí | Número correlativo del intento para este recordatorio. |
| `channel` | Enum `ReminderChannel` | Sí | Canal utilizado en este intento. |
| `localeUsed` | Enum (`es` \| `en`) | Sí | Idioma usado al renderizar el mensaje enviado. |
| `recipientContact` | String (1..255) | Sí | Email o teléfono destino capturado en el momento del envío. |
| `renderedSubject` | String (<=255) \| null | No | Asunto enviado (si aplica). |
| `renderedMessage` | String (1..2000) | Sí | Mensaje exacto enviado o intentado. |
| `outcome` | Enum `DeliveryAttemptOutcome` | Sí | Valores en inglés: `SENT`, `FAILED`. |
| `providerMessageId` | String (<=255) \| null | No | Identificador devuelto por el proveedor cuando `outcome = SENT`. |
| `failureReason` | String (<=500) \| null | No | Detalle técnico/funcional cuando `outcome = FAILED`. |
| `triggeredBy` | UUID \| null | No | Usuario que ejecutó el envío/reintento manual, o `null` si fue worker automático. |
| `attemptedAt` | DateTime (UTC) | Sí | Marca temporal UTC del intento (inmutable). |

---

## 5. Reglas de negocio

1. **Aislamiento multi-tenant (`BR-01`)**: Todas las operaciones, consultas e intentos de entrega filtran por `tenantId` del JWT (o del job de clínica en workers). Cualquier referencia cruzada de otro tenant responde `404 Not Found`.
2. **Validación de `Owner`, `Pet` y contacto del canal (`FR-06.1`)**:
   - `ownerId` y `petId` deben existir y estar activos (`deletedAt === null`) en el mismo `tenantId` (`404` `OWNER_NOT_FOUND` / `PET_NOT_FOUND`), y `pet.ownerId === ownerId` (`409` `PET_OWNER_MISMATCH`).
   - Si `channel === 'EMAIL'`, el propietario debe tener un `email` válido no nulo; si `channel === 'WHATSAPP' | 'SMS'`, debe tener `phone` no vacío. En ausencia del dato de contacto requerido, responder `409 Conflict` (`OWNER_CHANNEL_CONTACT_MISSING`).
3. **Renderizado en el idioma del propietario (`FR-06.2`, `BR-04`)**:
   - El mensaje dirigido al cliente (`renderedSubject` y `renderedMessage`) se genera en `Owner.preferredLocale` (`'es'` o `'en'`, con respaldo `'es'`), independientemente del idioma en que el empleado tenga configurada su propia sesión UI (`Accept-Language`).
4. **Ciclo de vida y reintentos (`FR-06.2`)**:
   - Transiciones permitidas: `PENDING` -> `SENT` | `FAILED` | `CANCELLED`; y desde `FAILED` -> `PENDING` (reencolar) o intento directo `SENT` | `FAILED` o `CANCELLED`.
   - `SENT` y `CANCELLED` son estados terminales inmutables: cualquier transición saliente (como volver a `PENDING`) o edición (`PATCH`) responde `409 Conflict` (`INVALID_REMINDER_TRANSITION`).
   - Todo intento de envío o reintento crea un registro inmutable `ReminderDeliveryAttempt` e incrementa `retryCount` cuando corresponda.
5. **Paginación estándar**: `GET /api/v1/reminders` y `GET /api/v1/reminders/{reminderId}/attempts` usan `?page=1&limit=20` (máx. `100`) y retornan `{ data: [...], meta: { page, limit, total, totalPages } }`.

---

## 6. Requisitos multilenguaje (`es` / `en`)

- **Backend**:
  - Usar `resolveLocale(Accept-Language)` para localizar `error.message` y `error.details[].message` de la API (códigos estables en inglés `SCREAMING_SNAKE_CASE`).
  - Separar claramente el locale del operador (`Accept-Language` para errores/UI del panel) del locale del destinatario (`Owner.preferredLocale` para `renderedSubject` y `renderedMessage`).
  - Enums almacenados y transportados en inglés (`ReminderType`, `ReminderChannel`, `ReminderStatus`, `DeliveryAttemptOutcome`).
- **Frontend**:
  - Cero cadenas de texto visibles codificadas directamente; tipos (`Vacunación`/`Vaccination`, `Desparasitación`/`Deworming`, `Seguimiento`/`Follow-up`, `Cita`/`Appointment`), canales (`Email`, `WhatsApp`, `SMS`), estados (`Pendiente`/`Pending`, `Enviado`/`Sent`, `Fallido`/`Failed`, `Cancelado`/`Cancelled`) y mensajes de error residen en `packages/frontend/messages/es.json` y `en.json` bajo el namespace `reminders` (y `common`) con paridad estricta de claves.
  - Formatear fechas (`targetDate`, `sentAt`, `attemptedAt`) con `Intl.DateTimeFormat` acorde al locale activo de la UI, mientras la vista previa del mensaje muestra el texto renderizado en `Owner.preferredLocale` con un indicador del idioma destino.

---

## 7. Lista de Historias de Usuario

| ID | Título | Prioridad | Dependencias | Archivo |
| :--- | :--- | :--- | :--- | :--- |
| `US-001` | Programación y edición de recordatorio con validación de canal | `high` | `none` (lectura de `MOD-01`..`MOD-03`) | [`US-001-schedule-and-update-reminder.md`](./user-stories/US-001-schedule-and-update-reminder.md) |
| `US-002` | Listado paginado, filtros y detalle de recordatorios | `high` | `US-001` | [`US-002-list-and-view-reminders.md`](./user-stories/US-002-list-and-view-reminders.md) |
| `US-003` | Previsualización de mensaje renderizado según idioma del propietario | `medium` | `US-001` | [`US-003-render-localized-reminder-preview.md`](./user-stories/US-003-render-localized-reminder-preview.md) |
| `US-004` | Cancelación de recordatorio y protección de estados terminales | `medium` | `US-002` | [`US-004-cancel-reminder.md`](./user-stories/US-004-cancel-reminder.md) |
| `US-005` | Seguimiento de entregas, reintentos y bitácora de intentos | `high` | `US-002` | [`US-005-dispatch-retry-and-delivery-history.md`](./user-stories/US-005-dispatch-retry-and-delivery-history.md) |

---

## 8. Preguntas Abiertas (`OPEN_QUESTION`)

> [!IMPORTANT]
> Las siguientes decisiones requieren confirmación humana antes de pasar este PRD a estado `ready` e iniciar la implementación.

1. **`OPEN_QUESTION-01` (Proveedores externos para `EMAIL`, `WHATSAPP`, `SMS` y límite de reintentos)**:
   - **Contexto**: `FR-06.1` y `FR-06.2` cubren envío por `EMAIL`, `WHATSAPP` y `SMS` con reintentos auditables.
   - **Pregunta**: ¿Qué proveedores/adaptadores se integrarán inicialmente (p. ej. Resend/SMTP para `EMAIL`, Twilio/Meta Cloud API para `WHATSAPP`/`SMS`) y cuál es el límite máximo de reintentos automáticos (`maxRetries`, p. ej. `3`) antes de dejar el recordatorio en `FAILED` definitivo?

2. **`OPEN_QUESTION-02` (Permisos RBAC para envío manual `dispatch` y reintento `retry`)**:
   - **Contexto**: `Intake 006` señala que `RECEPTIONIST`, `VET` o `ADMIN` pueden programar, listar, ver y cancelar recordatorios, y pide aclarar permisos de envío/reintento manual.
   - **Pregunta**: ¿Los tres roles (`ADMIN`, `RECEPTIONIST`, `VET`) pueden ejecutar manualmente `POST .../dispatch` y `POST .../retry`, o el disparo/reintento manual se restringe a `ADMIN` y `RECEPTIONIST` (o solo `ADMIN`)?

3. **`OPEN_QUESTION-03` (Flujo de `retry` y edición de recordatorios en estado `FAILED`)**:
   - **Contexto**: Un recordatorio en `FAILED` puede reintentarse (`FR-06.2`), por ejemplo si falló temporalmente el proveedor o faltaba corregir el contacto.
   - **Pregunta**: Al invocar `POST /api/v1/reminders/{reminderId}/retry`, ¿el sistema debe reencolar el recordatorio volviendo a `PENDING` o ejecutar el intento de envío de inmediato pasando a `SENT` o `FAILED`? Asimismo, ¿se permite editar (`PATCH`) el `channel` o `targetDate` de un recordatorio que está en `FAILED` antes de reintentarlo?

4. **`OPEN_QUESTION-04` (Validación de `targetDate` en el pasado y `cancellationReason`)**:
   - **Contexto**: `FR-06.1` define una fecha objetivo para el recordatorio y `FR-06.2` incluye el estado `CANCELLED`.
   - **Pregunta**: ¿Debe rechazarse programar o reprogramar un recordatorio con `targetDate` anterior al momento actual (`400 VALIDATION_ERROR`), o se permite para envío inmediato? Además, al cancelar un recordatorio (`POST .../cancel`), ¿`cancellationReason` es opcional u obligatorio?

5. **`OPEN_QUESTION-05` (Disparo automático desde `MOD-02`/`MOD-03` y gestión de plantillas)**:
   - **Contexto**: Los recordatorios aplican a vacunaciones, desparasitación, seguimientos y citas próximas.
   - **Pregunta**: En la primera entrega de `MOD-06`, ¿los recordatorios se programan explícitamente vía API/UI sin acoplar todavía disparadores automáticos en `MOD-02`/`MOD-03`, y las plantillas bilingües (`es`/`en`) por `ReminderType` serán fijas en la aplicación o configurables por cada clínica (`Tenant`)?

6. **`OPEN_QUESTION-06` (Obligatoriedad de `petId` y cancelación automática ante citas canceladas)**:
   - **Contexto**: El intake contempla `Owner` y `Pet` activos con enlace opcional a `Appointment` o `MedicalRecord`.
   - **Pregunta**: ¿`petId` debe ser obligatorio en todo recordatorio o opcional (p. ej. recordatorios administrativos generales al propietario)? Y cuando un recordatorio de tipo `APPOINTMENT` apunta a un `appointmentId` que pasa a `CANCELLED` en `MOD-02`, ¿debe cancelarse automáticamente el recordatorio `PENDING` asociado?
