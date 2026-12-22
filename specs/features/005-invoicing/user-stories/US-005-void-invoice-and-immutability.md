---
id: US-005
prd_ref: 005-invoicing
fr_refs: [FR-05.3, BR-01, BR-03, BR-04]
depends_on: [US-003]
priority: medium
---

# US-005: Anulación de factura (`VOID`) e inmutabilidad estricta

## Narrativa
- **Como** administrador de la clínica (`ADMIN`, y según política RBAC en `OPEN_QUESTION-03`)
- **Quiero** anular (`VOID`) una factura emitida (`ISSUED`) registrando el motivo obligatorio de anulación y garantizando que las facturas `PAID` y `VOID` sean inmutables
- **Para** mantener un registro contable íntegro y auditable ante errores de facturación o cancelaciones.

## Criterios de Aceptación

1. **Camino feliz — Anulación de factura `ISSUED` con motivo obligatorio**
   - **Dado** una factura `I1` en estado `ISSUED` en el tenant `T1`
   - **Cuando** el usuario autorizado envía `POST /api/v1/invoices/{invoiceId}/void` con `{ voidReason: "Error en servicio facturado" }`
   - **Entonces** el sistema cambia `status` a `"VOID"`, registra `voidReason`, `voidedBy = currentUserId`, `voidedAt = now() (UTC)` y `updatedBy`, responde HTTP `200 OK` (ejecutando reversión de stock si se confirma en `OPEN_QUESTION-01`) y muestra la insignia traducida `Anulada`/`Void`.

2. **Inmutabilidad estricta de facturas `PAID` y `VOID` (`409 Conflict`, `INVOICE_IMMUTABLE`)**
   - **Dado** una factura en estado `PAID` o `VOID` en el tenant `T1`
   - **Cuando** cualquier usuario intenta editarla (`PATCH`), eliminarla (`DELETE`), emitirla (`POST .../issue`), cobrarla (`POST .../pay`) o anularla (`POST .../void`)
   - **Entonces** la API rechaza toda operación con HTTP `409 Conflict` y `{ error: { code: "INVOICE_IMMUTABLE", message, details } }` localizado según `Accept-Language`, sin modificar el registro.

3. **Motivo obligatorio, control RBAC y confirmación bilingüe en UI (`BR-04`)**
   - **Dado** una solicitud de anulación sin `voidReason`, o un rol no autorizado (`VET` / `OPEN_QUESTION-03`), o el modal de confirmación en español/inglés
   - **Cuando** se envía la petición o se alterna `LanguageSwitcher`
   - **Entonces** la falta de `voidReason` devuelve HTTP `400 Bad Request` (`VALIDATION_ERROR`) localizado, los roles no autorizados reciben HTTP `403 Forbidden`, y el diálogo en UI advierte de la irreversibilidad de anular la factura en el idioma activo (`es` / `en`).

## Notas Técnicas
- **Endpoints**: `POST /api/v1/invoices/{invoiceId}/void`
- **Roles RBAC**: `ADMIN` (alcance de `RECEPTIONIST` sujeto a `OPEN_QUESTION-03`).
- **Namespaces i18n**: `invoicing`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-01` (reversión automática de stock al anular) y `OPEN_QUESTION-02` (`DRAFT` -> `VOID`).
