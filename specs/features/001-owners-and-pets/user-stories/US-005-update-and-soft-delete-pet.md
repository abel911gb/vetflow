---
id: US-005
prd_ref: 001-owners-and-pets
fr_refs: [FR-01.2, FR-01.3, BR-01, BR-02, BR-03, BR-04]
depends_on: [US-004]
priority: medium
---

# US-005: Actualización y borrado lógico de mascota

## Narrativa
- **Como** miembro del equipo de la clínica (`ADMIN`, `VET` o `RECEPTIONIST`)
- **Quiero** actualizar los datos, estado (`ACTIVE`, `DECEASED`, `INACTIVE`) o propietario de una mascota y poder archivarla lógicamente
- **Para** reflejar cambios clínicos o de tutela manteniendo la integridad de datos e historial.

## Criterios de Aceptación

1. **Camino feliz — Actualización de peso, estado y datos de mascota**
   - **Dado** una mascota activa `P1` en el tenant `T1`
   - **Cuando** un usuario autorizado envía `PATCH /api/v1/pets/{petId}` cambiando `weightKg` y `status` a `DECEASED` o `INACTIVE`
   - **Entonces** el sistema valida los valores, actualiza `updatedBy` y `updatedAt`, responde HTTP `200 OK` con la mascota actualizada y la UI refleja el nuevo estado con su insignia traducida al idioma activo.

2. **Reasignación de propietario y unicidad de microchip al editar**
   - **Dado** una mascota `P1` en el tenant `T1`
   - **Cuando** se intenta actualizar su `ownerId` a un propietario inexistente/inactivo o asignar un `microchipNumber` ya usado por otra mascota `P2` del mismo tenant `T1`
   - **Entonces** el sistema responde `404 Not Found` (`OWNER_NOT_FOUND`) o `409 Conflict` (`MICROCHIP_ALREADY_EXISTS`) respectivamente, con mensaje localizado según `Accept-Language`.

3. **Borrado lógico (`Soft Delete`) de mascota y restricción RBAC**
   - **Dado** una mascota `P1` existente en el tenant `T1`
   - **Cuando** un usuario `ADMIN` o `RECEPTIONIST` confirma su archivado en la UI o llama a `DELETE /api/v1/pets/{petId}` (o un `VET` intenta ejecutar `DELETE`)
   - **Entonces** para `ADMIN`/`RECEPTIONIST` el sistema marca `deletedAt` y `updatedBy`, responde HTTP `204 No Content`, excluye a `P1` de `GET /api/v1/pets` y de la búsqueda unificada, libera su `microchipNumber` para nuevas altas válidas en `T1` y devuelve `404 Not Found` (`PET_NOT_FOUND`) ante consultas posteriores sobre ese `petId`; para `VET` responde `403 Forbidden` (`FORBIDDEN`).

## Notas Técnicas
- **Endpoints**: `PATCH /api/v1/pets/{petId}`, `DELETE /api/v1/pets/{petId}`
- **Roles RBAC**: `PATCH`: `ADMIN`, `RECEPTIONIST`, `VET`; `DELETE`: únicamente `ADMIN` y `RECEPTIONIST` (`403 FORBIDDEN` para `VET`).
- **Namespaces i18n**: `pets`, `common`
- **Decisiones confirmadas**: `OPEN_QUESTION-02` (RBAC de `DELETE`) y `OPEN_QUESTION-04` (unicidad parcial de `microchipNumber` sobre `deletedAt IS NULL`).
