---
id: US-002
prd_ref: 000-auth-and-tenants
fr_refs: [FR-00.2, BR-01, BR-03, BR-04]
depends_on: [US-001]
priority: high
---

# US-002: Inicio de sesión JWT, refresco de token y cierre de sesión

## Narrativa
- **Como** miembro del equipo de la clínica (`ADMIN`, `VET` o `RECEPTIONIST`)
- **Quiero** iniciar sesión con mis credenciales para obtener tokens JWT (`Access Token` y `Refresh Token`), renovar mi sesión sin volver a autenticarme y cerrar sesión revocando el token
- **Para** acceder de forma segura a VetFlow manteniendo claims verificables (`userId`, `tenantId`, `role`, `locale`).

## Criterios de Aceptación

1. **Camino feliz — Login exitoso con claims JWT y desambiguación multi-clínica**
   - **Dado** un usuario `ACTIVE` registrado en el tenant `T1` con contraseña hasheada válida (`argon2id`)
   - **Cuando** envía `POST /api/v1/auth/login` con `{ email, password }` (o `{ email, password, tenantId: T1 }`) desde `/login`
   - **Entonces** si existe una única coincidencia `ACTIVE` (o coincide el `tenantId` indicado), el sistema persiste un `RefreshToken` (hash SHA-256, TTL `7 días`), emite un JWT `Access Token` (`15 min`, `expiresInSeconds: 900`) con claims `{ userId, tenantId: T1, role, locale }` y un `Refresh Token`, retorna HTTP `200 OK` sin exponer `passwordHash`; y si el mismo `email` + `password` coincide en 2 o más clínicas sin `tenantId`, retorna HTTP `409 Conflict` (`TENANT_SELECTION_REQUIRED`) con `tenants: [{ tenantId, name }]` para que el usuario elija clínica y reenvíe el login.

2. **Rechazo de credenciales inválidas o cuenta desactivada (`401 Unauthorized`)**
   - **Dado** una contraseña incorrecta, un email inexistente o un usuario en estado `INACTIVE` (`deletedAt != null`)
   - **Cuando** se envía `POST /api/v1/auth/login` con `Accept-Language: es` o `en`
   - **Entonces** la API responde HTTP `401 Unauthorized` con `{ error: { code: "INVALID_CREDENTIALS" | "ACCOUNT_INACTIVE", message, details: [] } }` localizado, y la pantalla `/login` muestra la alerta traducida sin revelar qué campo específico falló en caso de credenciales incorrectas.

3. **Rotación en `/refresh` y revocación en `/logout`**
   - **Dado** un `Refresh Token` válido y vigente en el tenant `T1`
   - **Cuando** se invoca `POST /api/v1/auth/refresh` para renovar sesión y posteriormente `POST /api/v1/auth/logout`
   - **Entonces** `/refresh` revoca el token previo, emite un nuevo par `{ accessToken, refreshToken, expiresInSeconds }` (`200 OK`) rechazando con `401` (`INVALID_REFRESH_TOKEN`) cualquier reutilización del token anterior; y `/logout` revoca el `refreshToken` enviado (o todas las sesiones activas del usuario si se omite el cuerpo) retornando `204 No Content`.

4. **Pantalla `/login` bilingüe y conmutación de idioma (`BR-04`)**
   - **Dado** un usuario en `/login` con idioma español activo
   - **Cuando** cambia `LanguageSwitcher` a inglés
   - **Entonces** título, etiquetas de email/contraseña, botones y validaciones del formulario se actualizan inmediatamente a inglés.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`
- **Roles RBAC**: `/login` y `/refresh`: públicos; `/logout`: autenticado (`BearerAuth`).
- **Namespaces i18n**: `auth`, `common`
- **Decisiones confirmadas**: `OPEN_QUESTION-02` (unicidad de email por tenant + desambiguación `409 TENANT_SELECTION_REQUIRED`) y `OPEN_QUESTION-03` (`BearerAuth` en API, BFF con cookies `HttpOnly` en Next.js, Access TTL `900s`, Refresh TTL `7 días`, `argon2id` + `SHA-256`).
