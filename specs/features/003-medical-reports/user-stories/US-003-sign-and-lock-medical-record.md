---
id: US-003
prd_ref: 003-medical-reports
fr_refs: [FR-03.2, BR-01, BR-03, BR-04]
depends_on: [US-001]
priority: high
---

# US-003: Firma definitiva y bloqueo inmutable de historia clínica

## Narrativa
- **Como** veterinario o administrador responsable (`VET`, `ADMIN`)
- **Quiero** finalizar y firmar (`SIGNED`) un registro clínico que se encuentra en borrador (`DRAFT`)
- **Para** garantizar su integridad médico-legal impidiendo cualquier modificación o borrado posterior.

## Criterios de Aceptación

1. **Camino feliz — Firma irreversible de un registro `DRAFT` completo**
   - **Dado** un registro médico en estado `DRAFT` en el tenant `T1` con `anamnesis` válida y al menos un `Diagnosis` o un `Treatment`
   - **Cuando** el usuario autorizado (`VET` o `ADMIN`) confirma la acción de firma en la interfaz o envía `POST /api/v1/medical-records/{recordId}/sign`
   - **Entonces** el sistema cambia de forma irreversible `status` a `"SIGNED"`, registra `signedBy = currentUserId`, `signedAt = now() (UTC)` y `updatedBy`, responde HTTP `200 OK` con el registro firmado, y la UI bloquea los campos de edición mostrando la insignia traducida de `Firmado`/`Signed`.

2. **Bloqueo por completitud mínima (`409`) o inmutabilidad tras firma (`FR-03.2`)**
   - **Dado** un registro médico en `DRAFT` sin ningún `Diagnosis` ni `Treatment` (o un registro ya en estado `SIGNED`) en el tenant `T1`
   - **Cuando** se intenta firmar el `DRAFT` incompleto (`POST .../sign`) o se intenta modificar (`PATCH`), eliminar (`DELETE`) o volver a firmar (`POST .../sign`) un registro `SIGNED`
   - **Entonces** la API rechaza la operación con HTTP `409 Conflict` y código `MEDICAL_RECORD_INCOMPLETE` (para borrador sin diagnóstico ni tratamiento) o `MEDICAL_RECORD_IMMUTABLE` (para registro `SIGNED`) localizado según `Accept-Language`, sin alterar el registro almacenado.

3. **Control de rol (`RECEPTIONIST`) y diálogo de confirmación bilingüe (`BR-04`)**
   - **Dado** un usuario `RECEPTIONIST` intentando firmar un registro, o un veterinario abriendo el diálogo de confirmación previo a firmar
   - **Cuando** `RECEPTIONIST` invoca `/sign` o el veterinario visualiza la advertencia de irreversibilidad en español o inglés
   - **Entonces** `RECEPTIONIST` recibe HTTP `403 Forbidden` (`FORBIDDEN`), y el diálogo de confirmación advierte de forma traducida (`es` / `en`) que el registro no podrá editarse ni eliminarse tras la firma.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/medical-records/{recordId}/sign`
- **Roles RBAC**: `VET`, `ADMIN` (confirmado en `OPEN_QUESTION-02`); prohibido para `RECEPTIONIST` (`403 FORBIDDEN`).
- **Namespaces i18n**: `medicalRecords`, `common`.
- **Decisiones confirmadas**: `OPEN_QUESTION-05` (completitud mínima al firmar: `anamnesis` + >=1 `Diagnosis` o `Treatment`).
