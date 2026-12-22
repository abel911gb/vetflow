---
id: US-005
prd_ref: 000-auth-and-tenants
fr_refs: [FR-00.4, BR-01, BR-04]
depends_on: [US-002, US-003]
priority: high
---

# US-005: App Shell autenticado, navegación por rol y protección de rutas

## Narrativa
- **Como** miembro autenticado del equipo de la clínica (`ADMIN`, `VET` o `RECEPTIONIST`)
- **Quiero** contar con un App Shell protegido con navegación lateral y cabecera sensible a mi rol, refresco automático ante expiración del Access Token y redirección a `/login` si no hay sesión
- **Para** navegar de forma segura y consistente entre todos los módulos de VetFlow en español o inglés.

## Criterios de Aceptación

1. **Camino feliz — Renderizado del App Shell protegido y navegación sensible al rol**
   - **Dado** un usuario autenticado cuyo perfil `/api/v1/auth/me` devuelve su `role` (`ADMIN`, `VET` o `RECEPTIONIST`) y configuración de clínica
   - **Cuando** accede a las rutas protegidas de la aplicación en Next.js App Router
   - **Entonces** el layout autenticado muestra nombre de clínica, usuario activo, `LanguageSwitcher`, acción de cierre de sesión y los enlaces de navegación autorizados para su rol (ocultando secciones exclusivas de `ADMIN`, como configuración de clínica y gestión de personal, para `VET` y `RECEPTIONIST`).

2. **Protección de rutas, refresco transparente y redirección ante `401`**
   - **Dado** un visitante sin sesión válida o cuya sesión expira (`401` en Access Token)
   - **Cuando** intenta abrir una ruta protegida o recibe `401` en una petición autenticada
   - **Entonces** el cliente intenta renovar la sesión una vez mediante `POST /api/v1/auth/refresh`; si falla o no existe sesión, redirige limpiamente a `/login` sin mostrar contenido protegido ni estados rotos.

3. **Estados explícitos (`loading`, `error`), bloqueo de rutas `ADMIN` y soporte bilingüe (`BR-04`)**
   - **Dado** la carga inicial de la sesión o un usuario `VET`/`RECEPTIONIST` intentando navegar manualmente por URL a `/settings/clinic` o `/settings/staff`
   - **Cuando** la sesión está cargando, falla el servicio `/me`, el rol no tiene acceso o cambia el `LanguageSwitcher`
   - **Entonces** se muestran estados internacionalizados de `loading` o `error`/acceso denegado, y toda la navegación del App Shell, menús y cabeceras se traducen en tiempo real entre español e inglés sin textos codificados.

## Notas Técnicas
- **Integración API**: Consume `GET /api/v1/auth/me`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` y `PATCH /api/v1/auth/me`.
- **Roles RBAC**: Control visual y guards de ruta para `ADMIN`, `VET`, `RECEPTIONIST`.
- **Namespaces i18n**: `navigation`, `auth`, `common`
- **Decisiones confirmadas**: `OPEN_QUESTION-03` (gestión de sesión en Next.js App Router mediante patrón BFF con cookies `HttpOnly`, `SameSite=Lax` y refresco transparente).
