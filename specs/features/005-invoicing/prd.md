# PRD-005: Facturación y Deducción Automática de Stock (`MOD-05`)

- **ID**: `005-invoicing`
- **Módulo**: `MOD-05` (Fase 2)
- **Estado**: `draft`
- **Contrato asociado**: [`contracts/openapi.yaml`](./contracts/openapi.yaml)
- **Intake de origen**: [`specs/features/_incoming/005-invoicing.md`](../_incoming/005-invoicing.md)
- **Dependencias de dominio**: [`001-owners-and-pets`](../001-owners-and-pets/prd.md) (`MOD-01` — `Owner`), [`004-inventory`](../004-inventory/prd.md) (`MOD-04` — `Product` y `StockMovement` `OUT`), y vínculos opcionales con [`002-scheduling-and-appointments`](../002-scheduling-and-appointments/prd.md) (`MOD-02`) y [`003-medical-reports`](../003-medical-reports/prd.md) (`MOD-03`)

---

## 1. Objetivo

Entregar el módulo de Facturación de Fase 2 de **VetFlow** (`MOD-05`): creación, listado paginado, consulta y edición en borrador de facturas (`Invoice` e `InvoiceLine`) vinculadas a un propietario activo (`Owner`) y opcionalmente a una cita (`Appointment`) o visita médica (`MedicalRecord`), combinando líneas de servicios veterinarios y productos del inventario (`MOD-04`); deducción automática y atómica de stock mediante movimientos `OUT` al emitir la factura (`ISSUED`); y máquina de estados con inmutabilidad estricta para facturas pagadas (`PAID`) o anuladas (`VOID`). Todo el módulo garantiza aislamiento multi-tenant (`tenantId`), auditoría completa (`BR-03`) y soporte bilingüe (`es` / `en`).

---

## 2. Alcance

### Incluido (In Scope)
- Gestión de facturas en borrador (`DRAFT`): creación, listado paginado (filtrable por `status`, `ownerId`, `appointmentId`, `medicalRecordId` y rango de fechas), consulta de detalle, edición de líneas/notas y descarte de borradores (`FR-05.1`).
- Combinación de líneas de tipo `SERVICE` (servicios clínicos) y `PRODUCT` (productos activos de `MOD-04`) dentro de `InvoiceLine`, con cálculo de subtotales, impuestos y total en servidor.
- Emisión atómica (`DRAFT` -> `ISSUED`): validación previa de existencias para todas las líneas de producto y generación automática de movimientos `StockMovement` de tipo `OUT` en `MOD-04`, revirtiendo toda la operación ante falta de stock (`409 Conflict`, `INSUFFICIENT_STOCK`) sin mutaciones parciales (`FR-05.2`).
- Gestión del ciclo de vida (`DRAFT` -> `ISSUED` -> `PAID` | `VOID`) e inmutabilidad estricta una vez alcanzada condición `PAID` o `VOID` (`409 Conflict`, `INVOICE_IMMUTABLE` / `INVALID_INVOICE_TRANSITION`) (`FR-05.3`).
- Vistas de interfaz en Next.js (App Router): listado de facturas, compositor de borrador (servicios + selector de productos), detalle de factura y acciones de emitir/cobrar/anular con estados explícitos (`loading`, `empty`, `error`), formateo vía `Intl` y conmutador de idioma (`LanguageSwitcher`).

### Excluido (Out of Scope)
- Módulo de Recordatorios automáticos (`MOD-06`).
- Pagos parciales/fraccionados, pasarelas de pago online (Stripe/TPV), generación de PDF fiscal electrónico o notas de crédito independientes.
- Gestión directa de catálogo/stock de inventario (pertenece a `MOD-04`).
- Implementación de código de aplicación dentro de `packages/` en esta fase de especificación.

