---
id: US-002
prd_ref: 001-owners-and-pets
fr_refs: [FR-01.1, BR-01, BR-02, BR-04]
depends_on: [US-001]
priority: high
---

# US-002: Listado paginado y detalle de propietario

## Narrativa
- **Como** miembro del equipo de la clínica (`ADMIN`, `VET` o `RECEPTIONIST`)
- **Quiero** consultar el listado paginado de propietarios activos y acceder al detalle de un propietario específico
- **Para** revisar rápidamente sus datos de contacto, su idioma preferido y sus mascotas asociadas.

## Criterios de Aceptación

1. **Camino feliz — Listado paginado y exclusión de eliminados**
   - **Dado** que existen 25 propietarios activos y 2 eliminados lógicamente (`deletedAt != null`) en el tenant `T1`, más 5 propietarios en el tenant `T2`
   - **Cuando** un usuario de `T1` solicita `GET /api/v1/owners?page=1&limit=20` o abre la vista principal de propietarios
   - **Entonces** la API responde HTTP `200 OK` con `{ data: [...20 propietarios de T1...], meta: { page: 1, limit: 20, total: 25, totalPages: 2 } }`, excluyendo registros de `T2` y registros eliminados lógicamente.

2. **Consulta de detalle de propietario y aislamiento entre tenants**
   - **Dado** un propietario `O2` perteneciente al tenant `T2` (o un `ownerId` inexistente o eliminado lógicamente)
   - **Cuando** un usuario autenticado del tenant `T1` solicita `GET /api/v1/owners/{ownerId}`
   - **Entonces** la API responde HTTP `404 Not Found` con `{ error: { code: "OWNER_NOT_FOUND", message, details: [] } }` localizado según `Accept-Language`.

3. **Estados explícitos de UI (`loading`, `empty`, `error`) y formato bilingüe (`BR-04`)**
   - **Dado** un usuario navegando en el listado o detalle de propietarios en español o inglés
   - **Cuando** no hay propietarios registrados, la petición está en curso o falla la carga
   - **Entonces** la interfaz renderiza estados diferenciados e internacionalizados (`loading`, `empty` y `error`) usando claves de `es.json` / `en.json` y formatea fechas de registro con `Intl.DateTimeFormat` acorde al locale activo.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/owners`, `GET /api/v1/owners/{ownerId}`
- **Roles RBAC**: `ADMIN`, `VET`, `RECEPTIONIST`
- **Namespaces i18n**: `owners`, `pets`, `common`
- **Paginación**: Reutilizar `PaginationQuerySchema` y `createPaginatedResponseSchema` de `@vetflow/shared`.
