---
id: US-005
prd_ref: 004-inventory
fr_refs: [FR-04.3, BR-01, BR-04]
depends_on: [US-004]
priority: high
---

# US-005: Consulta y panel de alertas de stock bajo

## Narrativa
- **Como** administrador (y personal autorizado según política RBAC en `OPEN_QUESTION-01`)
- **Quiero** consultar un listado paginado y un panel visual de productos activos cuyo stock actual es menor o igual que su umbral mínimo
- **Para** detectar quiebres o necesidades de reposición antes de que afecten la atención clínica.

## Criterios de Aceptación

1. **Camino feliz — Consulta paginada de alertas de stock bajo (`<=`)**
   - **Dado** en el tenant `T1`: producto `P1` (`ACTIVE`, `currentStock = 5`, `minStockThreshold = 5`), producto `P2` (`ACTIVE`, `currentStock = 1`, `minStockThreshold = 10`), producto `P3` (`ACTIVE`, `currentStock = 12`, `minStockThreshold = 5`), producto `P4` archivado (`deletedAt != null`, `currentStock = 0`) y productos en `T2`
   - **Cuando** un usuario autorizado de `T1` solicita `GET /api/v1/inventory/low-stock?page=1&limit=20` (con filtro opcional por `category`)
   - **Entonces** la API responde HTTP `200 OK` devolviendo únicamente `P1` y `P2` (ordenados por menor stock disponible / mayor déficit respecto al umbral), excluyendo `P3`, `P4` y registros de `T2`.

2. **Actualización automática tras movimiento de stock (`FR-04.2` + `FR-04.3`)**
   - **Dado** que `P1` figuraba en alerta (`currentStock = 5 <= minStockThreshold = 5`)
   - **Cuando** se registra un movimiento `IN` de `+10` unidades elevando `currentStock` a `15`
   - **Entonces** `P1` deja de aparecer automáticamente en `GET /api/v1/inventory/low-stock` y en el panel de alertas de la interfaz.

3. **Estados explícitos de UI (`loading`, `empty`, `error`) y localización (`BR-04`)**
   - **Dado** un usuario visualizando el panel de alertas de stock bajo en español o inglés
   - **Cuando** no hay productos bajo umbral, la consulta está cargando o falla, o alterna `LanguageSwitcher`
   - **Entonces** la vista muestra estados traducidos (`loading`, `empty` positivo sin alertas, `error`), insignias de criticidad (agotado vs. bajo mínimo) y cifras formateadas con `Intl.NumberFormat` en el locale activo.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/inventory/low-stock`
- **Roles RBAC**: `ADMIN` (lectura de `VET`/`RECEPTIONIST` sujeta a `OPEN_QUESTION-01`).
- **Namespaces i18n**: `inventory`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-05` respecto a productos con `minStockThreshold = 0` y `currentStock = 0`.