### Infraestructura base y alineación entre módulos
- Se reutilizan `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `PaginationQuerySchema`, `PaginationMetaSchema` y `ApiErrorEnvelopeSchema` de `packages/shared`, `resolveLocale` en `packages/backend` y `LanguageSwitcher` + `next-intl` en `packages/frontend`.
- Las referencias `OwnerSummary`, `AppointmentSummary`, `MedicalRecordSummary` y las convenciones `StockMovementType = OUT` / `INSUFFICIENT_STOCK` se alinean con los contratos de `001-owners-and-pets`, `002-scheduling-and-appointments`, `003-medical-reports` y `004-inventory`.

---

## 3. Referencias (`FR-*` / `BR-*`)

| Código | Descripción de trazabilidad |
| :--- | :--- |
| `FR-05.1` | Generación de factura (`Invoice` / `InvoiceLine`): emitir facturas asociadas a un propietario (y opcionalmente cita/visita) combinando servicios y productos de inventario. |
| `FR-05.2` | Deducción automática de stock: al pasar una factura a `ISSUED`, registrar automáticamente movimientos `OUT` en `MOD-04` para las líneas de producto. |
| `FR-05.3` | Estados de factura: `DRAFT` -> `ISSUED` -> `PAID` \| `VOID`; las facturas `PAID` y `VOID` son inmutables. |
| `FR-01.1`, `FR-02.1`, `FR-03.1`, `FR-04.1`, `FR-04.2` | Integración con `Owner`, `Appointment`, `MedicalRecord`, `Product` y `StockMovement`. |
| `BR-01` | Aislamiento multi-tenant estricto: `tenantId` se deriva únicamente del token JWT autenticado, nunca del payload. |
| `BR-03` | Trazabilidad y auditoría: `createdBy`, `updatedBy`, `issuedBy`, `paidBy`, `voidedBy` y marcas UTC (`createdAt`, `updatedAt`, `issuedAt`, `paidAt`, `voidedAt`). |
| `BR-04` | Soporte multilenguaje (`es` / `en`): cambio de idioma en tiempo real, errores API vía `Accept-Language`, formato de moneda/números/fechas con `Intl` y paridad de claves en `es.json` / `en.json`. |

---

## 4. Modelo de datos conceptual

### Entidad `Invoice`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único generado por el servidor. |
| `tenantId` | UUID | Sí | Identificador de la clínica (indexado, derivado del JWT). |
| `invoiceNumber` | String (<=64) \| null | No | Número correlativo por clínica asignado al emitir (`ISSUED`); `null` mientras es `DRAFT`. |
| `ownerId` | UUID | Sí | Propietario activo (`deletedAt IS NULL`) del mismo `tenantId` (`MOD-01`). |
| `appointmentId` | UUID \| null | No | Cita opcional (`MOD-02`) del mismo `tenantId` y `ownerId`. |
| `medicalRecordId` | UUID \| null | No | Registro clínico opcional (`MOD-03`) del mismo `tenantId`. |
| `status` | Enum `InvoiceStatus` | Sí | Valores en inglés: `DRAFT`, `ISSUED`, `PAID`, `VOID` (por defecto `DRAFT`). |
| `lines` | Array\<`InvoiceLine`\> | Sí | Líneas de servicio o producto (mínimo 1 línea al emitir). |
| `subtotal` | Decimal (>= 0) | Sí | Suma de `lineSubtotal` calculada en servidor. |
| `taxAmount` | Decimal (>= 0) | Sí | Suma de `lineTaxAmount` calculada en servidor. |
| `totalAmount` | Decimal (>= 0) | Sí | Total factura (`subtotal + taxAmount`) calculado en servidor. |
| `notes` | String (<=1000) \| null | No | Notas u observaciones visibles en la factura. |
| `paymentMethod` | Enum `PaymentMethod` \| null | No | `CASH`, `CARD`, `TRANSFER`, `OTHER` (informado al pasar a `PAID`). |
| `voidReason` | String (<=500) \| null | No | Motivo obligatorio al anular (`VOID`). |
| `issuedBy` / `issuedAt` | UUID \| null / DateTime \| null | No | Actor y marca UTC de emisión (`BR-03`). |
| `paidBy` / `paidAt` | UUID \| null / DateTime \| null | No | Actor y marca UTC de pago (`BR-03`). |
| `voidedBy` / `voidedAt` | UUID \| null / DateTime \| null | No | Actor y marca UTC de anulación (`BR-03`). |
| `createdBy` / `updatedBy` | UUID | Sí | Usuario creador y último modificador (`BR-03`). |
| `createdAt` / `updatedAt` | DateTime (UTC) | Sí | Marcas temporales UTC. |

### Entidad `InvoiceLine`
| Campo | Tipo conceptual | Obligatorio | Descripción / Restricciones |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Sí | Identificador único de línea. |
| `invoiceId` | UUID | Sí | Factura padre. |
| `lineType` | Enum `InvoiceLineType` | Sí | Valores en inglés: `SERVICE`, `PRODUCT`. |
| `productId` | UUID \| null | No | Obligatorio si `lineType = PRODUCT` (producto activo de `MOD-04`); `null` si `lineType = SERVICE`. |
| `description` | String (1..255) | Sí | Concepto facturado. |
| `quantity` | Decimal (> 0) | Sí | Cantidad facturada. |
| `unitPrice` | Decimal (>= 0) | Sí | Precio unitario aplicado. |
| `taxRatePct` | Decimal (0..100) | Sí | Porcentaje de impuesto aplicable (por defecto `0`). |
| `lineSubtotal` | Decimal (>= 0) | Sí | `quantity * unitPrice` (calculado en servidor). |
| `lineTaxAmount` | Decimal (>= 0) | Sí | `lineSubtotal * (taxRatePct / 100)` (calculado en servidor). |
| `lineTotal` | Decimal (>= 0) | Sí | `lineSubtotal + lineTaxAmount` (calculado en servidor). |

---

## 5. Reglas de negocio

1. **Aislamiento multi-tenant (`BR-01`)**: Todas las operaciones y referencias cruzadas (`ownerId`, `appointmentId`, `medicalRecordId`, `productId`) se validan estrictamente contra el `tenantId` del JWT. Cualquier recurso de otro tenant responde `404 Not Found`.
2. **Coherencia de líneas `SERVICE` vs. `PRODUCT` (`FR-05.1`)**:
   - Si `lineType = PRODUCT`, `productId` es obligatorio (`400` `VALIDATION_ERROR`), el producto debe existir en `tenantId` (`404` `PRODUCT_NOT_FOUND`), no estar archivado (`409` `PRODUCT_ARCHIVED`) y estar `ACTIVE`.
   - Si `lineType = SERVICE`, `productId` debe ser `null`.
   - Mientras la factura permanece en `DRAFT`, **no** se descuenta inventario.
3. **Deducción atómica de inventario al emitir (`FR-05.2`)**:
   - Al ejecutar `POST /api/v1/invoices/{invoiceId}/issue` sobre un `DRAFT` con al menos 1 línea, dentro de una única transacción atómica se suman las cantidades requeridas por cada `productId` distinto y se verifica `product.currentStock >= totalRequiredQty`.
   - Si algún producto no tiene stock suficiente, la transacción se revierte por completo (cero movimientos parciales) y responde `409 Conflict` (`INSUFFICIENT_STOCK`).
   - Si hay stock suficiente, se crea un `StockMovement` `OUT` en `MOD-04` por cada línea de producto (o producto agregado) con `reason` referenciando la factura, se actualiza `Product.currentStock`, se asigna `invoiceNumber`, `issuedBy`, `issuedAt` y `status = 'ISSUED'`.
4. **Máquina de estados e inmutabilidad (`FR-05.3`)**:
   - Transiciones permitidas: `DRAFT` -> `ISSUED`; `ISSUED` -> `PAID`; `ISSUED` -> `VOID`. (Ver `OPEN_QUESTION-02` respecto a `DRAFT` -> `VOID` / `DELETE`).
   - Cualquier transición no permitida (p. ej. `DRAFT` -> `PAID`, `PAID` -> `VOID`, `VOID` -> `PAID`) responde `409 Conflict` (`INVALID_INVOICE_TRANSITION` o `INVOICE_IMMUTABLE`).
   - Una vez que `status` es `PAID` o `VOID` (e igualmente las líneas de una factura `ISSUED`), cualquier intento de `PATCH` o `DELETE` responde `409 Conflict` (`INVOICE_IMMUTABLE`).
5. **Paginación estándar**: `GET /api/v1/invoices` usa `?page=1&limit=20` (máx. `100`) y retorna `{ data: [...], meta: { page, limit, total, totalPages } }`.

---

## 6. Requisitos multilenguaje (`es` / `en`)

- **Backend**:
  - Resolver idioma mediante `resolveLocale(Accept-Language)` con respaldo al locale del usuario/tenant y `'es'`.
  - Mantener códigos de error estables en inglés (`SCREAMING_SNAKE_CASE`) en `error.code` y mensajes localizados en `error.message` y `error.details[].message`.
  - Enums almacenados y transportados en inglés (`InvoiceStatus`, `InvoiceLineType`, `PaymentMethod`).
- **Frontend**:
  - Cero textos visibles codificados directamente; etiquetas de estados (`Borrador`/`Draft`, `Emitida`/`Issued`, `Pagada`/`Paid`, `Anulada`/`Void`), tipos de línea (`Servicio`/`Service`, `Producto`/`Product`), métodos de pago, mensajes de stock insuficiente y confirmaciones viven en `packages/frontend/messages/es.json` y `en.json` bajo el namespace `invoicing` (y `common`) con paridad estricta de claves.
  - Formatear importes monetarios, porcentajes, cantidades y fechas (`issuedAt`, `paidAt`, `voidedAt`, `createdAt`) con `Intl.NumberFormat` e `Intl.DateTimeFormat` vinculados al locale activo.
  - Conmutación dinámica mediante `LanguageSwitcher` sin perder el estado del compositor o filtros.

---

## 7. Lista de Historias de Usuario

| ID | Título | Prioridad | Dependencias | Archivo |
| :--- | :--- | :--- | :--- | :--- |
| `US-001` | Creación, edición y descarte de borrador de factura | `high` | `none` (lectura de `MOD-01`..`MOD-04`) | [`US-001-create-and-edit-draft-invoice.md`](./user-stories/US-001-create-and-edit-draft-invoice.md) |
| `US-002` | Listado paginado, filtros y detalle de factura | `high` | `US-001` | [`US-002-list-and-view-invoices.md`](./user-stories/US-002-list-and-view-invoices.md) |
| `US-003` | Emisión de factura con deducción automática y atómica de stock | `high` | `US-001` | [`US-003-issue-invoice-and-deduct-stock.md`](./user-stories/US-003-issue-invoice-and-deduct-stock.md) |
| `US-004` | Registro de pago de factura emitida (`PAID`) | `high` | `US-003` | [`US-004-mark-invoice-paid.md`](./user-stories/US-004-mark-invoice-paid.md) |
| `US-005` | Anulación de factura (`VOID`) e inmutabilidad estricta | `medium` | `US-003` | [`US-005-void-invoice-and-immutability.md`](./user-stories/US-005-void-invoice-and-immutability.md) |

---

## 8. Preguntas Abiertas (`OPEN_QUESTION`)

> [!IMPORTANT]
> Las siguientes decisiones requieren confirmación humana antes de pasar este PRD a estado `ready` e iniciar la implementación.

1. **`OPEN_QUESTION-01` (Reversión de inventario al anular `VOID` una factura `ISSUED`)**:
   - **Contexto**: `FR-05.2` deduce stock (`StockMovement` `OUT`) al emitir (`ISSUED`), y `FR-05.3` permite anular (`ISSUED -> VOID`).
   - **Pregunta**: Al pasar una factura `ISSUED` a `VOID`, ¿el sistema debe generar automáticamente movimientos `IN` compensatorios en `MOD-04` para reintegrar el stock de sus líneas `PRODUCT`, o la reposición debe realizarse manualmente en Inventario?

2. **`OPEN_QUESTION-02` (Descarte vs. anulación de `DRAFT` e inmutabilidad de `ISSUED`)**:
   - **Contexto**: `FR-05.3` indica `DRAFT -> ISSUED -> PAID | VOID` y que `PAID` y `VOID` son inmutables.
   - **Pregunta**: ¿Se permite transicionar directamente `DRAFT -> VOID` o los borradores solo pueden descartarse mediante `DELETE /api/v1/invoices/{invoiceId}`? Asimismo, ¿una factura en estado `ISSUED` bloquea ya la edición de líneas (`PATCH`), obligando a anularla (`VOID`) si hubo error?

3. **`OPEN_QUESTION-03` (Permisos RBAC para `VOID` y visibilidad de `VET`)**:
   - **Contexto**: El intake indica que `ADMIN` o `RECEPTIONIST` crean, listan, ven y actualizan borradores.
   - **Pregunta**: ¿`RECEPTIONIST` puede emitir (`ISSUED`), cobrar (`PAID`) y anular (`VOID`) facturas, o la anulación (`VOID`) debe restringirse únicamente a `ADMIN`? ¿El rol `VET` puede consultar en solo lectura facturas vinculadas a sus citas/historias clínicas o recibe `403` en todo `MOD-05`?

4. **`OPEN_QUESTION-04` (Numeración correlativa, moneda e impuestos)**:
   - **Contexto**: Las facturas incluyen `invoiceNumber`, precios e impuestos.
   - **Pregunta**: ¿Se aprueba asignar `invoiceNumber` correlativo por clínica únicamente al pasar a `ISSUED` (p. ej. `INV-YYYY-NNNN`) para no dejar huecos por borradores eliminados? ¿La tasa de impuesto (`taxRatePct`) se configura por línea o hereda una tasa predeterminada del `Tenant` junto con su moneda?

5. **`OPEN_QUESTION-05` (Pagos totales únicos y precio por defecto desde `Product.salePrice`)**:
   - **Contexto**: `FR-05.3` define un único estado `PAID` tras `ISSUED`.
   - **Pregunta**: ¿Se confirma que el MVP solo soporta pago único total (sin pagos parciales ni abonos)? Al añadir una línea `PRODUCT`, ¿el frontend precarga `Product.salePrice` permitiendo que `ADMIN`/`RECEPTIONIST` ajuste `unitPrice` en el borrador o debe tomarse siempre el precio de catálogo sin modificación?

6. **`OPEN_QUESTION-06` (Multiplicidad y coherencia de vínculos con `Appointment` y `MedicalRecord`)**:
   - **Contexto**: Una factura puede vincularse opcionalmente a un `appointmentId` y/o `medicalRecordId`.
   - **Pregunta**: ¿Pueden existir múltiples facturas asociadas a una misma cita o visita (por ejemplo, tras anular `VOID` una factura previa y emitir una nueva), y debe validarse en backend que `medicalRecordId` pertenezca a una mascota del `ownerId` facturado?
