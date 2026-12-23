---
id: US-005
prd_ref: 003-medical-reports
fr_refs: [FR-03.3, BR-01, BR-04]
depends_on: [US-002, US-004]
priority: high
---

# US-005: Línea temporal clínica cronológica de la mascota

## Narrativa
- **Como** veterinario o miembro autorizado del equipo de la clínica
- **Quiero** visualizar una línea temporal cronológica paginada con todas las visitas médicas, diagnósticos, vacunaciones, tratamientos y anexos de una mascota
- **Para** comprender rápidamente la evolución clínica completa del paciente antes o durante la consulta.

## Criterios de Aceptación

1. **Camino feliz — Línea temporal cronológica paginada y filtrable**
   - **Dado** una mascota `P1` en el tenant `T1` con múltiples registros clínicos (consultas, vacunaciones y tratamientos) y anexos
   - **Cuando** un usuario autorizado consulta `GET /api/v1/pets/{petId}/medical-timeline?page=1&limit=20` (con filtro opcional por `recordType` o `status`) o abre la vista de historial clínico de `P1`
   - **Entonces** la API retorna HTTP `200 OK` con `{ data: [...entradas ordenadas por visitDate DESC incluyendo DRAFT y SIGNED por defecto...], meta }`, incluyendo resumen de constantes vitales, diagnósticos, tratamientos/vacunaciones y conteo/detalle de anexos (redactando `internalNotes` a `null` si el rol es `RECEPTIONIST`), sin mezclar datos de otras mascotas ni de otro tenant.

2. **Aislamiento multi-tenant y mascota inexistente o archivada**
   - **Dado** un `petId` inexistente, eliminado lógicamente (`deletedAt != null`) o perteneciente al tenant `T2`
   - **Cuando** un usuario de `T1` solicita `GET /api/v1/pets/{petId}/medical-timeline`
   - **Entonces** la API responde HTTP `404 Not Found` (`PET_NOT_FOUND`) con mensaje localizado según `Accept-Language`.

3. **Presentación bilingüe, unidades clínicas y estados de UI (`BR-04`)**
   - **Dado** un usuario consultando la línea temporal de la mascota en español o inglés
   - **Cuando** la mascota aún no tiene registros clínicos, la petición está cargando, ocurre un error, o el usuario cambia el `LanguageSwitcher`
   - **Entonces** la vista muestra estados explícitos internacionalizados (`loading`, `empty`, `error`), traduce tipos de visita/tratamiento (`Vacunación`/`Vaccination`, `Medicación`/`Medication`) y formatea fechas (`visitDate`), pesos (`kg`) y temperaturas (`°C`) mediante `Intl` en el idioma activo.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/pets/{petId}/medical-timeline`
- **Roles RBAC**: `VET`, `ADMIN`, `RECEPTIONIST` (solo lectura; `internalNotes` redactado a `null` para `RECEPTIONIST`).
- **Namespaces i18n**: `medicalRecords`, `pets`, `common`.
- **Decisiones confirmadas**: `OPEN_QUESTION-06` (incluye `DRAFT` + `SIGNED` por defecto ordenados por `visitDate DESC`).
