---
id: US-001
prd_ref: 006-reminders
fr_refs: [FR-06.1, FR-06.2, BR-01, BR-03, BR-04]
depends_on: none
priority: high
---

# US-001: Programación y edición de recordatorio con validación de canal

## Narrativa
- **Como** recepcionista, veterinario o administrador de la clínica (`RECEPTIONIST`, `VET`, `ADMIN`)
- **Quiero** programar un recordatorio (`VACCINATION`, `DEWORMING`, `FOLLOW_UP`, `APPOINTMENT`) con fecha objetivo y canal (`EMAIL`, `WHATSAPP`, `SMS`), y poder editarlo mientras siga `PENDING`
- **Para** asegurar que cada propietario reciba avisos oportunos por un canal de contacto válido en su idioma preferido.

## Criterios de Aceptación

1. **Camino feliz — Creación y actualización de recordatorio `PENDING` con auditoría**
   - **Dado** un propietario activo `O1` con `email`, `phone` y `preferredLocale = "en"` y su mascota `P1` en el tenant `T1`
   - **Cuando** un usuario autorizado envía `POST /api/v1/reminders` con `{ ownerId: O1, petId: P1, type: "VACCINATION", channel: "EMAIL", targetDate, customMessage }` o edita `targetDate`/`channel` mediante `PATCH /api/v1/reminders/{reminderId}` mientras está `PENDING`
   - **Entonces** el sistema deriva `tenantId = T1` y `createdBy`/`updatedBy` del JWT, renderiza `renderedSubject` y `renderedMessage` en `"en"` (`O1.preferredLocale`), guarda el recordatorio en estado `"PENDING"` y retorna HTTP `201 Created` (o `200 OK` en `PATCH`).

2. **Validación de contacto del canal, pertenencia `Owner`/`Pet` y aislamiento multi-tenant**
   - **Dado** un propietario `O1` sin `email` registrado en el tenant `T1`, o una mascota `P2` de otro propietario, o un `ownerId` de otro tenant `T2`
   - **Cuando** se intenta programar un recordatorio con `channel = "EMAIL"` para `O1`, o combinando `O1` con `P2`, o referenciando `T2`
   - **Entonces** responde HTTP `409 Conflict` (`OWNER_CHANNEL_CONTACT_MISSING` o `PET_OWNER_MISMATCH`) o HTTP `404 Not Found` (`OWNER_NOT_FOUND`) con mensaje localizado según `Accept-Language`.

3. **Bloqueo de edición fuera de `PENDING` y formulario bilingüe (`BR-04`)**
   - **Dado** un recordatorio en estado terminal (`SENT` o `CANCELLED`), o un usuario en el formulario de programación en español o inglés
   - **Cuando** intenta ejecutar `PATCH /api/v1/reminders/{reminderId}` o cambia el selector `LanguageSwitcher`
   - **Entonces** la edición de un recordatorio `SENT` o `CANCELLED` responde HTTP `409 Conflict` (`INVALID_REMINDER_TRANSITION`), las validaciones de entrada devuelven `400 Bad Request` (`VALIDATION_ERROR`) en el idioma de `Accept-Language`, y las etiquetas, tipos y canales del formulario se traducen dinámicamente entre español e inglés.

## Notas Técnicas
- **Endpoints**: `POST /api/v1/reminders`, `PATCH /api/v1/reminders/{reminderId}`
- **Roles RBAC**: `ADMIN`, `VET`, `RECEPTIONIST`
- **Dependencias de dominio**: Lectura de `Owner` / `Pet` (`MOD-01`), y enlaces opcionales a `Appointment` (`MOD-02`) / `MedicalRecord` (`MOD-03`).
- **Namespaces i18n**: `reminders`, `owners`, `pets`, `common`
