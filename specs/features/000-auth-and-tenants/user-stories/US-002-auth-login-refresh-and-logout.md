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

1. **Camino feliz — Login exitoso con claims JWT y verificación de hash**
   - **Dado** un usuario `ACTIVE` registrado en el tenant `T1` con contraseña hasheada válida
   - **Cuando** envía `POST /api/v1/auth/login` con `{ email, password }` (o envía el formulario de `/login`)
   - **Entonces** el sistema verifica el hash de contraseña, persiste un `RefreshToken` hasheado en base de datos, emite un JWT `Access Token` de corta duración con claims `{ userId, tenantId: T1, role, locale }` y un `Refresh Token`, retorna HTTP `200 OK` y jamás expone `passwordHash`.

2. **Rechazo de credenciales inválidas o cuenta desactivada (`401 Unauthorized`)**
   - **Dado** una contraseña incorrecta, un email inexistente o un usuario en estado `INACTIVE` (`deletedAt != null`)
   - **Cuando** se envía `POST /api/v1/auth/login` con `Accept-Language: es` o `en`
   - **Entonces** la API responde HTTP `401 Unauthorized` con `{ error: { code: "INVALID_CREDENTIALS" | "ACCOUNT_INACTIVE", message, details: [] } }` localizado, y la pantalla `/login` muestra la alerta traducida sin revelar qué campo específico falló en caso de credenciales incorrectas.

3. **Rotación en `/refresh` y revocación en `/logout`**
   - **Dado** un `Refresh Token` válido y vigente en el tenant `T1`
   - **Cuando** se invoca `POST /api/v1/auth/refresh` para renovar sesión y posteriormente `POST /api/v1/auth/logout`
   - **Entonces** `/refresh` revoca el token previo, emite un nuevo par `{ accessToken, refreshToken }` (`200 OK`) rechazando con `401` (`INVALID_REFRESH_TOKEN`) cualquier reutilización del token anterior; y `/logout` revoca el token activo (`204 No Content`) impidiendo futuros refrescos con él.

4. **Pantalla `/login` bilingüe y conmutación de idioma (`BR-04`)**
   - **Dado** un usuario en `/login` con idioma español activo
   - **Cuando** cambia `LanguageSwitcher` a inglés
   - **Entonces** título, etiquetas de email/contraseña, botones y validaciones del formulario se actualizan inmediatamente a inglés.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`
- **Roles RBAC**: `/login` y `/refresh`: públicos; `/logout`: autenticado (`BearerAuth`).
- **Namespaces i18n**: `auth`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-03` (cookies `HttpOnly` vs. header `Bearer` y TTLs).
