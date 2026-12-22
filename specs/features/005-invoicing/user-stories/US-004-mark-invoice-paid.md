---
id: US-004
prd_ref: 005-invoicing
fr_refs: [FR-05.3, BR-01, BR-03, BR-04]
depends_on: [US-003]
priority: high
---

# US-004: Registro de pago de factura emitida (`PAID`)

## Narrativa
- **Como** administrador o recepcionista de la clínica (`ADMIN`, `RECEPTIONIST`)
- **Quiero** marcar una factura emitida (`ISSUED`) como pagada (`PAID`) indicando el método de pago
- **Para** cerrar el ciclo de cobro y bloquear definitivamente la factura como registro contable inmutable.

## Criterios de Aceptación

1. **Camino feliz — Transición `ISSUED` -> `PAID` con auditoría**
   - **Dado** una factura `I1` en estado `ISSUED` dentro del tenant `T1`
   - **Cuando** un usuario autorizado envía `POST /api/v1/invoices/{invoiceId}/pay` con `{ paymentMethod: "CARD" }` (o confirma el diálogo de cobro en UI)
   - **Entonces** el sistema cambia `status` a `"PAID"`, registra `paymentMethod`, `paidBy = currentUserId`, `paidAt = now() (UTC)` y `updatedBy`, responde HTTP `200 OK` y la UI actualiza la insignia a `Pagada`/`Paid` bloqueando ediciones y futuras transiciones.

2. **Rechazo de cobro desde estados inválidos o inmutables (`FR-05.3`)**
   - **Dado** una factura en estado `DRAFT`, `PAID` o `VOID` en el tenant `T1`
   - **Cuando** se intenta invocar `POST /api/v1/invoices/{invoiceId}/pay`
   - **Entonces** responde HTTP `409 Conflict` con `{ error: { code: "INVALID_INVOICE_TRANSITION", message, details } }` (para `DRAFT`) o `{ error: { code: "INVOICE_IMMUTABLE", ... } }` (para `PAID` o `VOID`) localizado según `Accept-Language`.

3. **Validación de método de pago y diálogo bilingüe (`BR-04`)**
   - **Dado** una petición sin `paymentMethod` válido o un usuario operando el diálogo de cobro en español o inglés
   - **Cuando** envía un método inválido o cambia `LanguageSwitcher`
   - **Entonces** la API responde HTTP `400 Bad Request` (`VALIDATION_ERROR`) localizado y la UI muestra las opciones de pago (`Efectivo`/`Cash`, `Tarjeta`/`Card`, `Transferencia`/`Transfer`, `Otro`/`Other`) e importe total formateado con `Intl.NumberFormat` en el idioma activo.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/invoices/{invoiceId}/pay`
- **Roles RBAC**: `ADMIN`, `RECEPTIONIST`
- **Namespaces i18n**: `invoicing`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-05` (pago total único en MVP).
