# PRD-004: Gestión de Inventario y Control de Stock (`MOD-04`)

- **ID**: `004-inventory`
- **Módulo**: `MOD-04` (Fase 2)
- **Estado**: `draft`
- **Contrato asociado**: [`contracts/openapi.yaml`](./contracts/openapi.yaml)
- **Intake de origen**: [`specs/features/_incoming/004-inventory.md`](../_incoming/004-inventory.md)

---

## 1. Objetivo

Entregar el módulo de Inventario de Fase 2 de **VetFlow** (`MOD-04`): catálogo de productos veterinarios (`Product`) con borrado lógico, trazabilidad estricta de existencias mediante movimientos auditados (`StockMovement` de tipo `IN`, `OUT` y `ADJUSTMENT`) como único mecanismo autorizado para modificar el stock, y consulta de alertas de stock bajo (`currentStock <= minStockThreshold`). Todo el módulo garantiza aislamiento multi-tenant (`tenantId`), auditoría completa (`BR-03`) y soporte bilingüe (`es` / `en`) en API y frontend.

---

## 2. Alcance

### Incluido (In Scope)
- Gestión de catálogo de productos (`Product`): alta, listado paginado (filtrable por categoría, estado o texto de búsqueda en nombre/SKU), consulta de detalle, actualización de metadatos (sin mutación directa de `currentStock`) y archivado mediante borrado lógico (`FR-04.1`, `BR-02`).
- Validación de unicidad del código `sku` por clínica (`tenantId`), respondiendo `409 Conflict` (`SKU_ALREADY_EXISTS`).
- Registro e historial paginado de movimientos de inventario (`StockMovement`): entradas (`IN`), salidas (`OUT`) y ajustes (`ADJUSTMENT`) con actor (`createdBy`), marca temporal UTC y motivo obligatorio (`reason`), actualizando `Product.currentStock` de forma atómica e impidiendo saldos negativos (`409 Conflict`, `INSUFFICIENT_STOCK`) (`FR-04.2`).
- Consulta paginada de alertas de stock bajo (`GET /api/v1/inventory/low-stock`) para productos activos cuyo `currentStock <= minStockThreshold` (`FR-04.3`).
- Vistas de interfaz en Next.js (App Router): catálogo y detalle de productos, formulario de producto, panel/drawer de movimientos de stock e historial, y panel de alertas de stock bajo con estados explícitos (`loading`, `empty`, `error`), formateo vía `Intl` (moneda, cantidades, fechas) y conmutador de idioma (`LanguageSwitcher`).

### Excluido (Out of Scope)
- Módulos de Facturación (`MOD-05`, incluida la deducción automática al emitir facturas `FR-05.2`) y Recordatorios (`MOD-06`).
- Gestión de proveedores, órdenes de compra, múltiples almacenes/sucursales, lotes con fecha de caducidad o lectura por código de barras.
- Implementación de código de aplicación dentro de `packages/` en esta fase de especificación.

