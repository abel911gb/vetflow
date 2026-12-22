---
id: US-003
prd_ref: 005-invoicing
fr_refs: [FR-05.2, FR-05.3, FR-04.2, BR-01, BR-03, BR-04]
depends_on: [US-001]
priority: high
---

# US-003: Emisión de factura con deducción automática y atómica de stock

## Narrativa
- **Como** administrador o recepcionista de la clínica (`ADMIN`, `RECEPTIONIST`)
- **Quiero** emitir una factura en borrador (`DRAFT` -> `ISSUED`) para oficializarla y descontar automáticamente del inventario los productos incluidos
- **Para** garantizar consistencia entre las ventas facturadas y el stock real sin necesidad de registrar salidas manuales paralelas.

## Criterios de Aceptación

1. **Camino feliz — Emisión atómica y creación de movimientos `OUT` en `MOD-04`**
   - **Dado** una factura `I1` en estado `DRAFT` en el tenant `T1` con una línea `SERVICE` y dos líneas `PRODUCT` (`P1` con `currentStock = 10` y cantidad `2`; `P2` con `currentStock = 5` y cantidad `1`)
   - **Cuando** el usuario ejecuta `POST /api/v1/invoices/{invoiceId}/issue`
   - **Entonces** dentro de una misma transacción atómica el sistema asigna `invoiceNumber`, cambia `status` a `"ISSUED"`, registra `issuedBy` e `issuedAt` (UTC), crea dos registros `StockMovement` (`type: "OUT"`, `quantityDelta: -2` y `-1`) en `MOD-04` referenciando la factura, actualiza `P1.currentStock` a `8` y `P2.currentStock` a `4`, y retorna HTTP `200 OK`.

2. **Reversión completa ante stock insuficiente (`409 Conflict`, `INSUFFICIENT_STOCK`)**
   - **Dado** una factura `I1` en `DRAFT` con dos líneas `PRODUCT`: `P1` con stock suficiente y `P2` con `currentStock = 1` pero cantidad solicitada `3` (o la suma de dos líneas repetidas de `P2` supera `currentStock`)
   - **Cuando** se invoca `POST /api/v1/invoices/{invoiceId}/issue` con `Accept-Language: es` o `en`
   - **Entonces** la transacción se revierte íntegramente sin modificar el stock de `P1` ni crear movimientos parciales, manteniendo `I1` en `DRAFT`, y responde HTTP `409 Conflict` con `{ error: { code: "INSUFFICIENT_STOCK", message, details } }` indicando el producto afectado en el idioma resuelto.

3. **Bloqueo de emisión desde estados inválidos y feedback bilingüe en UI (`BR-04`)**
   - **Dado** una factura que ya está en estado `ISSUED`, `PAID` o `VOID` (o sin líneas)
   - **Cuando** se invoca `POST /api/v1/invoices/{invoiceId}/issue` o ocurre un error de stock insuficiente desde la interfaz
   - **Entonces** la API responde `409 Conflict` (`INVALID_INVOICE_TRANSITION` / `INVOICE_IMMUTABLE`) o `400 Bad Request` (`VALIDATION_ERROR`), y la interfaz muestra la alerta traducida (`es` / `en`) sin perder los datos del borrador.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/invoices/{invoiceId}/issue`
- **Roles RBAC**: `ADMIN`, `RECEPTIONIST`
- **Integración `MOD-04`**: Reutiliza la lógica transaccional de `StockMovement` (`OUT`) y código `INSUFFICIENT_STOCK` de `004-inventory`.
- **Namespaces i18n**: `invoicing`, `inventory`, `common`
