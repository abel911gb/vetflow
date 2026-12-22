---
id: US-001
prd_ref: 000-auth-and-tenants
fr_refs: [FR-00.1, BR-01, BR-03, BR-04]
depends_on: none
priority: high
---

# US-001: Alta inicial de clínica (`Tenant`) y configuración operativa

## Narrativa
- **Como** propietario de clínica veterinaria (`ADMIN`)
- **Quiero** registrar mi clínica junto con la cuenta administrativa inicial y consultar o actualizar su configuración operativa (`name`, `defaultLocale`, `currency`, `timezone`, `defaultTaxRatePct`)
- **Para** inicializar mi espacio multi-tenant aislado y disponer de los parámetros fiscales, horarios y de idioma que consumen los demás módulos.

## Criterios de Aceptación

1. **Camino feliz — Registro de clínica con `ADMIN` inicial y emisión de sesión**
   - **Dado** datos válidos de una nueva clínica (`clinicName`, `defaultLocale`, `currency`, `timezone`, `defaultTaxRatePct`) y del usuario `ADMIN` inicial (`email`, `password`, `firstName`, `lastName`)
   - **Cuando** se envía `POST /api/v1/tenants/register` (o se completa el formulario de onboarding)
   - **Entonces** el sistema crea atómicamente el `Tenant` y el primer `User` con `role = "ADMIN"` y contraseña hasheada (`argon2id`), retorna HTTP `201 Created` con `{ data: { tenant, user, accessToken, refreshToken, expiresInSeconds } }` sin exponer `passwordHash` y sin aceptar un `tenantId` arbitrario del cliente (permitiendo incluso un `email` ya usado en otra clínica).

2. **Lectura y actualización de configuración de clínica con RBAC y `BR-01`**
   - **Dado** un usuario autenticado del tenant `T1` con rol `ADMIN`, y otro usuario de `T1` con rol `VET` o `RECEPTIONIST`
   - **Cuando** ambos consultan `GET /api/v1/tenant`, y luego intentan modificar `currency`, `timezone` o `defaultTaxRatePct` vía `PATCH /api/v1/tenant`
   - **Entonces** `GET /api/v1/tenant` retorna HTTP `200 OK` con la configuración de `T1` (derivado estrictamente del JWT), `ADMIN` actualiza los campos recibiendo HTTP `200 OK`, y `VET`/`RECEPTIONIST` reciben HTTP `403 Forbidden` (`FORBIDDEN`) al intentar `PATCH /api/v1/tenant`.

3. **Validación de formato, registro deshabilitado y UI bilingüe (`BR-04`)**
   - **Dado** un payload con `currency` distinta de ISO-4217, `timezone` IANA inválida (verificada vía `Intl.DateTimeFormat`), `defaultTaxRatePct` fuera de `0..100` o contraseña que no cumpla la política mínima (`8..128`, letra + dígito), con cabecera `Accept-Language: en` (o `es`), o un entorno con `PUBLIC_REGISTRATION_ENABLED=false`
   - **Cuando** se envía `POST /api/v1/tenants/register` o `PATCH /api/v1/tenant`, o se cambia el `LanguageSwitcher` en la página de configuración de clínica
   - **Entonces** devuelve HTTP `400 Bad Request` (`VALIDATION_ERROR`) o `403 Forbidden` (`REGISTRATION_DISABLED`) con mensaje localizado, y la interfaz actualiza todas sus etiquetas, selectores de moneda/zona horaria/idioma y mensajes sin textos codificados.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/tenants/register`, `GET /api/v1/tenant`, `PATCH /api/v1/tenant`
- **Roles RBAC**: `/register`: público self-service (controlado por `PUBLIC_REGISTRATION_ENABLED=true`); `GET /tenant`: `ADMIN`, `VET`, `RECEPTIONIST`; `PATCH /tenant`: `ADMIN`.
- **Namespaces i18n**: `tenant`, `auth`, `common`
- **Decisiones confirmadas**: `OPEN_QUESTION-01` (registro público self-service) y `OPEN_QUESTION-02` (unicidad de `email` por tenant, permitiendo registrar nueva clínica con un email existente en otra clínica).
