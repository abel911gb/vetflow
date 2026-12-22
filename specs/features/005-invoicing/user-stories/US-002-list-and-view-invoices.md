---
id: US-002
prd_ref: 005-invoicing
fr_refs: [FR-05.1, BR-01, BR-04]
depends_on: [US-001]
priority: high
---

# US-002: Listado paginado, filtros y detalle de factura

## Narrativa
- **Como** administrador o recepcionista de la clínica (`ADMIN`, `RECEPTIONIST`)
- **Quiero** consultar el listado paginado de facturas filtrable por estado, propietario, cita, visita médica o rango de fechas y visualizar el desglose completo de una factura
- **Para** hacer seguimiento de cobros, verificar líneas facturadas y revisar el estado actual de cada factura.

## Criterios de Aceptación

1. **Camino feliz — Listado paginado con filtros y aislamiento multi-tenant**
   - **Dado** múltiples facturas en el tenant `T1` (y otras en `T2`) con distintos estados (`DRAFT`, `ISSUED`, `PAID`, `VOID`), propietarios y fechas
   - **Cuando** un usuario autorizado de `T1` solicita `GET /api/v1/invoices?status=ISSUED&ownerId=O1&from=...&to=...&page=1&limit=20`
   - **Entonces** la API retorna HTTP `200 OK` con `{ data: [...facturas coincidentes de T1...], meta: { page: 1, limit: 20, total, totalPages } }` ordenadas cronológicamente descendente, incluyendo resumen de propietario e importes totales, sin exponer datos de `T2`.

2. **Consulta de detalle y factura inexistente o de otro tenant**
   - **Dado** una factura existente en `T1` y otra `I2` perteneciente a `T2` (o un `invoiceId` inexistente)
   - **Cuando** un usuario autorizado de `T1` solicita `GET /api/v1/invoices/{invoiceId}`
   - **Entonces** retorna HTTP `200 OK` para la factura de `T1` con todas sus líneas (`SERVICE` y `PRODUCT`), subtotales, impuestos y trazabilidad de emisión/pago/anulación, y HTTP `404 Not Found` (`INVOICE_NOT_FOUND`) para `I2` o IDs inexistentes según `Accept-Language`.

3. **Estados explícitos de UI (`loading`, `empty`, `error`) y formato `Intl` (`BR-04`)**
   - **Dado** un usuario navegando en el listado o detalle de facturas en español o inglés
   - **Cuando** los datos están cargando, no hay resultados o falla la petición, o cuando alterna `LanguageSwitcher`
   - **Entonces** la interfaz renderiza estados internacionalizados (`loading`, `empty`, `error`), traduce los estados (`Borrador`/`Draft`, `Emitida`/`Issued`, `Pagada`/`Paid`, `Anulada`/`Void`) y formatea monedas, porcentajes y fechas mediante `Intl.NumberFormat` e `Intl.DateTimeFormat`.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/invoices`, `GET /api/v1/invoices/{invoiceId}`
- **Roles RBAC**: `ADMIN`, `RECEPTIONIST` (visibilidad de `VET` sujeta a `OPEN_QUESTION-03`).
- **Namespaces i18n**: `invoicing`, `common`
- **Paginación**: Reutilizar `PaginationQuerySchema` y `createPaginatedResponseSchema` de `@vetflow/shared`.
