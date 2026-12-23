# PRD-003: Historias Clínicas e Informes Médicos (`MOD-03`)

- **ID**: `003-medical-reports`
- **Módulo**: `MOD-03` (Prioridad MVP)
- **Estado**: `ready`
- **Contrato asociado**: [`contracts/openapi.yaml`](./contracts/openapi.yaml)
- **Intake de origen**: [`specs/features/_incoming/003-medical-reports.md`](../_incoming/003-medical-reports.md)
- **Dependencias de dominio**: [`000-auth-and-tenants`](../000-auth-and-tenants/prd.md) (`MOD-00` — `User` y `BearerAuth`), [`001-owners-and-pets`](../001-owners-and-pets/prd.md) (`MOD-01` — entidad `Pet`), [`002-scheduling-and-appointments`](../002-scheduling-and-appointments/prd.md) (`MOD-02` — vínculo opcional `1:1` con `Appointment`)

---

## 1. Objetivo

Entregar el tercer módulo vertical del MVP de **VetFlow** (`MOD-03`): registro y gestión de historias clínicas por visita (`MedicalRecord`) con anamnesis, constantes vitales (`weightKg`, `temperatureC`), diagnósticos (`Diagnosis`), tratamientos (`Treatment`, incluidas vacunaciones clínicas) y notas internas; inmutabilidad clínica estricta una vez firmado el registro (`SIGNED`) mediante anexos (`Addendum`) con autoría y marca temporal UTC; y línea temporal clínica cronológica por mascota (`FR-03.3`). Todo el módulo garantiza aislamiento multi-tenant (`tenantId`), trazabilidad de auditoría (`BR-03`) y soporte bilingüe (`es` / `en`).

---

## 2. Alcance

### Incluido (In Scope)
- Creación, edición y descarte en borrador (`DRAFT`) de registros clínicos (`MedicalRecord`) vinculados obligatoriamente a una mascota (`Pet`) y opcionalmente a una cita (`Appointment`) del mismo tenant (`FR-03.1`).
- Captura de constantes vitales (`weightKg`, `temperatureC`), anamnesis, lista estructurada de diagnósticos (`Diagnosis`), lista estructurada de tratamientos/vacunaciones (`Treatment`) y notas internas (`internalNotes`).
- Firma y bloqueo definitivo (`SIGNED`) de registros clínicos (`FR-03.2`): una vez en estado `SIGNED`, el registro no puede editarse ni eliminarse (`409 Conflict`, `MEDICAL_RECORD_IMMUTABLE`).
- Adición y consulta paginada de anexos inmutables (`Addendum`) con autor (`createdBy`) y marca temporal UTC (`createdAt`) exclusivamente sobre registros `SIGNED` (`FR-03.2`).
- Consulta paginada de la línea temporal clínica cronológica por mascota (`GET /api/v1/pets/{petId}/medical-timeline`) combinando visitas, diagnósticos, vacunaciones, tratamientos y anexos (`FR-03.3`).
- Vistas de interfaz en Next.js (App Router): formulario de visita clínica, acción de firma/bloqueo con confirmación, compositor de anexos y línea temporal clínica de mascota con estados explícitos (`loading`, `empty`, `error`), formateo vía `Intl` y conmutación de idioma en tiempo real (`LanguageSwitcher`).

### Excluido (Out of Scope)
- Módulos de Fase 2: Inventario y deducción de stock (`MOD-04`), Facturación (`MOD-05`) y Recordatorios automáticos (`MOD-06`).
- Gestión de archivos adjuntos binarios (radiografías/PDFs), firma electrónica cualificada externa o plantillas configurables de documentos.
- Edición de datos demográficos de `Owner` o `Pet` desde este módulo (pertenecen a `MOD-01`).
- Implementación de código de aplicación dentro de `packages/` en esta fase de especificación.

