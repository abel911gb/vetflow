---
id: US-004
prd_ref: 003-medical-reports
fr_refs: [FR-03.2, BR-01, BR-03, BR-04]
depends_on: [US-003]
priority: medium
---

# US-004: Registro y consulta de anexos en historia clínica firmada

## Narrativa
- **Como** veterinario de la clínica (`VET`)
- **Quiero** añadir y consultar anexos (`Addendum`) con autor y fecha/hora UTC sobre un registro clínico ya firmado (`SIGNED`)
- **Para** ampliar información clínica o corregir observaciones posteriores sin alterar el informe original inmutable.

## Criterios de Aceptación

1. **Camino feliz — Creación y listado paginado de anexos en registro `SIGNED`**
   - **Dado** un registro clínico `R1` en estado `SIGNED` dentro del tenant `T1`
   - **Cuando** un veterinario envía `POST /api/v1/medical-records/{recordId}/addendums` con `{ content }` válido y luego consulta `GET /api/v1/medical-records/{recordId}/addendums?page=1&limit=20`
   - **Entonces** el sistema crea el `Addendum` asignando `createdBy = currentUserId` y `createdAt = now() (UTC)` del servidor, responde HTTP `201 Created`, y el listado retorna los anexos ordenados cronológicamente con paginación estándar sin modificar ningún campo del `MedicalRecord` original.

2. **Rechazo de anexos sobre registros en borrador (`DRAFT`)**
   - **Dado** un registro clínico `R2` que aún está en estado `DRAFT` en el tenant `T1`
   - **Cuando** se intenta ejecutar `POST /api/v1/medical-records/{recordId}/addendums`
   - **Entonces** el sistema responde HTTP `409 Conflict` con `{ error: { code: "MEDICAL_RECORD_NOT_SIGNED", message, details } }` localizado según `Accept-Language`, indicando que los borradores deben editarse directamente antes de firmarse.

3. **Control de permisos, validación de contenido y UI bilingüe (`BR-04`)**
   - **Dado** un usuario `RECEPTIONIST`, o un veterinario que envía `content` vacío, o un usuario visualizando la sección de anexos en español/inglés
   - **Cuando** se invoca `POST .../addendums` o se alterna `LanguageSwitcher`
   - **Entonces** `RECEPTIONIST` recibe HTTP `403 Forbidden`, `content` vacío devuelve HTTP `400 Bad Request` (`VALIDATION_ERROR`) localizado, y la interfaz muestra el formulario de nuevo anexo y los registros existentes con fechas formateadas vía `Intl` en el idioma activo.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/medical-records/{recordId}/addendums`, `GET /api/v1/medical-records/{recordId}/addendums`
- **Roles RBAC**: Creación: `VET`, `ADMIN`; prohibido para `RECEPTIONIST` (`403 FORBIDDEN`). Lectura: `VET`, `ADMIN`, `RECEPTIONIST`.
- **Namespaces i18n**: `medicalRecords`, `common`.
- **Inmutabilidad**: No se exponen operaciones `PATCH` ni `DELETE` sobre anexos.
