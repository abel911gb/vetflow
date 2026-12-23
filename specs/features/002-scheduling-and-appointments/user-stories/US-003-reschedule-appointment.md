---
id: US-003
prd_ref: 002-scheduling-and-appointments
fr_refs: [FR-02.2, FR-02.3, FR-02.5, BR-01, BR-03, BR-04]
depends_on: [US-002]
priority: medium
---

# US-003: Reprogramación y edición de cita veterinaria

## Narrativa
- **Como** recepcionista, veterinario o administrador de la clínica (`ADMIN`, `VET`, `RECEPTIONIST`)
- **Quiero** reprogramar la fecha, hora, duración o veterinario asignado de una cita activa (y editar su motivo, notas o mascota/propietario)
- **Para** adaptar la agenda ante cambios del cliente o disponibilidad clínica conservando las validaciones y el historial de cambios.

## Criterios de Aceptación

1. **Camino feliz — Reprogramación válida sin falso auto-solapamiento y reversión desde `CONFIRMED`**
   - **Dado** una cita activa `A1` (`SCHEDULED` o `CONFIRMED`) para `V1` de `09:00` a `09:30` UTC
   - **Cuando** se envía `PATCH /api/v1/appointments/{appointmentId}` cambiando `startAt` a `09:15` UTC y `durationMinutes` a `30` (o cambiando `veterinarianId` a `V2`) con un `rescheduleReason` opcional
   - **Entonces** el sistema excluye a `A1` de la comprobación de solapamiento, valida que `startAt` no esté en el pasado (`>= now() - 5 min`) y no exista conflicto con otras citas activas, si `A1` estaba `CONFIRMED` revierte su estado a `SCHEDULED` (manteniéndolo si solo cambian `reason`, `notes`, `ownerId` o `petId`), actualiza `endAt`, `updatedBy` y `updatedAt`, registra una entrada `RESCHEDULED` en `AppointmentChangeHistory` con valores anteriores/nuevos y retorna HTTP `200 OK`.

2. **Re-validación de solapamiento, rol de veterinario y pertenencia mascota-propietario al editar (`FR-02.2`, `FR-02.3`)**
   - **Dado** una cita activa `A1` en el tenant `T1`
   - **Cuando** se intenta reprogramar `A1` a un rango horario ocupado por otra cita `A2` (`SCHEDULED`, `CONFIRMED` o `IN_PROGRESS`) del mismo veterinario, asignar un `veterinarianId` sin rol `VET`, o cambiar `petId`/`ownerId` hacia una combinación donde la mascota no pertenece al propietario
   - **Entonces** el sistema rechaza la actualización con HTTP `409 Conflict` (`APPOINTMENT_OVERLAP`, `VETERINARIAN_ROLE_INVALID` o `PET_OWNER_MISMATCH`) localizado según `Accept-Language` y no altera la cita ni genera entradas de historial.

3. **Bloqueo de reprogramación en estados terminales (`FR-02.4`, `FR-02.5`)**
   - **Dado** una cita en estado terminal (`COMPLETED`, `CANCELLED` o `NO_SHOW`)
   - **Cuando** un usuario intenta modificarla vía `PATCH /api/v1/appointments/{appointmentId}`
   - **Entonces** el sistema rechaza la operación con HTTP `409 Conflict` (`INVALID_APPOINTMENT_TRANSITION`) y mensaje traducido, y el formulario/modal de edición en la interfaz mantiene deshabilitada la reprogramación mostrando el motivo localizado (`BR-04`).

## Notas Técnicas
- **Endpoints**: `PATCH /api/v1/appointments/{appointmentId}`
- **Roles RBAC**: `ADMIN`, `RECEPTIONIST`, `VET` (confirmado en `OPEN_QUESTION-06`).
- **Namespaces i18n**: `appointments`, `common`
- **Decisiones confirmadas**: `OPEN_QUESTION-04` (reversión `CONFIRMED -> SCHEDULED` al cambiar horario/duración/veterinario y validación de fecha no pasada con tolerancia de 5 min) y `OPEN_QUESTION-05` (`rescheduleReason` opcional).
