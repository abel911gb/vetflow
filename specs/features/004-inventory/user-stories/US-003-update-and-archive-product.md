---
id: US-003
prd_ref: 004-inventory
fr_refs: [FR-04.1, FR-04.2, BR-01, BR-02, BR-03, BR-04]
depends_on: [US-002]
priority: medium
---

# US-003: Actualización de producto y archivado lógico

## Narrativa
- **Como** administrador de la clínica (`ADMIN`)
- **Quiero** actualizar los metadatos de un producto existente (precio, umbral mínimo, categoría, estado o SKU) sin alterar su stock directamente, y poder archivarlo lógicamente
- **Para** mantener vigente el catálogo preservando la integridad de movimientos históricos.

## Criterios de Aceptación

1. **Camino feliz — Actualización de metadatos y unicidad de SKU**
   - **Dado** un producto activo `P1` en el tenant `T1`
   - **Cuando** un `ADMIN` envía `PATCH /api/v1/products/{productId}` actualizando `salePrice`, `minStockThreshold` o `status` (o cambiando `sku` a un código libre)
   - **Entonces** el sistema registra `updatedBy` y `updatedAt`, responde HTTP `200 OK` con el producto actualizado; si el nuevo `sku` ya pertenece a otro producto de `T1`, responde HTTP `409 Conflict` (`SKU_ALREADY_EXISTS`) localizado.

2. **Prohibición estricta de mutación directa de `currentStock` (`FR-04.2`)**
   - **Dado** un cliente que intenta incluir `currentStock` dentro del payload de `PATCH /api/v1/products/{productId}`
   - **Cuando** el backend valida la petición contra el esquema estricto (`additionalProperties: false`)
   - **Entonces** rechaza la petición con HTTP `400 Bad Request` (`VALIDATION_ERROR`) localizado según `Accept-Language` sin modificar `currentStock`, forzando el uso exclusivo de movimientos de stock (`US-004`).

3. **Archivado lógico (`Soft Delete`) y confirmación bilingüe en UI (`BR-02`, `BR-04`)**
   - **Dado** un producto `P1` elegible para archivado en el tenant `T1`
   - **Cuando** el administrador confirma la acción en el modal de confirmación o invoca `DELETE /api/v1/products/{productId}`
   - **Entonces** el sistema establece `deletedAt` y `updatedBy` sin eliminar físicamente la fila en base de datos, responde HTTP `204 No Content`, excluye `P1` de listados y alertas estándar, y muestra toda advertencia/confirmación traducida al idioma activo (`es`/`en`).

## Notas Técnicas
- **Endpoints**: `PATCH /api/v1/products/{productId}`, `DELETE /api/v1/products/{productId}`
- **Roles RBAC**: `ADMIN`
- **Namespaces i18n**: `inventory`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-04` (liberación de `sku` tras archivado) y `OPEN_QUESTION-06` (archivado cuando `currentStock > 0`).
