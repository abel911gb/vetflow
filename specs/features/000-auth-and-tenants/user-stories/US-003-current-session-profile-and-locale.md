---
id: US-003
prd_ref: 000-auth-and-tenants
fr_refs: [FR-00.2, BR-01, BR-03, BR-04]
depends_on: [US-002]
priority: high
---

# US-003: Consulta de sesión actual (`/me`) y preferencia de idioma

## Narrativa
- **Como** usuario autenticado (`ADMIN`, `VET` o `RECEPTIONIST`)
- **Quiero** consultar mi perfil de sesión y configuración de clínica en `/api/v1/auth/me`, actualizar mi nombre o idioma preferido (`es` | `en`) y cambiar mi propia contraseña en `/api/v1/auth/me/password`
- **Para** mantener sincronizada mi identidad, mi rol y mi idioma preferido entre sesiones y dispositivos.

## Criterios de Aceptación

1. **Camino feliz — Consulta y actualización de perfil propio y `locale`**
   - **Dado** un usuario autenticado con JWT válido en el tenant `T1`
   - **Cuando** solicita `GET /api/v1/auth/me` y posteriormente envía `PATCH /api/v1/auth/me` con `{ firstName, lastName, locale: "en" }`
   - **Entonces** `GET /me` responde HTTP `200 OK` con `{ user, tenant }` (excluyendo `passwordHash`), `PATCH /me` actualiza el perfil y `updatedBy`/`updatedAt` retornando HTTP `200 OK`, y la UI sincroniza el locale activo.

2. **Prevención de escalación de privilegios o cambio de tenant**
   - **Dado** un usuario autenticado con rol `VET` o `RECEPTIONIST` en `T1`
   - **Cuando** intenta incluir `role: "ADMIN"`, `status: "ACTIVE"` o `tenantId: "T2"` en `PATCH /api/v1/auth/me`
   - **Entonces** el esquema estricto (`additionalProperties: false`) rechaza la petición con HTTP `400 Bad Request` (`VALIDATION_ERROR`) localizado según `Accept-Language`, sin modificar el rol ni el tenant del usuario.

3. **Sesión ausente o expirada (`401`) y preferencia de idioma en UI (`BR-04`)**
   - **Dado** una petición sin token válido a `GET/PATCH /api/v1/auth/me`, o un usuario autenticado alternando `LanguageSwitcher`
   - **Cuando** el backend valida el JWT o el usuario cambia de idioma en la cabecera de la aplicación
   - **Entonces** sin token válido responde HTTP `401 Unauthorized` (`UNAUTHORIZED`) localizado, y al cambiar el idioma en UI se actualiza la cookie `vetflow_locale` y se persiste `locale` vía `PATCH /api/v1/auth/me`.

4. **Cambio de contraseña propia (`PATCH /api/v1/auth/me/password`)**
   - **Dado** un usuario autenticado con contraseña actual válida
   - **Cuando** envía `PATCH /api/v1/auth/me/password` con `{ currentPassword, newPassword }` cumpliendo la política (`8..128` caracteres, al menos 1 letra y 1 dígito)
   - **Entonces** el sistema verifica `currentPassword` (respondiendo `401 INVALID_CREDENTIALS` si es incorrecta o `400 VALIDATION_ERROR` si `newPassword` coincide con la actual o es inválida), actualiza el hash `argon2id`, revoca los `RefreshToken` activos del usuario y retorna HTTP `204 No Content`.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/auth/me`, `PATCH /api/v1/auth/me`, `PATCH /api/v1/auth/me/password`
- **Roles RBAC**: Cualquier usuario autenticado (`ADMIN`, `VET`, `RECEPTIONIST`).
- **Namespaces i18n**: `auth`, `common`
