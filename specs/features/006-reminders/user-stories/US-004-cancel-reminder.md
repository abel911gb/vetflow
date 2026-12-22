---
id: US-004
prd_ref: 006-reminders
fr_refs: [FR-06.2, BR-01, BR-03, BR-04]
depends_on: [US-002]
priority: medium
---

# US-004: Cancelación de recordatorio y protección de estados terminales

## Narrativa
- **Como** miembro del equipo de la clínica (`RECEPTIONIST`, `VET`, `ADMIN`)
- **Quiero** cancelar un recordatorio pendiente (`PENDING`) o fallido (`FAILED`) impidiendo que se envíe
- **Para** evitar comunicaciones innecesarias o erróneas manteniendo la trazabilidad y el respeto a estados terminales.

## Criterios de Aceptación

1. **Camino feliz — Cancelación válida de recordatorio `PENDING` o `FAILED`**
   - **Dado** un recordatorio `R1` en estado `PENDING` (o `FAILED`) dentro del tenant `T1`
   - **Cuando** un usuario autorizado envía `POST /api/v1/reminders/{reminderId}/cancel` (con `cancellationReason` opcional/indicado) o confirma la cancelación en la UI
   - **Entonces** el sistema cambia `status` a `"CANCELLED"`, registra `cancellationReason`, `updatedBy` y `updatedAt` (UTC), responde HTTP `200 OK` y la UI actualiza la insignia a `Cancelado`/`Cancelled`.

2. **Bloqueo de transiciones inválidas desde estados terminales (`SENT` y `CANCELLED`)**
   - **Dado** un recordatorio que ya se encuentra en estado `SENT` o `CANCELLED` en el tenant `T1`
   - **Cuando** cualquier usuario intenta cancelarlo nuevamente (`POST .../cancel`) o revertirlo a `PENDING`
   - **Entonces** la API responde HTTP `409 Conflict` con `{ error: { code: "INVALID_REMINDER_TRANSITION", message, details } }` localizado según `Accept-Language`, sin modificar el recordatorio.

3. **Aislamiento multi-tenant y confirmación bilingüe en UI (`BR-01`, `BR-04`)**
   - **Dado** un `reminderId` perteneciente a otro tenant `T2` o un usuario abriendo el diálogo de cancelación en español o inglés
   - **Cuando** invoca `POST .../cancel` sobre `T2` o alterna `LanguageSwitcher` en el modal
   - **Entonces** la API responde HTTP `404 Not Found` (`REMINDER_NOT_FOUND`) para `T2`, y la interfaz traduce dinámicamente la advertencia de cancelación, el campo de motivo y los botones de acción.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/reminders/{reminderId}/cancel`
- **Roles RBAC**: `ADMIN`, `VET`, `RECEPTIONIST`
- **Namespaces i18n**: `reminders`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-04` sobre obligatoriedad de `cancellationReason`.
