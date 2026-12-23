---
id: US-005
prd_ref: 002-scheduling-and-appointments
fr_refs: [FR-02.5, BR-01, BR-03, BR-04]
depends_on: [US-003, US-004]
priority: medium
---

# US-005: Consulta del historial auditable de cambios de la cita

## Narrativa
- **Como** miembro del equipo de la clínica (`ADMIN`, `VET`, `RECEPTIONIST`)
- **Quiero** consultar la línea temporal cronológica de cambios de una cita (creación, reprogramaciones, cambios de estado y cancelación con motivo)
- **Para** auditar quién y cuándo modificó la cita y conocer los motivos registrados.

## Criterios de Aceptación

1. **Camino feliz — Historial paginado y trazable de una cita**
   - **Dado** una cita `A1` en el tenant `T1` que fue creada (`CREATED`), reprogramada (`RESCHEDULED`) y luego cancelada (`CANCELLED`) con motivo
   - **Cuando** un usuario de `T1` consulta `GET /api/v1/appointments/{appointmentId}/history?page=1&limit=20` o abre la pestaña/sección de historial en el detalle de la cita
   - **Entonces** la API retorna HTTP `200 OK` con `{ data: [...entradas ordenadas cronológicamente...], meta }` mostrando `action`, `previousStatus`/`newStatus`, `previousStartAt`/`newStartAt`, `reason`, `changedBy` y `changedAt`.

2. **Aislamiento multi-tenant y recurso inexistente**
   - **Dado** un `appointmentId` inexistente o perteneciente a otro tenant `T2`
   - **Cuando** un usuario de `T1` solicita `GET /api/v1/appointments/{appointmentId}/history`
   - **Entonces** la API responde HTTP `404 Not Found` (`APPOINTMENT_NOT_FOUND`) con mensaje localizado según `Accept-Language`.

3. **Presentación bilingüe de acciones, motivos y fechas en la interfaz (`BR-04`)**
   - **Dado** entradas de historial renderizadas en el detalle de la cita
   - **Cuando** el usuario visualiza el historial en español o cambia el idioma a inglés mediante `LanguageSwitcher`
   - **Entonces** las etiquetas de acción (`Creada`/`Created`, `Reprogramada`/`Rescheduled`, `Cancelada`/`Cancelled`), nombres de estado y marcas temporales formateadas con `Intl.DateTimeFormat` se actualizan dinámicamente al idioma activo, manteniendo estados explícitos de `loading`, `empty` y `error`.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/appointments/{appointmentId}/history`
- **Roles RBAC**: `ADMIN`, `VET`, `RECEPTIONIST`
- **Namespaces i18n**: `appointments`, `common`
- **Inmutabilidad**: Los registros de `AppointmentChangeHistory` son de solo inserción (`append-only`), incluyendo transiciones automáticas `CONFIRMED -> SCHEDULED` tras reprogramación.
