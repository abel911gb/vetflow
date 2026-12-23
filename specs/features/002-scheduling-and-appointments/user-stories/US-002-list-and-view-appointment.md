---
id: US-002
prd_ref: 002-scheduling-and-appointments
fr_refs: [FR-02.1, BR-01, BR-04]
depends_on: [US-001]
priority: high
---

# US-002: Listado paginado, filtros de agenda y detalle de cita

## Narrativa
- **Como** recepcionista, veterinario o administrador de la clínica (`ADMIN`, `VET`, `RECEPTIONIST`)
- **Quiero** consultar la agenda de citas paginada y filtrada por fecha, veterinario, estado, propietario o mascota, y ver el detalle completo de una cita
- **Para** organizar la jornada clínica diaria y preparar cada atención.

## Criterios de Aceptación

1. **Camino feliz — Listado paginado y filtros operativos**
   - **Dado** múltiples citas en el tenant `T1` (y citas en el tenant `T2`) con distintos veterinarios, fechas y estados
   - **Cuando** un usuario de `T1` consulta `GET /api/v1/appointments?from=2026-12-22T00:00:00Z&to=2026-12-22T23:59:59Z&veterinarianId=V1&status=SCHEDULED&page=1&limit=20`
   - **Entonces** la API retorna HTTP `200 OK` con `{ data: [...citas filtradas de T1...], meta: { page: 1, limit: 20, total, totalPages } }` ordenadas cronológicamente por `startAt`, incluyendo resúmenes de propietario, mascota y veterinario, y sin exponer citas de `T2`.

2. **Consulta de detalle y aislamiento multi-tenant**
   - **Dado** una cita existente en `T1` y otra cita `A2` perteneciente a `T2` (o un `appointmentId` inexistente)
   - **Cuando** un usuario de `T1` solicita `GET /api/v1/appointments/{appointmentId}`
   - **Entonces** retorna HTTP `200 OK` para la cita de `T1` con todos sus datos, y HTTP `404 Not Found` (`APPOINTMENT_NOT_FOUND`) para `A2` o IDs inexistentes con mensaje localizado según `Accept-Language`.

3. **Estados explícitos de UI (`loading`, `empty`, `error`) y formato `Intl` (`BR-04`)**
   - **Dado** un usuario visualizando la agenda o el detalle de una cita en español o inglés
   - **Cuando** la consulta está cargando, no existen citas para los filtros aplicados o falla la petición, o cuando alterna el `LanguageSwitcher`
   - **Entonces** la UI muestra estados internacionalizados de `loading`, `empty` y `error` sin textos codificados, traduce las insignias de `AppointmentStatus` (`Programada`/`Scheduled`, `Confirmada`/`Confirmed`, etc.) y formatea fechas, horas y duraciones con `Intl.DateTimeFormat` (usando `Tenant.timezone` de `MOD-00`) e `Intl.NumberFormat` según el locale activo.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/appointments`, `GET /api/v1/appointments/{appointmentId}`
- **Roles RBAC**: `ADMIN`, `VET`, `RECEPTIONIST`
- **Namespaces i18n**: `appointments`, `common`
- **Paginación**: Reutilizar `PaginationQuerySchema` y `createPaginatedResponseSchema` de `@vetflow/shared`.
