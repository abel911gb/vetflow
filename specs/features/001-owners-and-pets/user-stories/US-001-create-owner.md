---
id: US-001
prd_ref: 001-owners-and-pets
fr_refs: [FR-01.1, BR-01, BR-03, BR-04]
depends_on: none
priority: high
---

# US-001: Alta de propietario de mascota

## Narrativa
- **Como** miembro del equipo de la clínica (`ADMIN`, `VET` o `RECEPTIONIST`)
- **Quiero** registrar un nuevo propietario de mascota con sus datos de contacto e idioma preferido (`es` | `en`)
- **Para** disponer de su ficha dentro de la clínica y poder asociarle mascotas y futuras citas.

## Criterios de Aceptación

1. **Camino feliz — Creación de propietario y auditoría multi-tenant**
   - **Dado** un usuario autenticado con rol autorizado en el tenant `T1`
   - **Cuando** envía una petición `POST /api/v1/owners` con `firstName`, `lastName`, `phone` y `preferredLocale` (`"es"` o `"en"`), o completa el formulario equivalente en la interfaz
   - **Entonces** el sistema crea el registro `Owner` asignando `tenantId = T1`, `createdBy` y `updatedBy` desde la sesión JWT (ignorando cualquier `tenantId` externo), retorna HTTP `201 Created` con el propietario creado y muestra la confirmación traducida en el idioma activo de la UI.

2. **Validación de campos obligatorios y formato de datos localizado (`Accept-Language`)**
   - **Dado** un usuario que envía `POST /api/v1/owners` con `firstName` vacío, `email` con formato inválido o `preferredLocale` distinto de `"es"`/`"en"` y cabecera `Accept-Language: en` (o `es`)
   - **Cuando** el backend valida el payload contra el esquema Zod compartido
   - **Entonces** responde HTTP `400 Bad Request` con el sobre `{ error: { code: "VALIDATION_ERROR", message, details } }` con mensajes localizados al idioma resuelto, y el formulario del frontend muestra los errores de campo traducidos sin recargar la página.

3. **Aislamiento multi-tenant y control de acceso sin sesión**
   - **Dado** un cliente sin token JWT válido
   - **Cuando** intenta ejecutar `POST /api/v1/owners`
   - **Entonces** la API rechaza la operación con HTTP `401 Unauthorized` y el sobre de error estándar localizado según `Accept-Language`.

4. **Cambio de idioma en tiempo real en el formulario de alta (`BR-04`)**
   - **Dado** un usuario en el formulario de creación de propietario con la UI en español
   - **Cuando** cambia el selector `LanguageSwitcher` a inglés
   - **Entonces** todas las etiquetas del formulario, opciones de idioma preferido (`Spanish` / `English`) y botones se actualizan inmediatamente a inglés conservando los valores introducidos.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/owners`
- **Roles RBAC**: `ADMIN`, `RECEPTIONIST`, `VET` (confirmado en `OPEN_QUESTION-02`).
- **Namespaces i18n**: `owners`, `common`.
- **Contratos compartidos**: Reutilizar `SupportedLocaleSchema` y `NormalizedEmailSchema` de `000`, y definir `CreateOwnerRequestSchema`, `OwnerSchema` y `PHONE_REGEX` en `@vetflow/shared`.
