---
id: US-004
prd_ref: 001-owners-and-pets
fr_refs: [FR-01.2, FR-01.3, BR-01, BR-03, BR-04]
depends_on: [US-002]
priority: high
---

# US-004: Registro y consulta de mascotas vinculadas a propietario

## Narrativa
- **Como** miembro del equipo de la clínica (`ADMIN`, `VET` o `RECEPTIONIST`)
- **Quiero** registrar una o varias mascotas asociadas a un propietario activo y consultar el listado y detalle de mascotas
- **Para** llevar el control clínico y administrativo de cada paciente veterinario de la clínica.

## Criterios de Aceptación

1. **Camino feliz — Registro de mascota vinculada a propietario activo**
   - **Dado** un propietario activo `O1` en el tenant `T1`
   - **Cuando** el usuario envía `POST /api/v1/pets` con `ownerId = O1`, `name`, `species` (`DOG`, `CAT`, etc.), `sex`, `estimatedBirthDate`, `weightKg`, `color` y opcionalmente `microchipNumber`
   - **Entonces** el sistema crea la mascota en el tenant `T1` con estado por defecto `ACTIVE` y campos de auditoría (`createdBy`, `updatedBy`), responde HTTP `201 Created` y la muestra en la ficha del propietario.

2. **Unicidad de microchip por clínica (`409 Conflict`)**
   - **Dado** que ya existe una mascota en el tenant `T1` con `microchipNumber = "985112000123456"`
   - **Cuando** un usuario de `T1` intenta crear otra mascota con ese mismo `microchipNumber` (incluso con espacios alrededor)
   - **Entonces** el sistema rechaza el registro con HTTP `409 Conflict` y sobre `{ error: { code: "MICROCHIP_ALREADY_EXISTS", message, details } }` localizado según `Accept-Language`, mientras que otro tenant `T2` sí puede registrar ese mismo número sin conflicto.

3. **Validación de pertenencia obligatoria a propietario activo (`FR-01.3`)**
   - **Dado** un `ownerId` inexistente, eliminado lógicamente o perteneciente a otro tenant `T2`
   - **Cuando** se envía `POST /api/v1/pets` con dicho `ownerId`
   - **Entonces** el sistema rechaza la creación con HTTP `404 Not Found` (`OWNER_NOT_FOUND`) sin crear registros huérfanos.

4. **Listado filtrable, detalle y traducción de catálogos (`BR-04`)**
   - **Dado** mascotas registradas en el tenant `T1` con distintos estados (`ACTIVE`, `DECEASED`, `INACTIVE`) y especies (`DOG`, `CAT`, etc.)
   - **Cuando** el usuario consulta `GET /api/v1/pets?ownerId=O1&status=ACTIVE&page=1&limit=20` o abre la vista de mascotas en `es` o `en`
   - **Entonces** la API retorna el listado paginado con enums en inglés y la interfaz muestra etiquetas traducidas (ej. `Perro`/`Dog`, `Activo`/`Active`) y pesos formateados con `Intl.NumberFormat`.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/pets`, `GET /api/v1/pets`, `GET /api/v1/pets/{petId}`
- **Roles RBAC**: `ADMIN`, `RECEPTIONIST`, `VET`
- **Namespaces i18n**: `pets`, `owners`, `common`
- **Validaciones adicionales**: `estimatedBirthDate <= today (UTC)`, `weightKg > 0`, `microchipNumber` normalizado con `trim()` y único por `tenantId` entre mascotas no eliminadas (`WHERE deleted_at IS NULL`).
- **Decisiones confirmadas**: `OPEN_QUESTION-04` (índice único parcial de microchip) y `OPEN_QUESTION-06` (relación `1:N` `Pet.ownerId` y catálogo `PetSpecies`).
