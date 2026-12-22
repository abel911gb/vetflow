---
id: US-006
prd_ref: 001-owners-and-pets
fr_refs: [FR-01.4, BR-01, BR-02, BR-04]
depends_on: [US-001, US-004]
priority: high
---

# US-006: Búsqueda unificada de propietarios y mascotas

## Narrativa
- **Como** recepcionista, veterinario o administrador de la clínica
- **Quiero** buscar rápidamente desde una barra unificada por nombre de mascota, número de microchip, nombre completo del propietario o número de teléfono
- **Para** localizar al paciente o cliente en segundos durante la atención en mostrador o consulta.

## Criterios de Aceptación

1. **Camino feliz — Coincidencias mixtas por nombre, teléfono o microchip**
   - **Dado** registros activos en el tenant `T1` (y otros en `T2`)
   - **Cuando** un usuario de `T1` consulta `GET /api/v1/search?q=<término>&page=1&limit=20` ingresando parte del nombre de una mascota, el número de microchip, el nombre/apellidos del propietario o su teléfono
   - **Entonces** el sistema retorna HTTP `200 OK` con resultados paginados (`data` + `meta`) de tipo `OWNER` y/o `PET` pertenecientes únicamente a `T1` (excluyendo registros con `deletedAt != null`), permitiendo navegar desde la UI directamente al detalle del propietario o de la mascota.

2. **Validación de parámetro de búsqueda y paginación**
   - **Dado** una petición `GET /api/v1/search` sin parámetro `q` o con `q` de menos de 2 caracteres (o con `limit > 100`)
   - **Cuando** el backend valida los parámetros de consulta con `Accept-Language: es` o `en`
   - **Entonces** responde HTTP `400 Bad Request` con `{ error: { code: "VALIDATION_ERROR", message, details } }` en el idioma solicitado.

3. **Estado vacío y manejo de errores en interfaz bilingüe (`BR-04`)**
   - **Dado** una búsqueda que no produce coincidencias (o un fallo de red) en la vista unificada
   - **Cuando** finaliza la consulta en el frontend
   - **Entonces** se muestra un estado vacío claro o un mensaje de error recuperable traducido al idioma activo (`es` / `en`), actualizándose dinámicamente si el usuario alterna el `LanguageSwitcher`.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/search`
- **Roles RBAC**: `ADMIN`, `VET`, `RECEPTIONIST`
- **Namespaces i18n**: `search`, `owners`, `pets`, `common`
- **Rendimiento**: Contemplar índices en PostgreSQL/Prisma sobre `tenantId`, `phone`, `microchipNumber` y búsqueda insensible a mayúsculas/acentos (`ILIKE` o trigramas según diseño en arquitectura).
