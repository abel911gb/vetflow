---
id: US-004
prd_ref: 000-auth-and-tenants
fr_refs: [FR-00.3, BR-01, BR-02, BR-03, BR-04]
depends_on: [US-002]
priority: high
---

# US-004: Gestión de personal, roles RBAC y protección del último administrador

## Narrativa
- **Como** administrador de la clínica (`ADMIN`) (y miembro del personal en consulta de activos)
- **Quiero** crear, listar (paginado y filtrable por `role` y `status`), consultar, actualizar y desactivar/reactivar cuentas de personal dentro de mi clínica
- **Para** gestionar el equipo con roles RBAC seguros, proteger siempre al menos un `ADMIN` activo y alimentar los selectores de veterinarios en módulos clínicos.

## Criterios de Aceptación

1. **Camino feliz — Alta de personal y listado paginado filtrable por rol y estado**
   - **Dado** un `ADMIN` autenticado en `T1`
   - **Cuando** envía `POST /api/v1/users` con `{ email, password, firstName, lastName, role: "VET", locale: "es" }` y luego personal autorizado consulta `GET /api/v1/users?role=VET&status=ACTIVE&page=1&limit=20`
   - **Entonces** `POST /users` crea el usuario en `T1` con contraseña hasheada, `createdBy`/`updatedBy` y retorna HTTP `201 Created`; y `GET /users` retorna el listado paginado filtrado exclusivamente en `T1` (excluyendo `passwordHash` y usuarios de `T2`).

2. **Protección del último `ADMIN` activo (`409 Conflict`, `LAST_ADMIN_CANNOT_BE_DISABLED`)**
   - **Dado** que `U1` es el único usuario con `role = "ADMIN"` y `status = "ACTIVE"` en el tenant `T1`
   - **Cuando** se intenta desactivar `U1` mediante `DELETE /api/v1/users/{userId}` o `PATCH /api/v1/users/{userId}` (`status: "INACTIVE"` o `role: "VET"`)
   - **Entonces** el sistema rechaza la operación con HTTP `409 Conflict` y `{ error: { code: "LAST_ADMIN_CANNOT_BE_DISABLED", message, details } }` localizado según `Accept-Language`.

3. **Unicidad de email, aislamiento multi-tenant y control RBAC**
   - **Dado** un usuario `VET`/`RECEPTIONIST` intentando crear/editar/desactivar usuarios, o un `ADMIN` intentando usar un `email` duplicado o acceder a un `userId` de `T2`
   - **Cuando** ejecuta `POST`, `PATCH` o `DELETE` sobre `/api/v1/users`
   - **Entonces** `VET`/`RECEPTIONIST` reciben `403 Forbidden`, un email duplicado dentro de `T1` responde `409 Conflict` (`EMAIL_ALREADY_EXISTS`, mientras que el mismo email sí está permitido en otro tenant `T2`) y un `userId` de `T2` responde `404 Not Found` (`USER_NOT_FOUND`).

4. **Desactivación lógica, reactivación y UI bilingüe de personal (`BR-02`, `BR-04`)**
   - **Dado** un usuario de personal `U2` (no único `ADMIN`) desactivado mediante `DELETE /api/v1/users/{userId}` (`204 No Content`, `status = "INACTIVE"`, `deletedAt != null`, tokens revocados)
   - **Cuando** el `ADMIN` lo reactiva vía `PATCH /api/v1/users/{userId}` (`status: "ACTIVE"`) o navega en la vista de gestión de personal en español o inglés
   - **Entonces** `U2` vuelve a estado `ACTIVE`, y la interfaz muestra estados `loading`/`empty`/`error` y traduce roles (`Administrador`/`Admin`, `Veterinario`/`Veterinarian`, `Recepcionista`/`Receptionist`) y acciones con `LanguageSwitcher`.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/users`, `GET /api/v1/users`, `GET /api/v1/users/{userId}`, `PATCH /api/v1/users/{userId}`, `DELETE /api/v1/users/{userId}`
- **Roles RBAC**: Escritura/desactivación: `ADMIN`. Lectura (`GET /users`, `GET /users/{userId}`): `ADMIN`, `VET`, `RECEPTIONIST`.
- **Namespaces i18n**: `staff`, `common`
- **Decisiones confirmadas**: `OPEN_QUESTION-02` (email único por `tenantId`), `OPEN_QUESTION-04` (lectura de `/users` para los 3 roles), `OPEN_QUESTION-05` (política de contraseñas `8..128` con letra y dígito) y `OPEN_QUESTION-06` (desactivación lógica + reactivación).
