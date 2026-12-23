---
id: US-001
prd_ref: 003-medical-reports
fr_refs: [FR-03.1, FR-03.2, BR-01, BR-03, BR-04]
depends_on: none
priority: high
---

# US-001: Creación, edición y descarte de borrador de historia clínica

## Narrativa
- **Como** veterinario o administrador de la clínica (`VET`, `ADMIN`)
- **Quiero** crear, editar y descartar registros clínicos en estado borrador (`DRAFT`) vinculados a una mascota (`ACTIVE`, `DECEASED` o `INACTIVE`) y opcionalmente a una cita elegible
- **Para** documentar la anamnesis, signos vitales, diagnósticos, tratamientos y notas internas antes de firmar definitivamente la visita.

## Criterios de Aceptación

1. **Camino feliz — Creación y actualización de borrador clínico (`DRAFT`)**
   - **Dado** un veterinario autenticado en el tenant `T1`, una mascota `P1` de `T1` y opcionalmente una cita `A1` perteneciente a `P1` en `T1`
   - **Cuando** envía `POST /api/v1/medical-records` con `petId`, `appointmentId` (opcional), `recordType`, `anamnesis`, `weightKg`, `temperatureC`, `diagnoses[]`, `treatments[]` e `internalNotes`, o modifica campos mediante `PATCH /api/v1/medical-records/{recordId}` mientras `status = "DRAFT"`
   - **Entonces** el sistema ignora cualquier `tenantId` del payload, guarda el registro con `status = "DRAFT"` y campos de auditoría (`createdBy`, `updatedBy`, timestamps UTC), retorna HTTP `201 Created` (o `200 OK` en `PATCH`) y permite descartar el borrador mediante `DELETE /api/v1/medical-records/{recordId}` (`204 No Content`).

2. **Coherencia entre `petId` y `appointmentId`, unicidad `1:1` y aislamiento multi-tenant (`BR-01`)**
   - **Dado** una mascota `P1` (`deletedAt === null`, aunque sea `DECEASED` o `INACTIVE`) y una cita `A2` perteneciente a otra mascota `P2`, en estado `CANCELLED`/`NO_SHOW`, ya enlazada a otro `MedicalRecord`, o perteneciente a otro tenant `T2`
   - **Cuando** se intenta crear o editar un registro enviando `petId = P1` junto con `appointmentId = A2`
   - **Entonces** el sistema rechaza la petición con HTTP `409 Conflict` (`APPOINTMENT_PET_MISMATCH`, `APPOINTMENT_NOT_ELIGIBLE` o `APPOINTMENT_ALREADY_HAS_MEDICAL_RECORD`) si `A2` está en `T1`, o HTTP `404 Not Found` (`APPOINTMENT_NOT_FOUND` / `PET_NOT_FOUND`) si pertenece a otro tenant, no existe o la mascota está archivada.

3. **Protección de roles (`RECEPTIONIST`) y validación localizada (`Accept-Language`, `BR-04`)**
   - **Dado** un usuario autenticado con rol `RECEPTIONIST` o un veterinario que envía constantes vitales inválidas (`weightKg <= 0` o `temperatureC` fuera de rango `25..46`) con `Accept-Language: en` (o `es`)
   - **Cuando** invoca `POST`, `PATCH` o `DELETE` sobre `/api/v1/medical-records`
   - **Entonces** `RECEPTIONIST` recibe HTTP `403 Forbidden` (`FORBIDDEN`), los errores de validación devuelven HTTP `400 Bad Request` (`VALIDATION_ERROR`) en el idioma solicitado y el formulario clínico actualiza todas sus etiquetas entre español e inglés al cambiar `LanguageSwitcher`.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/medical-records`, `PATCH /api/v1/medical-records/{recordId}`, `DELETE /api/v1/medical-records/{recordId}`
- **Roles RBAC**: `VET`, `ADMIN` (confirmado en `OPEN_QUESTION-02`); prohibido para `RECEPTIONIST` (`403 FORBIDDEN`).
- **Dependencia de dominio**: Lectura/validación contra `Pet` (`001-owners-and-pets`) y `Appointment` opcional `1:1` (`002-scheduling-and-appointments`).
- **Namespaces i18n**: `medicalRecords`, `pets`, `common`.
