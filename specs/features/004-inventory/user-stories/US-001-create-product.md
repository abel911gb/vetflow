---
id: US-001
prd_ref: 004-inventory
fr_refs: [FR-04.1, FR-04.2, BR-01, BR-03, BR-04]
depends_on: none
priority: high
---

# US-001: Alta de producto en catálogo con SKU único por clínica

## Narrativa
- **Como** administrador de la clínica (`ADMIN`)
- **Quiero** registrar un nuevo producto en el inventario con su `sku`, nombre, categoría, unidad, precio de venta y umbral mínimo de stock
- **Para** mantener un catálogo estructurado y disponible para el control de existencias.

## Criterios de Aceptación

1. **Camino feliz — Creación de producto con auditoría y stock inicial controlado**
   - **Dado** un usuario `ADMIN` autenticado en el tenant `T1`
   - **Cuando** envía `POST /api/v1/products` con `sku`, `name`, `category` (`MEDICATION`, `VACCINE`, `FOOD` o `CONSUMABLE`), `unit`, `salePrice` y `minStockThreshold` (opcionalmente `initialStock`), o completa el formulario de creación en la interfaz
   - **Entonces** el sistema asigna `tenantId = T1`, `createdBy` y `updatedBy` desde el JWT, registra un `StockMovement` inicial de tipo `IN` si `initialStock > 0` (sujeto a `OPEN_QUESTION-02`), responde HTTP `201 Created` con el producto creado y muestra la confirmación traducida al idioma activo.

2. **Unicidad de SKU por clínica (`409 Conflict`)**
   - **Dado** que ya existe un producto activo en el tenant `T1` con `sku = "VAC-RAB-01"`
   - **Cuando** un `ADMIN` de `T1` intenta crear otro producto con el mismo `sku` (incluso con espacios alrededor)
   - **Entonces** el sistema rechaza la operación con HTTP `409 Conflict` y `{ error: { code: "SKU_ALREADY_EXISTS", message, details } }` localizado según `Accept-Language`, mientras que otro tenant `T2` sí puede usar `"VAC-RAB-01"` sin conflicto.

3. **Control de permisos RBAC y validación bilingüe de entrada (`BR-04`)**
   - **Dado** un usuario sin rol `ADMIN` (p. ej. `RECEPTIONIST` o `VET`), o un `ADMIN` que envía `salePrice < 0` o `category` inválida con `Accept-Language: en` (o `es`)
   - **Cuando** invoca `POST /api/v1/products` o cambia `LanguageSwitcher` en el formulario
   - **Entonces** los roles no autorizados reciben HTTP `403 Forbidden` (`FORBIDDEN`), los datos inválidos devuelven HTTP `400 Bad Request` (`VALIDATION_ERROR`) en el idioma solicitado y las etiquetas, categorías y unidades del formulario se traducen dinámicamente entre español e inglés.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/products`
- **Roles RBAC**: `ADMIN`
- **Namespaces i18n**: `inventory`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-02` (sobre `initialStock` vs. `currentStock = 0`) y `OPEN_QUESTION-04` (catálogo `ProductUnit`).
