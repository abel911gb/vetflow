---
id: US-003
prd_ref: 001-owners-and-pets
fr_refs: [FR-01.1, FR-01.3, BR-01, BR-02, BR-03, BR-04]
depends_on: [US-002]
priority: medium
---

# US-003: Actualización y borrado lógico de propietario

## Narrativa
- **Como** miembro del equipo de la clínica (`ADMIN`, `VET` o `RECEPTIONIST`)
- **Quiero** editar los datos de un propietario existente y poder archivarlo mediante borrado lógico cuando sea necesario
- **Para** mantener actualizada su información de contacto e idioma preferido sin perder la trazabilidad histórica.

## Criterios de Aceptación

1. **Camino feliz — Actualización parcial y trazabilidad de auditoría**
   - **Dado** un propietario activo `O1` en el tenant `T1`
   - **Cuando** un usuario autorizado envía `PATCH /api/v1/owners/{ownerId}` actualizando `phone`, `address` y `preferredLocale` a `"en"`
   - **Entonces** el sistema actualiza únicamente los campos enviados, registra `updatedBy` y `updatedAt`, responde HTTP `200 OK` con el propietario actualizado y refleja los cambios en la vista de detalle.

2. **Borrado lógico (`Soft Delete`) y confirmación en interfaz**
   - **Dado** un propietario activo `O1` elegible para archivado en el tenant `T1`
   - **Cuando** el usuario confirma la acción de archivado en el diálogo modal de confirmación (o invoca `DELETE /api/v1/owners/{ownerId}`)
   - **Entonces** el sistema establece `deletedAt` y `updatedBy` sin eliminar físicamente la fila en PostgreSQL, responde HTTP `204 No Content` y el propietario deja de aparecer en los listados estándar.

3. **Conflicto de negocio al intentar archivar propietario con mascotas activas (pendiente de `OPEN_QUESTION-03`)**
   - **Dado** un propietario `O1` con al menos una mascota en estado `ACTIVE` (en caso de confirmarse bloqueo en `OPEN_QUESTION-03`)
   - **Cuando** se invoca `DELETE /api/v1/owners/{ownerId}` con `Accept-Language: es` o `en`
   - **Entonces** el sistema protege la regla `FR-01.3`, responde HTTP `409 Conflict` con `{ error: { code: "OWNER_HAS_ACTIVE_PETS", message, details: [] } }` localizado y la UI muestra una alerta traducida explicando el motivo.

4. **Rechazo de actualización sobre propietario inexistente, archivado o de otro tenant**
   - **Dado** un `ownerId` ya eliminado lógicamente o perteneciente al tenant `T2`
   - **Cuando** un usuario de `T1` envía `PATCH /api/v1/owners/{ownerId}` o `DELETE /api/v1/owners/{ownerId}`
   - **Entonces** el sistema responde HTTP `404 Not Found` (`OWNER_NOT_FOUND`) con mensaje localizado.

## Notas Técnicas
- **Endpoints**: `PATCH /api/v1/owners/{ownerId}`, `DELETE /api/v1/owners/{ownerId}`
- **Roles RBAC**: `ADMIN`, `RECEPTIONIST`, `VET` (ver `OPEN_QUESTION-02` en `prd.md`).
- **Namespaces i18n**: `owners`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-03` antes de implementar la regla de borrado con mascotas activas.