### Infraestructura base y alineación con `MOD-00`, `MOD-01` y `MOD-02`
- Se reutilizan `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `PaginationQuerySchema`, `PaginationMetaSchema` y `ApiErrorEnvelopeSchema` de `packages/shared`, `resolveLocale` en `packages/backend` y `LanguageSwitcher` + `next-intl` en `packages/frontend`.
- De [`000-auth-and-tenants`](../000-auth-and-tenants/contracts/openapi.yaml) (`ready`, [`ADR-001`](../../../docs/adr/ADR-001-auth-and-multitenancy.md)), [`001-owners-and-pets`](../001-owners-and-pets/contracts/openapi.yaml) (`ready`) y [`002-scheduling-and-appointments`](../002-scheduling-and-appointments/contracts/openapi.yaml) (`ready`) se reutilizan directamente en `@vetflow/shared` los esquemas `PetSummarySchema`, `AppointmentSummarySchema` (`AppointmentStatus`) y `VeterinarianSummarySchema` (`UserSummary`). `packages/backend/prisma/schema.prisma` aún no contiene modelos de dominio.

---

## 3. Referencias (`FR-*` / `BR-*`)

| Código | Descripción de trazabilidad |
| :--- | :--- |
| `FR-03.1` | Registro de visita clínica (`MedicalRecord`): vinculado a una mascota y opcionalmente a una cita; incluye anamnesis, signos vitales (peso, temperatura), diagnóstico (`Diagnosis`), tratamiento (`Treatment`) y notas internas. |
| `FR-03.2` | Inmutabilidad clínica: una vez finalizado (`SIGNED`), un registro médico no puede eliminarse ni sobrescribirse; solo pueden añadirse anexos (`Addendum`) con autoría y marca temporal. |
| `FR-03.3` | Línea temporal clínica de la mascota: cronología que muestra todas las visitas, vacunaciones y tratamientos de una mascota. |
| `FR-01.2` | Referencia a entidad `Pet` (`MOD-01`). |
| `FR-02.1` | Referencia opcional a entidad `Appointment` (`MOD-02`). |
| `BR-01` | Aislamiento multi-tenant estricto: `tenantId` se deriva únicamente del token JWT autenticado, nunca del payload. |
| `BR-03` | Trazabilidad y auditoría: `createdBy`, `updatedBy`, `signedBy`, `signedAt`, `createdAt`, `updatedAt` en UTC y anexos inmutables. |
| `BR-04` | Soporte multilenguaje (`es` / `en`): cambio de idioma en tiempo real, errores API vía `Accept-Language`, formato de fechas y decimales con `Intl` y paridad de claves en `es.json` / `en.json`. |

---

## 4. Modelo de datos conceptual

### Entidad `MedicalRecord`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único generado por el servidor. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado, derivado del JWT). |
| `petId` | UUID | Sí | Mascota atendida dentro del mismo `tenantId` (`MOD-01`). |
| `appointmentId` | UUID \| null | No | Cita opcional asociada (`MOD-02`); si se informa, debe pertenecer al mismo `tenantId` y al mismo `petId`. |
| `veterinarianId` | UUID | Sí | Veterinario/autor responsable de la consulta dentro del mismo `tenantId` (asignado desde `currentUserId` del JWT al crear). |
| `visitDate` | DateTime (UTC) | Sí | Fecha/hora clínica de la visita (por defecto `now()` UTC al crear). |
| `recordType` | Enum `MedicalRecordType` | Sí | Valores en inglés: `CONSULTATION`, `VACCINATION`, `SURGERY`, `FOLLOW_UP`, `EMERGENCY`, `OTHER` (por defecto `CONSULTATION`). |
| `status` | Enum `MedicalRecordStatus` | Sí | Valores en inglés: `DRAFT`, `SIGNED` (por defecto `DRAFT`). |
| `anamnesis` | String (1..5000) | Sí | Motivo clínico, antecedentes y exploración inicial. |
| `weightKg` | Decimal (> 0) \| null | No | Peso registrado durante la visita en kilogramos. |
| `temperatureC` | Decimal (25..46) \| null | No | Temperatura corporal en grados Celsius (°C). |
| `diagnoses` | Array\<`Diagnosis`\> | Sí | Lista de diagnósticos clínicos (puede ser vacía en `DRAFT`). |
| `treatments` | Array\<`Treatment`\> | Sí | Lista de tratamientos, prescripciones o vacunaciones (puede ser vacía en `DRAFT`). |
| `internalNotes` | String (<=3000) \| null | No | Notas internas de uso clínico (no orientadas a impresión para el cliente). |
| `signedBy` | UUID \| null | No | Usuario que firmó y bloqueó el registro (`null` mientras es `DRAFT`). |
| `signedAt` | DateTime (UTC) \| null | No | Fecha/hora UTC de firma (`null` mientras es `DRAFT`). |
| `createdBy` | UUID | Sí | Usuario que creó el registro (`BR-03`). |
| `updatedBy` | UUID | Sí | Último usuario que modificó el registro (`BR-03`). |
| `createdAt` | DateTime (UTC) | Sí | Fecha/hora de creación. |
| `updatedAt` | DateTime (UTC) | Sí | Fecha/hora de última actualización. |

### Estructura embebida / subentidad `Diagnosis`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador de línea generado por el servidor. |
| `description` | String (1..500) | Sí | Descripción clínica del diagnóstico. |
| `code` | String (<=50) \| null | No | Código diagnóstico opcional (p. ej. estándar interno o CIE-Vet). |
| `isPrimary` | Boolean | Sí | Indica si es el diagnóstico principal (por defecto `false`). |

### Estructura embebida / subentidad `Treatment`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador de línea generado por el servidor. |
| `category` | Enum `TreatmentCategory` | Sí | Valores en inglés: `MEDICATION`, `VACCINATION`, `PROCEDURE`, `DIET`, `OTHER`. |
| `name` | String (1..200) | Sí | Nombre del tratamiento, fármaco, vacuna o procedimiento. |
| `dosage` | String (<=150) \| null | No | Dosis o pauta de administración (texto clínico; sin vínculo a SKU de `MOD-04`). |
| `frequency` | String (<=150) \| null | No | Frecuencia de administración. |
| `durationDays` | Integer (> 0) \| null | No | Duración en días cuando aplica. |
| `notes` | String (<=500) \| null | No | Observaciones o número de lote/observación de vacuna si aplica. |

### Entidad `Addendum`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único del anexo. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado). |
| `medicalRecordId` | UUID | Sí | Registro clínico `SIGNED` asociado. |
| `content` | String (1..4000) | Sí | Texto clínico complementario (inmutable tras crearse). |
| `createdBy` | UUID | Sí | Autor autenticado del anexo (`BR-03`). |
| `createdAt` | DateTime (UTC) | Sí | Marca temporal UTC de creación (`BR-03`). |

---

## 5. Reglas de negocio

1. **Aislamiento multi-tenant (`BR-01`)**: Todas las operaciones filtran por el `tenantId` del token JWT. Cualquier referencia a `petId`, `appointmentId` o `recordId` de otro tenant responde `404 Not Found`.
2. **Coherencia entre `Pet` y `Appointment` (`FR-03.1`)**:
   - `petId` debe existir en el mismo `tenantId` con `deletedAt === null` (`404` `PET_NOT_FOUND`), permitiéndose mascotas en estado `ACTIVE`, `DECEASED` o `INACTIVE`.
   - Si se envía `appointmentId`, la cita debe existir en el mismo `tenantId` (`404` `APPOINTMENT_NOT_FOUND`), pertenecer al mismo `petId` (`409 Conflict`, `APPOINTMENT_PET_MISMATCH`), no estar en estado `CANCELLED` ni `NO_SHOW` (`409 Conflict`, `APPOINTMENT_NOT_ELIGIBLE`) y no tener ya otro `MedicalRecord` vinculado (relación `1:1` opcional, `409 Conflict`, `APPOINTMENT_ALREADY_HAS_MEDICAL_RECORD`).
3. **Inmutabilidad clínica y completitud mínima tras firma (`FR-03.2`)**:
   - Solo un registro en estado `DRAFT` puede modificarse (`PATCH`) o descartarse físicamente (`DELETE`).
   - Al ejecutar la firma (`POST /api/v1/medical-records/{recordId}/sign`), el registro debe estar en `DRAFT`, tener `anamnesis` no vacía y al menos un `Diagnosis` o un `Treatment` (de lo contrario responde `409 Conflict`, `MEDICAL_RECORD_INCOMPLETE`). Al aprobarse, el estado cambia de forma irreversible de `DRAFT` a `SIGNED`, fijando `signedBy` y `signedAt` UTC.
   - Cualquier intento de `PATCH`, `DELETE` o doble firma sobre un registro `SIGNED` responde `409 Conflict` (`MEDICAL_RECORD_IMMUTABLE`).
4. **Anexos exclusivos de registros firmados (`FR-03.2`)**:
   - Solo se pueden agregar anexos (`Addendum`) cuando `medicalRecord.status === 'SIGNED'`. Si está en `DRAFT`, se responde `409 Conflict` (`MEDICAL_RECORD_NOT_SIGNED`).
   - Cada anexo registra `createdBy` y `createdAt` (UTC) del servidor y es inmutable (no existen endpoints `PATCH` ni `DELETE` de anexos).
5. **Control de acceso basado en roles (RBAC)**:
   - Escritura, edición, descarte, firma y creación de anexos (`POST`, `PATCH`, `DELETE`, `/sign`, `POST .../addendums`) están permitidos exclusivamente para `VET` y `ADMIN`; `RECEPTIONIST` recibe `403 Forbidden` (`FORBIDDEN`).
   - Lectura (`GET /medical-records`, `GET /medical-records/{recordId}`, `GET /medical-records/{recordId}/addendums`, `GET /pets/{petId}/medical-timeline`) está permitida para `VET`, `ADMIN` y `RECEPTIONIST`, pero cuando el solicitante tiene rol `RECEPTIONIST` el campo `internalNotes` se redacta obligatoriamente a `null`.
6. **Línea temporal clínica y paginación estándar (`FR-03.3`)**:
   - `GET /api/v1/pets/{petId}/medical-timeline` incluye por defecto tanto registros `SIGNED` como `DRAFT` (filtrables mediante `?status=` y `?recordType=`), ordenados cronológicamente de más reciente a más antiguo (`visitDate DESC`).
   - `GET /api/v1/medical-records`, `GET /api/v1/medical-records/{recordId}/addendums` y `GET /api/v1/pets/{petId}/medical-timeline` usan `?page=1&limit=20` (máx. `100`) y retornan `{ data: [...], meta: { page, limit, total, totalPages } }`.

---

## 6. Requisitos multilenguaje (`es` / `en`)

- **Backend**:
  - Resolver idioma mediante `resolveLocale(Accept-Language)` con respaldo al locale del usuario/tenant y `'es'`.
  - Mantener códigos de error estables en inglés (`SCREAMING_SNAKE_CASE`) en `error.code` y mensajes localizados en `error.message` y `error.details[].message`.
  - Enums almacenados y transportados en inglés (`MedicalRecordType`, `MedicalRecordStatus`, `TreatmentCategory`).
- **Frontend**:
  - Cero textos visibles codificados directamente; etiquetas de constantes vitales (`Peso (kg)` / `Weight (kg)`, `Temperatura (°C)` / `Temperature (°C)`), tipos de visita, categorías de tratamiento, insignias `Borrador`/`Draft` y `Firmado`/`Signed`, alertas de inmutabilidad y errores deben residir en `packages/frontend/messages/es.json` y `en.json` bajo el namespace `medicalRecords` (y `common`) con paridad estricta de claves.
  - Formatear fechas (`visitDate`, `signedAt`, `createdAt`) con `Intl.DateTimeFormat` y valores numéricos (`weightKg`, `temperatureC`) con `Intl.NumberFormat` vinculados al locale activo.
  - Cambio de idioma instantáneo mediante `LanguageSwitcher`.

---

## 7. Lista de Historias de Usuario

| ID | Título | Prioridad | Dependencias | Archivo |
| :--- | :--- | :--- | :--- | :--- |
| `US-001` | Creación, edición y descarte de borrador de historia clínica | `high` | `none` (lectura de `MOD-01`/`MOD-02`) | [`US-001-create-and-edit-draft-medical-record.md`](./user-stories/US-001-create-and-edit-draft-medical-record.md) |
| `US-002` | Listado paginado y consulta de detalle de historia clínica | `high` | `US-001` | [`US-002-view-and-list-medical-records.md`](./user-stories/US-002-view-and-list-medical-records.md) |
| `US-003` | Firma definitiva y bloqueo inmutable de historia clínica | `high` | `US-001` | [`US-003-sign-and-lock-medical-record.md`](./user-stories/US-003-sign-and-lock-medical-record.md) |
| `US-004` | Registro y consulta de anexos en historia clínica firmada | `medium` | `US-003` | [`US-004-append-medical-record-addendum.md`](./user-stories/US-004-append-medical-record-addendum.md) |
| `US-005` | Línea temporal clínica cronológica de la mascota | `high` | `US-002`, `US-004` | [`US-005-view-pet-clinical-timeline.md`](./user-stories/US-005-view-pet-clinical-timeline.md) |

---

## 8. Decisiones Arquitectónicas Resueltas (ex `OPEN_QUESTION`)

Todas las preguntas abiertas fueron confirmadas y reflejadas en [`contracts/openapi.yaml`](./contracts/openapi.yaml) y `@vetflow/shared`:

1. **`OPEN_QUESTION-01` (Resuelta — Dependencias `MOD-00`, `MOD-01` y `MOD-02`)**: `000-auth-and-tenants` (`ADR-001`), `001-owners-and-pets` y `002-scheduling-and-appointments` están en estado `ready`. `MOD-03` reutiliza `PetSummarySchema`, `AppointmentSummarySchema` y `VeterinarianSummarySchema` de `@vetflow/shared` y asigna `veterinarianId = currentUserId` desde el JWT.
2. **`OPEN_QUESTION-02` (Resuelta — Permisos RBAC para `RECEPTIONIST` y `ADMIN`)**: `VET` y `ADMIN` tienen acceso completo de lectura, creación, edición, descarte de `DRAFT`, firma (`SIGNED`) y creación de anexos. `RECEPTIONIST` tiene acceso de **solo lectura** en los endpoints `GET` redactando `internalNotes` a `null`, y recibe `403 Forbidden` en cualquier operación de escritura, firma o anexo.
3. **`OPEN_QUESTION-03` (Resuelta — `Diagnosis` y `Treatment` sin `MOD-04`)**: `diagnoses` y `treatments` (`TreatmentCategory`: `MEDICATION`, `VACCINATION`, `PROCEDURE`, `DIET`, `OTHER`) se modelan como colecciones estructuradas dentro de `MedicalRecord` con texto clínico libre, sin acoplarse a SKUs de `MOD-04`.
4. **`OPEN_QUESTION-04` (Resuelta — Estado de `Pet` y vínculo `1:1` con `Appointment`)**: Se permite crear `MedicalRecord` sobre mascotas no eliminadas (`deletedAt === null`) en estado `ACTIVE`, `DECEASED` o `INACTIVE`. El vínculo opcional con `appointmentId` exige relación `1:1` (`409 APPOINTMENT_ALREADY_HAS_MEDICAL_RECORD`) y rechaza citas `CANCELLED` o `NO_SHOW` (`409 APPOINTMENT_NOT_ELIGIBLE`).
5. **`OPEN_QUESTION-05` (Resuelta — Completitud mínima al firmar y descarte de `DRAFT`)**: Para firmar (`POST /sign`) se exige `anamnesis` no vacía y al menos un `Diagnosis` o un `Treatment` (`409 MEDICAL_RECORD_INCOMPLETE`). Los borradores (`DRAFT`) pueden descartarse físicamente mediante `DELETE` (`204 No Content`), mientras que los registros `SIGNED` devuelven `409 MEDICAL_RECORD_IMMUTABLE`.
6. **`OPEN_QUESTION-06` (Resuelta — Visibilidad y orden del Timeline `FR-03.3`)**: `GET /api/v1/pets/{petId}/medical-timeline` incluye por defecto registros `SIGNED` y `DRAFT` (filtrables mediante `?status=`) ordenados de más reciente a más antiguo (`visitDate DESC`).
