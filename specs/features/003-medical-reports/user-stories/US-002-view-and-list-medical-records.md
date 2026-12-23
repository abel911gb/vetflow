---
id: US-002
prd_ref: 003-medical-reports
fr_refs: [FR-03.1, BR-01, BR-04]
depends_on: [US-001]
priority: high
---

# US-002: Listado paginado y consulta de detalle de historia clínica

## Narrativa
- **Como** miembro autorizado del equipo de la clínica (`VET`, `ADMIN`, y `RECEPTIONIST` en modo solo lectura sin notas internas)
- **Quiero** listar de forma paginada y filtrada los registros médicos y consultar el detalle completo de una visita clínica
- **Para** revisar antecedentes, constantes vitales, diagnósticos, tratamientos y estado de firma de cada registro.

## Criterios de Aceptación

1. **Camino feliz — Listado paginado con filtros eisolation multi-tenant**
   - **Dado** registros clínicos en el tenant `T1` (y otros en `T2`) con distintos estados (`DRAFT`, `SIGNED`), mascotas y fechas
   - **Cuando** un usuario autorizado de `T1` consulta `GET /api/v1/medical-records?petId=P1&status=SIGNED&from=...&to=...&page=1&limit=20`
   - **Entonces** la API responde HTTP `200 OK` con `{ data: [...registros de T1...], meta: { page: 1, limit: 20, total, totalPages } }`, ordenados por `visitDate` descendente, sin exponer registros de `T2`.

2. **Consulta de detalle, ocultación de `internalNotes` para `RECEPTIONIST` y aislamiento entre tenants**
   - **Dado** un registro médico existente en `T1` con `internalNotes` y otro `R2` perteneciente a `T2` (o un `recordId` inexistente)
   - **Cuando** un usuario `VET`/`ADMIN` o un `RECEPTIONIST` de `T1` solicita `GET /api/v1/medical-records/{recordId}` (o intenta consultar `R2`)
   - **Entonces** retorna HTTP `200 OK` con `internalNotes` visible para `VET`/`ADMIN` y redactado a `null` para `RECEPTIONIST` (y omitido en su vista de UI), y HTTP `404 Not Found` (`MEDICAL_RECORD_NOT_FOUND`) para `R2` o IDs inexistentes.

3. **Estados explícitos de UI (`loading`, `empty`, `error`) y formato clínico `Intl` (`BR-04`)**
   - **Dado** un usuario visualizando el listado o detalle clínico en español o inglés
   - **Cuando** la carga está en curso, no existen registros o ocurre un error de red, o cuando cambia el idioma mediante `LanguageSwitcher`
   - **Entonces** la UI renderiza estados diferenciados e internacionalizados (`loading`, `empty`, `error`), traduce enums (`Borrador`/`Draft`, `Firmado`/`Signed`, categorías de tratamiento) y formatea fechas (`visitDate`, `signedAt`) y decimales (`weightKg`, `temperatureC`) con `Intl.DateTimeFormat` e `Intl.NumberFormat`.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/medical-records`, `GET /api/v1/medical-records/{recordId}`
- **Roles RBAC**: `VET`, `ADMIN`, `RECEPTIONIST` (solo lectura; `internalNotes` redactado a `null` para `RECEPTIONIST` según `OPEN_QUESTION-02`).
- **Namespaces i18n**: `medicalRecords`, `common`.
- **Paginación**: Reutilizar `PaginationQuerySchema` y `createPaginatedResponseSchema` de `@vetflow/shared`.
