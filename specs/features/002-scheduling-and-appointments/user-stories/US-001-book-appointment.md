---
id: US-001
prd_ref: 002-scheduling-and-appointments
fr_refs: [FR-02.1, FR-02.2, FR-02.3, BR-01, BR-03, BR-04]
depends_on: none
priority: high
---

# US-001: Reserva de cita veterinaria con validación de propiedad y solapamiento

## Narrativa
- **Como** recepcionista, veterinario o administrador de la clínica (`ADMIN`, `VET`, `RECEPTIONIST`)
- **Quiero** programar una nueva cita indicando propietario, mascota, veterinario, fecha/hora de inicio, duración, motivo y notas opcionales
- **Para** agendar la atención veterinaria evitando errores de pertenencia y dobles reservas para un mismo veterinario.

## Criterios de Aceptación

1. **Camino feliz — Creación de cita válida con auditoría e historial inicial**
   - **Dado** un propietario activo `O1`, una mascota `ACTIVE` `P1` perteneciente a `O1` y un veterinario `V1` dentro del mismo tenant `T1`
   - **Cuando** el usuario envía `POST /api/v1/appointments` con `{ ownerId: O1, petId: P1, veterinarianId: V1, startAt, durationMinutes: 30, reason, notes }` (o completa el formulario de nueva cita en la interfaz)
   - **Entonces** el sistema ignora cualquier `tenantId` externo, calcula `endAt = startAt + durationMinutes`, crea la cita en estado `SCHEDULED` con `createdBy` y `updatedBy` del JWT, registra la entrada inicial `CREATED` en `AppointmentChangeHistory`, retorna HTTP `201 Created` y muestra la confirmación traducida en el idioma activo.

2. **Rechazo por discrepancia entre mascota y propietario y elegibilidad de veterinario (`FR-02.2`)**
   - **Dado** un propietario `O1`, una mascota `P2` perteneciente a otro propietario `O2` dentro de `T1`, una mascota `P3` en estado `DECEASED`/`INACTIVE`, o un usuario `U1` con rol `RECEPTIONIST`/`ADMIN` en `T1`
   - **Cuando** se envía `POST /api/v1/appointments` combinando `ownerId = O1` con `petId = P2`/`P3`, o con `veterinarianId = U1`
   - **Entonces** el sistema rechaza la reserva con HTTP `409 Conflict` y código `PET_OWNER_MISMATCH`, `PET_NOT_ACTIVE` o `VETERINARIAN_ROLE_INVALID` respectivamente, con mensaje localizado según `Accept-Language` (`es` | `en`).

3. **Prevención de solapamiento horario para el veterinario (`FR-02.3`)**
   - **Dado** una cita activa existente (`SCHEDULED`, `CONFIRMED` o `IN_PROGRESS`) para el veterinario `V1` en el tenant `T1` de `10:00` a `10:30` UTC
   - **Cuando** se intenta crear otra cita para `V1` de `10:15` a `10:45` UTC
   - **Entonces** el sistema responde HTTP `409 Conflict` con `{ error: { code: "APPOINTMENT_OVERLAP", message, details } }` localizado; mientras que una cita contigua de `10:30` a `11:00` UTC o para otro veterinario `V2` sí se permite (`201 Created`).

4. **Aislamiento multi-tenant, fecha no pasada y validación bilingüe (`BR-01`, `BR-04`)**
   - **Dado** un usuario en `T1` que envía un `ownerId`, `petId` o `veterinarianId` perteneciente a `T2`, o datos inválidos (`durationMinutes < 5` o `> 480`, `reason` vacío o `startAt` en el pasado más allá de 5 minutos) con `Accept-Language: en` (o `es`)
   - **Cuando** procesa la petición el backend o cambia el selector `LanguageSwitcher` en el formulario
   - **Entonces** los recursos de otro tenant devuelven `404 Not Found`, los errores de esquema/fecha devuelven `400 Bad Request` (`VALIDATION_ERROR`) en el idioma solicitado y las etiquetas del formulario se actualizan en tiempo real entre español e inglés sin perder los campos ingresados.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/appointments`
- **Roles RBAC**: `ADMIN`, `RECEPTIONIST`, `VET` (confirmado en `OPEN_QUESTION-06`; `veterinarianId` debe tener rol `VET` y estado `ACTIVE`).
- **Dependencia de dominio**: Lectura/validación contra `User` (`000-auth-and-tenants`) y `Owner`/`Pet` (`001-owners-and-pets`).
- **Namespaces i18n**: `appointments`, `owners`, `pets`, `common`.
