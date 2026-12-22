---
id: US-003
prd_ref: 003-medical-reports
fr_refs: [FR-03.2, BR-01, BR-03, BR-04]
depends_on: [US-001]
priority: high
---

# US-003: Firma definitiva y bloqueo inmutable de historia clínica

## Narrativa
- **Como** veterinario responsable (`VET`)
- **Quiero** finalizar y firmar (`SIGNED`) un registro clínico que se encuentra en borrador (`DRAFT`)
- **Para** garantizar su integridad médico-legal impidiendo cualquier modificación o borrado posterior.

## Criterios de Aceptación

1. **Camino feliz — Firma irreversible de un registro `DRAFT`**
   - **Dado** un registro médico en estado `DRAFT` en el tenant `T1` con `anamnesis` válida
   - **Cuando** el veterinario confirma la acción de firma en la interfaz o envía `POST /api/v1/medical-records/{recordId}/sign`
   - **Entonces** el sistema cambia de forma irreversible `status` a `"SIGNED"`, registra `signedBy = currentUserId`, `signedAt = now() (UTC)` y `updatedBy`, responde HTTP `200 OK` con el registro firmado, y la UI bloquea los campos de edición mostrando la insignia traducida de `Firmado`/`Signed`.

2. **Bloqueo estricto contra sobrescritura, borrado o doble firma (`FR-03.2`)**
   - **Dado** un registro médico en estado `SIGNED` en el tenant `T1`
   - **Cuando** cualquier usuario intenta modificarlo (`PATCH /api/v1/medical-records/{recordId}`), eliminarlo (`DELETE /api/v1/medical-records/{recordId}`) o volver a firmarlo (`POST /api/v1/medical-records/{recordId}/sign`)
   - **Entonces** la API rechaza la operación con HTTP `409 Conflict` y `{ error: { code: "MEDICAL_RECORD_IMMUTABLE", message, details } }` localizado según `Accept-Language`, sin alterar el registro almacenado.

3. **Control de rol (`RECEPTIONIST`) y diálogo de confirmación bilingüe (`BR-04`)**
   - **Dado** un usuario `RECEPTIONIST` intentando firmar un registro, o un veterinario abriendo el diálogo de confirmación previo a firmar
   - **Cuando** `RECEPTIONIST` invoca `/sign` o el veterinario visualiza la advertencia de irreversibilidad en español o inglés
   - **Entonces** `RECEPTIONIST` recibe HTTP `403 Forbidden` (`FORBIDDEN`), y el diálogo de confirmación advierte de forma traducida (`es` / `en`) que el registro no podrá editarse ni eliminarse tras la firma.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/medical-records/{recordId}/sign`
- **Roles RBAC**: `VET` (alcance de `ADMIN` sujeto a `OPEN_QUESTION-02`); prohibido para `RECEPTIONIST`.
- **Namespaces i18n**: `medicalRecords`, `common`.
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-05` sobre requisitos mínimos de completitud al firmar.
