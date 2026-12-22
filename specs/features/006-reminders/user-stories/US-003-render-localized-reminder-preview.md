---
id: US-003
prd_ref: 006-reminders
fr_refs: [FR-06.2, BR-01, BR-04]
depends_on: [US-001]
priority: medium
---

# US-003: Previsualización de mensaje renderizado según idioma del propietario

## Narrativa
- **Como** miembro del equipo de la clínica (`RECEPTIONIST`, `VET`, `ADMIN`)
- **Quiero** previsualizar antes de programar el texto exacto del recordatorio renderizado en el idioma preferido del propietario (`Owner.preferredLocale`: `es` | `en`)
- **Para** verificar que el destinatario recibirá un aviso comprensible y correcto aunque mi sesión de trabajo esté en otro idioma.

## Criterios de Aceptación

1. **Camino feliz — Renderizado en `Owner.preferredLocale` independiente del idioma del operador**
   - **Dado** un propietario `O1` en el tenant `T1` con `preferredLocale = "en"` y un operador con sesión/cabecera `Accept-Language: es`
   - **Cuando** envía `POST /api/v1/reminders/preview` con `{ ownerId: O1, petId: P1, type: "DEWORMING", channel: "EMAIL", targetDate, customMessage }`
   - **Entonces** la API retorna HTTP `200 OK` con `targetLocale = "en"`, `renderedSubject` y `renderedMessage` generados en inglés con el nombre de la mascota y la fecha formateada para `"en"` (o respaldo `"es"` si `preferredLocale` no estuviera definido).

2. **Validación de referencias cruzadas y aislamiento multi-tenant**
   - **Dado** un `ownerId` o `petId` inexistente o perteneciente a otro tenant `T2`, o una mascota que no pertenece a `ownerId`
   - **Cuando** se invoca `POST /api/v1/reminders/preview` con `Accept-Language: es` o `en`
   - **Entonces** la API responde `404 Not Found` (`OWNER_NOT_FOUND` / `PET_NOT_FOUND`) o `409 Conflict` (`PET_OWNER_MISMATCH`) con el mensaje de error localizado en el idioma de `Accept-Language`.

3. **Separación visual en interfaz entre idioma de UI e idioma del mensaje (`BR-04`)**
   - **Dado** el componente de vista previa de mensaje en la interfaz
   - **Cuando** el operador cambia su idioma de interfaz con `LanguageSwitcher` de español a inglés mientras previsualiza un recordatorio para un propietario con `preferredLocale = "es"`
   - **Entonces** los títulos e indicadores de la UI cambian a inglés (`Recipient language: Spanish`), mientras el contenido previsualizado del mensaje permanece fielmente en español (`Owner.preferredLocale`).

## Notas Técnicas
- **Endpoints**: `POST /api/v1/reminders/preview`
- **Roles RBAC**: `ADMIN`, `VET`, `RECEPTIONIST`
- **Namespaces i18n**: `reminders`, `common`
- **Dependencia de decisión**: Confirmar `OPEN_QUESTION-05` sobre plantillas fijas vs. configurables por clínica.
