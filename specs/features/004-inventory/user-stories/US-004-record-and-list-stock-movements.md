---
id: US-004
prd_ref: 004-inventory
fr_refs: [FR-04.2, BR-01, BR-03, BR-04]
depends_on: [US-002]
priority: high
---

# US-004: Registro e historial auditado de movimientos de stock

## Narrativa
- **Como** administrador de la clínica (`ADMIN`, y según política RBAC en `OPEN_QUESTION-01`)
- **Quiero** registrar movimientos de entrada (`IN`), salida (`OUT`) y ajuste (`ADJUSTMENT`) con motivo obligatorio y consultar su historial por producto
- **Para** garantizar que toda variación de stock quede auditada con actor, fecha UTC y saldo resultante válido.

## Criterios de Aceptación

1. **Camino feliz — Registro atómico de movimientos `IN`, `OUT` y `ADJUSTMENT`**
   - **Dado** un producto activo `P1` en el tenant `T1` con `currentStock = 10`
   - **Cuando** se envía `POST /api/v1/products/{productId}/movements` con `{ type: "OUT", quantityDelta: -3, reason: "Consumo en consulta" }` (o equivalente `IN` / `ADJUSTMENT`)
   - **Entonces** el sistema ejecuta una transacción atómica que crea el `StockMovement` con `previousStock = 10`, `newStock = 7`, `createdBy = currentUserId` y `createdAt = now() (UTC)`, actualiza `P1.currentStock` a `7`, retorna HTTP `201 Created` y aparece inmediatamente en `GET /api/v1/products/{productId}/movements`.

2. **Prevención de saldo negativo (`409 Conflict`, `INSUFFICIENT_STOCK`) y producto archivado**
   - **Dado** un producto `P1` en el tenant `T1` con `currentStock = 2` (o un producto ya archivado `deletedAt != null`)
   - **Cuando** se solicita un movimiento `OUT` o `ADJUSTMENT` con `quantityDelta = -5` (o cualquier movimiento sobre el producto archivado)
   - **Entonces** la operación falla con HTTP `409 Conflict` y `{ error: { code: "INSUFFICIENT_STOCK", message, details } }` (o `PRODUCT_ARCHIVED`) localizado según `Accept-Language`, sin modificar el stock del producto.

3. **Motivo obligatorio, historial paginado y UI bilingüe (`BR-03`, `BR-04`)**
   - **Dado** un usuario en el drawer de movimientos o tabla de historial en español o inglés
   - **Cuando** intenta enviar un movimiento sin `reason` (o con `quantityDelta = 0`), o consulta el historial paginado `GET /api/v1/products/{productId}/movements?page=1&limit=20`
   - **Entonces** la ausencia de `reason` o `quantityDelta = 0` responde HTTP `400 Bad Request` (`VALIDATION_ERROR`) en el idioma solicitado, el historial retorna entradas ordenadas cronológicamente con `Intl.DateTimeFormat`, y los tipos (`Entrada`/`Stock In`, `Salida`/`Stock Out`, `Ajuste`/`Adjustment`) se traducen dinámicamente con `LanguageSwitcher`.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/products/{productId}/movements`, `GET /api/v1/products/{productId}/movements`
- **Roles RBAC**: `ADMIN` (alcance de `VET` sujeto a `OPEN_QUESTION-01`).
- **Namespaces i18n**: `inventory`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-03` sobre convención de `ADJUSTMENT` (delta con signo vs. stock objetivo) y cantidades decimales.
