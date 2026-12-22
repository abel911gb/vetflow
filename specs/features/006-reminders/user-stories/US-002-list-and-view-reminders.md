---
id: US-002
prd_ref: 006-reminders
fr_refs: [FR-06.1, FR-06.2, BR-01, BR-04]
depends_on: [US-001]
priority: high
---

# US-002: Listado paginado, filtros y detalle de recordatorios

## Narrativa
- **Como** miembro del equipo de la clínica (`RECEPTIONIST`, `VET`, `ADMIN`)
- **Quiero** listar de forma paginada los recordatorios filtrando por estado, canal, tipo, rango de fechas, propietario o mascota, y consultar su detalle completo
- **Para** supervisar los avisos pendientes, enviados y fallidos de la clínica.

## Criterios de Aceptación

1. **Camino feliz — Listado paginado con filtros y aislamiento multi-tenant**
   - **Dado** recordatorios en el tenant `T1` (y otros en `T2`) con distintos estados (`PENDING`, `SENT`, `FAILED`, `CANCELLED`), canales y fechas
   - **Cuando** un usuario de `T1` solicita `GET /api/v1/reminders?status=PENDING&channel=WHATSAPP&type=VACCINATION&from=...&to=...&page=1&limit=20`
   - **Entonces** la API responde HTTP `200 OK` con `{ data: [...recordatorios coincidentes de T1...], meta: { page: 1, limit: 20, total, totalPages } }` ordenados por `targetDate`, incluyendo resúmenes de propietario y mascota sin exponer datos de `T2`.

2. **Consulta de detalle y control entre tenants**
   - **Dado** un recordatorio existente en `T1` y otro `R2` perteneciente a `T2` (o un `reminderId` inexistente)
   - **Cuando** un usuario de `T1` solicita `GET /api/v1/reminders/{reminderId}`
   - **Entonces** retorna HTTP `200 OK` para el recordatorio de `T1` con mensaje renderizado, `targetLocale`, `retryCount` y metadatos de auditoría, y HTTP `404 Not Found` (`REMINDER_NOT_FOUND`) para `R2` o IDs inexistentes según `Accept-Language`.

3. **Estados explícitos de UI (`loading`, `empty`, `error`) y formato `Intl` (`BR-04`)**
   - **Dado** un usuario consultando la lista o el detalle de recordatorios en español o inglés
   - **Cuando** los datos están cargando, no hay resultados o falla la petición, o cuando alterna `LanguageSwitcher`
   - **Entonces** la UI renderiza estados internacionalizados (`loading`, `empty`, `error`), traduce tipos (`Vacunación`/`Vaccination`, `Desparasitación`/`Deworming`), canales y estados (`Pendiente`/`Pending`, `Enviado`/`Sent`, `Fallido`/`Failed`, `Cancelado`/`Cancelled`) y formatea fechas (`targetDate`, `sentAt`) con `Intl.DateTimeFormat`.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/reminders`, `GET /api/v1/reminders/{reminderId}`
- **Roles RBAC**: `ADMIN`, `VET`, `RECEPTIONIST`
- **Namespaces i18n**: `reminders`, `common`
- **Paginación**: Reutilizar `PaginationQuerySchema` y `createPaginatedResponseSchema` de `@vetflow/shared`.