### Infraestructura base existente en `packages/`
- Se reutilizan `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `PaginationQuerySchema`, `PaginationMetaSchema` y `ApiErrorEnvelopeSchema` de `packages/shared`, `resolveLocale` en `packages/backend` y `LanguageSwitcher` + `next-intl` en `packages/frontend`. `packages/backend/prisma/schema.prisma` aún no contiene modelos de dominio.

---

## 3. Referencias (`FR-*` / `BR-*`)

| Código | Descripción de trazabilidad |
| :--- | :--- |
| `FR-04.1` | Catálogo de productos (`Product`): medicamentos, vacunas, alimentos y consumibles con `sku`, unidad, precio de venta, stock actual y umbral mínimo de stock. |
| `FR-04.2` | Movimientos de stock (`StockMovement`): registros auditados `IN`, `OUT` y `ADJUSTMENT` con actor, marca temporal y motivo; el stock nunca puede modificarse sin un movimiento registrado. |
| `FR-04.3` | Alertas de stock bajo: consultar productos donde el stock actual es menor o igual que el umbral mínimo (`currentStock <= minStockThreshold`). |
| `BR-01` | Aislamiento multi-tenant estricto: `tenantId` se deriva únicamente del token JWT autenticado, nunca del payload. |
| `BR-02` | Borrado lógico (`Soft Delete`): los productos con historial se archivan mediante `deletedAt` en lugar de eliminarse físicamente. |
| `BR-03` | Trazabilidad y auditoría: `createdBy`, `updatedBy` y marcas UTC (`createdAt`, `updatedAt`, `deletedAt`); movimientos de stock inmutables (`append-only`). |
| `BR-04` | Soporte multilenguaje (`es` / `en`): cambio de idioma en tiempo real, errores API vía `Accept-Language`, formato de moneda/números/fechas con `Intl` y paridad de claves en `es.json` / `en.json`. |

---

## 4. Modelo de datos conceptual

### Entidad `Product`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único generado por el servidor. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado, derivado del JWT). |
| `sku` | String (1..64) | Sí | Código SKU único por `tenantId` (`409` `SKU_ALREADY_EXISTS`). |
| `name` | String (1..200) | Sí | Nombre del producto. |
| `description` | String (<=1000) \| null | No | Descripción breve opcional. |
| `category` | Enum `ProductCategory` | Sí | Valores en inglés: `MEDICATION`, `VACCINE`, `FOOD`, `CONSUMABLE`. |
| `unit` | Enum `ProductUnit` | Sí | Valores en inglés: `UNIT`, `BOX`, `BOTTLE`, `VIAL`, `PACK`, `ML`, `L`, `G`, `KG` (ver `OPEN_QUESTION-04`). |
| `salePrice` | Decimal (>= 0) | Sí | Precio unitario de venta. |
| `currentStock` | Decimal (>= 0) | Sí | Existencias actuales (solo mutables mediante `StockMovement`, por defecto `0`). |
| `minStockThreshold` | Decimal (>= 0) | Sí | Umbral mínimo para generar alerta de stock bajo (por defecto `0`). |
| `status` | Enum `ProductStatus` | Sí | Valores en inglés: `ACTIVE`, `INACTIVE` (por defecto `ACTIVE`). |
| `createdBy` | UUID | Sí | Usuario que creó el registro (`BR-03`). |
| `updatedBy` | UUID | Sí | Último usuario que modificó o archivó el registro (`BR-03`). |
| `createdAt` | DateTime (UTC) | Sí | Fecha/hora de creación. |
| `updatedAt` | DateTime (UTC) | Sí | Fecha/hora de última actualización. |
| `deletedAt` | DateTime (UTC) \| null | No | Marca de borrado lógico (`null` si no está archivado). |

### Entidad `StockMovement`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único del movimiento. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado, derivado del JWT). |
| `productId` | UUID | Sí | Producto afectado dentro del mismo `tenantId`. |
| `type` | Enum `StockMovementType` | Sí | Valores en inglés: `IN`, `OUT`, `ADJUSTMENT`. |
| `quantityDelta` | Decimal (!= 0) | Sí | Variación neta aplicada al stock (`> 0` en `IN`, `< 0` en `OUT`, `!= 0` en `ADJUSTMENT`). |
| `previousStock` | Decimal (>= 0) | Sí | Stock del producto inmediatamente antes del movimiento. |
| `newStock` | Decimal (>= 0) | Sí | Stock resultante (`previousStock + quantityDelta >= 0`). |
| `reason` | String (1..500) | Sí | Motivo obligatorio del movimiento (`FR-04.2`). |
| `createdBy` | UUID | Sí | Actor autenticado que registró el movimiento (`BR-03`). |
| `createdAt` | DateTime (UTC) | Sí | Marca temporal UTC del movimiento (inmutable). |

---

## 5. Reglas de negocio

1. **Aislamiento multi-tenant (`BR-01`)**: Todas las consultas, alertas, movimientos y mutaciones operan estrictamente sobre el `tenantId` del JWT. Referenciar un `productId` de otro tenant responde `404 Not Found` (`PRODUCT_NOT_FOUND`).
2. **Unicidad de SKU por clínica (`FR-04.1`)**: El campo `sku` (normalizado con `trim`) debe ser único dentro del `tenantId`. Cualquier colisión al crear o actualizar responde `409 Conflict` (`SKU_ALREADY_EXISTS`). Ver `OPEN_QUESTION-04`.
3. **Inmutabilidad directa de `currentStock` (`FR-04.2`)**: El endpoint `PATCH /api/v1/products/{productId}` no acepta ni modifica `currentStock`. Todo cambio en existencias debe ejecutarse en una transacción atómica que inserte un `StockMovement` y actualice `Product.currentStock` de forma simultánea.
4. **Prevención de stock negativo (`FR-04.2`)**: Si un movimiento `OUT` o `ADJUSTMENT` negativo resultara en `previousStock + quantityDelta < 0`, la transacción se revierte y responde `409 Conflict` (`INSUFFICIENT_STOCK`).
5. **Integridad de productos archivados (`BR-02`)**: Los productos con `deletedAt != null` se excluyen de listados y alertas estándar (`GET /products`, `GET /inventory/low-stock`) y no admiten nuevos movimientos de stock (`409 Conflict`, `PRODUCT_ARCHIVED`).
6. **Criterio de alerta de stock bajo (`FR-04.3`)**: Se consideran en alerta los productos no archivados (`deletedAt === null`) en estado `ACTIVE` donde `currentStock <= minStockThreshold`. Ver `OPEN_QUESTION-05`.
7. **Paginación estándar**: `GET /api/v1/products`, `GET /api/v1/products/{productId}/movements` y `GET /api/v1/inventory/low-stock` usan `?page=1&limit=20` (máx. `100`) y retornan `{ data: [...], meta: { page, limit, total, totalPages } }`.

---

## 6. Requisitos multilenguaje (`es` / `en`)

- **Backend**:
  - Resolver idioma mediante `resolveLocale(Accept-Language)` con respaldo al locale del usuario/tenant y `'es'`.
  - Mantener códigos de error estables en inglés (`SCREAMING_SNAKE_CASE`) en `error.code` y mensajes localizados en `error.message` y `error.details[].message`.
  - Enums almacenados y transportados en inglés (`ProductCategory`, `ProductUnit`, `ProductStatus`, `StockMovementType`).
- **Frontend**:
  - Cero cadenas de texto visibles codificadas directamente; todas las etiquetas, categorías (`Medicamento`/`Medication`, `Vacuna`/`Vaccine`, etc.), unidades, tipos de movimiento (`Entrada`/`Stock In`, `Salida`/`Stock Out`, `Ajuste`/`Adjustment`), insignias de stock bajo y mensajes de error viven en `packages/frontend/messages/es.json` y `en.json` bajo el namespace `inventory` (y `common`) con paridad estricta de claves.
  - Formatear precios (`salePrice`), cantidades de stock y fechas (`createdAt`) mediante APIs `Intl` (`Intl.NumberFormat`, `Intl.DateTimeFormat`) vinculadas al locale activo.
  - Conmutación dinámica mediante `LanguageSwitcher` conservando la vista y filtros activos.

---

## 7. Lista de Historias de Usuario

| ID | Título | Prioridad | Dependencias | Archivo |
| :--- | :--- | :--- | :--- | :--- |
| `US-001` | Alta de producto en catálogo con SKU único por clínica | `high` | `none` | [`US-001-create-product.md`](./user-stories/US-001-create-product.md) |
| `US-002` | Listado paginado, filtros y detalle de producto | `high` | `US-001` | [`US-002-list-and-view-products.md`](./user-stories/US-002-list-and-view-products.md) |
| `US-003` | Actualización de producto y archivado lógico | `medium` | `US-002` | [`US-003-update-and-archive-product.md`](./user-stories/US-003-update-and-archive-product.md) |
| `US-004` | Registro e historial auditado de movimientos de stock | `high` | `US-002` | [`US-004-record-and-list-stock-movements.md`](./user-stories/US-004-record-and-list-stock-movements.md) |
| `US-005` | Consulta y panel de alertas de stock bajo | `high` | `US-004` | [`US-005-low-stock-alerts.md`](./user-stories/US-005-low-stock-alerts.md) |

---

## 8. Preguntas Abiertas (`OPEN_QUESTION`)

> [!IMPORTANT]
> Las siguientes decisiones requieren confirmación humana antes de pasar este PRD a estado `ready` e iniciar la implementación.

1. **`OPEN_QUESTION-01` (Permisos RBAC de `VET` y `RECEPTIONIST` en Inventario)**:
   - **Contexto**: `specs/functional-requirements.md` asigna inventario a `ADMIN`, mientras el intake `004` pide aclarar el acceso de lectura de `VET` y `RECEPTIONIST`.
   - **Pregunta**: ¿Pueden `VET` y `RECEPTIONIST` consultar en solo lectura el catálogo de productos (`GET /products`), el historial de movimientos y las alertas de stock bajo, o el acceso a `MOD-04` es exclusivo de `ADMIN`? Además, ¿un `VET` puede registrar salidas manuales (`OUT`) por consumo en consulta o solo `ADMIN` gestiona movimientos?

2. **`OPEN_QUESTION-02` (Stock inicial al crear un producto vs. creación con stock en cero)**:
   - **Contexto**: `FR-04.2` establece que los niveles de stock nunca cambian sin un registro `StockMovement`.
   - **Pregunta**: Al dar de alta un producto (`POST /api/v1/products`), ¿se permite enviar un campo opcional `initialStock > 0` (con `initialStockReason` opcional/por defecto) para que el servidor cree atómicamente el `StockMovement` inicial `IN`, o todo producto nuevo debe iniciar en `currentStock = 0` y recibir existencias únicamente vía `POST /api/v1/products/{productId}/movements`?

3. **`OPEN_QUESTION-03` (Convención de `ADJUSTMENT` y precisión entera vs. decimal en cantidades)**:
   - **Contexto**: `FR-04.2` define movimientos `IN`, `OUT` y `ADJUSTMENT`.
   - **Pregunta**: Para `ADJUSTMENT`, ¿el usuario ingresa una variación con signo (`delta`, p. ej. `-2` o `+4`) o un stock físico contado (`targetStock`) para que el sistema calcule el delta? Asimismo, ¿`currentStock`, `minStockThreshold` y `quantity` admiten valores decimales (p. ej. `0.5` L / `1.25` kg) o solo enteros?

4. **`OPEN_QUESTION-04` (Reutilización de `sku` tras borrado lógico y catálogo de unidades `unit`)**:
   - **Contexto**: `FR-04.1` exige `sku` único por tenant y `unit` por producto.
   - **Pregunta**: Si un producto es archivado lógicamente (`deletedAt != null`), ¿su `sku` queda liberado para un nuevo producto (índice único parcial `WHERE deleted_at IS NULL`) o sigue bloqueado? Además, ¿se confirma el enum cerrado `ProductUnit` (`UNIT`, `BOX`, `BOTTLE`, `VIAL`, `PACK`, `ML`, `L`, `G`, `KG`) traducido en UI, o debe ser texto libre?

5. **`OPEN_QUESTION-05` (Moneda de `salePrice` y comportamiento cuando `minStockThreshold = 0`)**:
   - **Contexto**: `FR-04.1` define `salePrice` y `minStockThreshold`, y `FR-04.3` consulta `currentStock <= minStockThreshold`.
   - **Pregunta**: ¿La moneda de `salePrice` dependerá de la configuración del `Tenant` (p. ej. `EUR`/`USD`) y el precio almacenado ya incluye o excluye impuestos? Además, si un producto tiene `minStockThreshold = 0` y `currentStock = 0`, ¿debe incluirse en alertas de stock bajo (`<=`) o ignorarse si el umbral es `0`?

6. **`OPEN_QUESTION-06` (Archivado con stock positivo y movimientos en estado `INACTIVE`)**:
   - **Contexto**: `BR-02` define archivado lógico (`deletedAt`) y los productos tienen estado `ACTIVE`/`INACTIVE`.
   - **Pregunta**: ¿Se permite archivar (`DELETE`) un producto que aún tiene `currentStock > 0`, o debe exigirse ajustarlo a `0` primero (`409 Conflict`)? ¿Se permiten movimientos `StockMovement` sobre productos en estado `INACTIVE` (no eliminados) o solo sobre `ACTIVE`?
