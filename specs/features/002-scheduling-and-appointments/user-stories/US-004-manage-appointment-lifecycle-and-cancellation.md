---
id: US-004
prd_ref: 002-scheduling-and-appointments
fr_refs: [FR-02.4, FR-02.5, BR-01, BR-03, BR-04]
depends_on: [US-002]
priority: high
---

# US-004: Gestión del ciclo de vida y cancelación con motivo

## Narrativa
- **Como** miembro del equipo de la clínica (`ADMIN`, `VET`, `RECEPTIONIST`)
- **Quiero** avanzar el estado de una cita (`CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `NO_SHOW`) o cancelarla registrando un motivo obligatorio
- **Para** reflejar con precisión la atención clínica y liberar la disponibilidad de agenda ante cancelaciones o ausencias.

## Criterios de Aceptación

1. **Camino feliz — Transiciones válidas de estado y registro en historial**
   - **Dado** una cita en el tenant `T1` en estado `SCHEDULED`
   - **Cuando** el usuario ejecuta `PATCH /api/v1/appointments/{appointmentId}/status` siguiendo el flujo permitido (por ejemplo `SCHEDULED` -> `CONFIRMED` -> `IN_PROGRESS` -> `COMPLETED`, o `NO_SHOW`)
   - **Entonces** el sistema actualiza `status`, `updatedBy` y `updatedAt`, crea una entrada `STATUS_CHANGED` en `AppointmentChangeHistory` y responde HTTP `200 OK` con la cita actualizada y su insignia traducida en la interfaz (`es`/`en`).

2. **Cancelación con motivo obligatorio (`FR-02.5`)**
   - **Dado** una cita activa (`SCHEDULED`, `CONFIRMED` o `IN_PROGRESS`) en el tenant `T1`
   - **Cuando** el usuario solicita `PATCH /api/v1/appointments/{appointmentId}/status` con `status = "CANCELLED"` sin `cancellationReason` (o vacío), frente a enviarlo con un `cancellationReason` válido
   - **Entonces** sin motivo responde HTTP `400 Bad Request` (`VALIDATION_ERROR`) localizado; con motivo válido guarda `status = "CANCELLED"` y `cancellationReason`, registra la entrada `CANCELLED` en el historial, libera el rango horario para futuras reservas y retorna HTTP `200 OK`.

3. **Prohibición de transiciones inválidas (`FR-02.4`)**
   - **Dado** una cita en estado `CANCELLED` (o `COMPLETED` o `NO_SHOW`)
   - **Cuando** se envía `PATCH /api/v1/appointments/{appointmentId}/status` intentando pasar a `COMPLETED` (o cualquier otra transición no permitida)
   - **Entonces** el sistema rechaza la operación con HTTP `409 Conflict` y `{ error: { code: "INVALID_APPOINTMENT_TRANSITION", message, details } }` localizado según `Accept-Language`, y la UI únicamente ofrece acciones válidas para el estado actual (`BR-04`).

## Notas Técnicas
- **Endpoints**: `PATCH /api/v1/appointments/{appointmentId}/status`
- **Roles RBAC**: `ADMIN`, `VET`, `RECEPTIONIST` (confirmado en `OPEN_QUESTION-06`).
- **Namespaces i18n**: `appointments`, `common`
- **Estados terminales**: `COMPLETED`, `CANCELLED`, `NO_SHOW` (`OPEN_QUESTION-02` y `OPEN_QUESTION-03` confirmadas).
