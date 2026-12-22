---
id: US-005
prd_ref: 006-reminders
fr_refs: [FR-06.2, BR-01, BR-03, BR-04]
depends_on: [US-002]
priority: high
---

# US-005: Seguimiento de entregas, reintentos y bitácora de intentos

## Narrativa
- **Como** miembro del equipo autorizado (y proceso automático de envíos)
- **Quiero** registrar el envío/fallo de recordatorios (`PENDING` -> `SENT` | `FAILED`), reintentar recordatorios fallidos (`FAILED`) y consultar la bitácora auditable de intentos
- **Para** asegurar la entregabilidad de los avisos y auditar cada intento con su canal, contacto, resultado y motivo de fallo.

## Criterios de Aceptación

1. **Camino feliz — Despacho de entrega y registro inmutable en `ReminderDeliveryAttempt`**
   - **Dado** un recordatorio `R1` en estado `PENDING` en el tenant `T1`
   - **Cuando** se ejecuta `POST /api/v1/reminders/{reminderId}/dispatch` (por operador autorizado) y el proveedor responde éxito o fallo
   - **Entonces** el sistema crea un registro `ReminderDeliveryAttempt` (`attemptNumber = 1`, `channel`, `localeUsed`, `recipientContact`, `renderedMessage`, `outcome: "SENT" | "FAILED"`, `providerMessageId` o `failureReason`, `triggeredBy`, `attemptedAt` UTC) y actualiza `R1.status` a `"SENT"` (`sentAt` UTC) o `"FAILED"` (`failureReason`, `lastAttemptAt`).

2. **Reintento auditable desde `FAILED` y prohibición sobre `SENT` / `CANCELLED`**
   - **Dado** un recordatorio `R1` en estado `FAILED` (`retryCount = 0`) y otro `R2` en estado `SENT` o `CANCELLED`
   - **Cuando** se invoca `POST /api/v1/reminders/{reminderId}/retry` sobre `R1` y sobre `R2`
   - **Entonces** en `R1` incrementa `retryCount` a `1`, registra el nuevo intento/reencolado con trazabilidad UTC y retorna HTTP `200 OK`; mientras que en `R2` rechaza la operación con HTTP `409 Conflict` (`INVALID_REMINDER_TRANSITION`) impidiendo regresar `SENT` o `CANCELLED` a `PENDING`.

3. **Bitácora paginada de intentos, permisos RBAC y UI bilingüe (`BR-04`)**
   - **Dado** múltiples intentos de entrega para `R1` en `T1`
   - **Cuando** un usuario autorizado consulta `GET /api/v1/reminders/{reminderId}/attempts?page=1&limit=20` o visualiza el historial en la interfaz en español o inglés
   - **Entonces** la API retorna `{ data: [...intentos ordenados cronológicamente...], meta }` (o `404` `REMINDER_NOT_FOUND` si pertenece a `T2`), la UI muestra estados `loading`/`empty`/`error`, traduce resultados (`Enviado`/`Sent`, `Fallido`/`Failed`) y formatea fechas con `Intl.DateTimeFormat`.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/reminders/{reminderId}/dispatch`, `POST /api/v1/reminders/{reminderId}/retry`, `GET /api/v1/reminders/{reminderId}/attempts`
- **Roles RBAC**: Lectura de intentos: `ADMIN`, `VET`, `RECEPTIONIST`. Envío/reintento manual: sujeto a `OPEN_QUESTION-02`.
- **Namespaces i18n**: `reminders`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-01` (`maxRetries` y proveedores) y `OPEN_QUESTION-03` (`retry` síncrono vs. reencolado a `PENDING`).
