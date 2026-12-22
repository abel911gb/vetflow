---
id: US-001
prd_ref: 005-invoicing
fr_refs: [FR-05.1, FR-05.3, BR-01, BR-03, BR-04]
depends_on: none
priority: high
---

# US-001: Creación, edición y descarte de borrador de factura

## Narrativa
- **Como** administrador o recepcionista de la clínica (`ADMIN`, `RECEPTIONIST`)
- **Quiero** crear, modificar y descartar facturas en estado borrador (`DRAFT`) combinando líneas de servicios y productos del inventario
- **Para** preparar el detalle de cobro vinculado al propietario (y opcionalmente a su cita o visita clínica) antes de emitir la factura definitiva.

## Criterios de Aceptación

1. **Camino feliz — Creación y actualización de borrador sin deducción de stock**
   - **Dado** un usuario `ADMIN` o `RECEPTIONIST` en el tenant `T1`, un propietario activo `O1` y un producto activo `P1` de `MOD-04`
   - **Cuando** envía `POST /api/v1/invoices` con `ownerId = O1`, `appointmentId`/`medicalRecordId` opcionales y `lines` mezclando ítems `SERVICE` y `PRODUCT`, o modifica líneas mediante `PATCH /api/v1/invoices/{invoiceId}` mientras `status = "DRAFT"`
   - **Entonces** el sistema deriva `tenantId = T1` del JWT, calcula `lineSubtotal`, `lineTaxAmount`, `lineTotal`, `subtotal`, `taxAmount` y `totalAmount` en el servidor, guarda la factura en `DRAFT` sin descontar `P1.currentStock`, retorna HTTP `201 Created` (o `200 OK` en `PATCH`) y permite descartar el borrador con `DELETE /api/v1/invoices/{invoiceId}` (`204 No Content`).

2. **Validación cruzada de referencias y aislamiento multi-tenant (`BR-01`)**
   - **Dado** una línea `PRODUCT` sin `productId` o con un `productId` archivado, o una cita `appointmentId` perteneciente a otro propietario u otro tenant `T2`
   - **Cuando** se envía `POST /api/v1/invoices` o `PATCH /api/v1/invoices/{invoiceId}` con `Accept-Language: en` (o `es`)
   - **Entonces** responde HTTP `400 Bad Request` (`VALIDATION_ERROR`), `404 Not Found` (`OWNER_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `APPOINTMENT_NOT_FOUND`, `MEDICAL_RECORD_NOT_FOUND`) o `409 Conflict` (`PRODUCT_ARCHIVED`, `APPOINTMENT_OWNER_MISMATCH`) con mensaje localizado.

3. **Bloqueo de edición fuera de `DRAFT` y compositor bilingüe (`FR-05.3`, `BR-04`)**
   - **Dado** una factura que ya no está en `DRAFT` (`ISSUED`, `PAID` o `VOID`) o un usuario `VET` intentando crear/modificar un borrador
   - **Cuando** intenta ejecutar `PATCH` o `DELETE` sobre `/api/v1/invoices/{invoiceId}` o cuando un usuario autorizado alterna `LanguageSwitcher` en el compositor
   - **Entonces** `VET` recibe HTTP `403 Forbidden` (`FORBIDDEN`), las facturas `PAID`/`VOID` responden HTTP `409 Conflict` (`INVOICE_IMMUTABLE`), y el compositor en UI actualiza etiquetas (`Servicio`/`Service`, `Producto`/`Product`, totales `Intl`) entre español e inglés sin perder las líneas capturadas.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/invoices`, `PATCH /api/v1/invoices/{invoiceId}`, `DELETE /api/v1/invoices/{invoiceId}`
- **Roles RBAC**: `ADMIN`, `RECEPTIONIST` (alcance de `VET` sujeto a `OPEN_QUESTION-03`).
- **Dependencias de dominio**: `Owner` (`MOD-01`), `Product` (`MOD-04`), y opcionales `Appointment` (`MOD-02`) / `MedicalRecord` (`MOD-03`).
- **Namespaces i18n**: `invoicing`, `inventory`, `owners`, `common`.
