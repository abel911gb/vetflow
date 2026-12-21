# Skill: Spec Decomposition — VetFlow

## Inputs
- `specs/functional-requirements.md`
- `specs/technical-requirements.md`
- `specs/index.md`
- Intake file in `specs/features/_incoming/<file>.md`

## Outputs
- `specs/features/<prd-id>/prd.md`
- `specs/features/<prd-id>/user-stories/US-XXX-<english-slug>.md`
- `specs/features/<prd-id>/contracts/openapi.yaml`
- New entries in `specs/index.md` and `specs/traceability.md`

## Mandatory Rules
1. **Language Split**:
   - All filenames, folder names, YAML keys, and OpenAPI specs MUST be in **English**.
   - The narrative text inside `prd.md` and every `US-XXX-*.md` (titles, descriptions, business rules, and acceptance criteria) MUST be written in **Spanish**.
2. `prd.md` must include: Objetivo, Alcance (In/Out), Referencias `FR-*`/`BR-*`, Modelo de datos conceptual, Reglas de negocio, Requisitos multilenguaje (`es`/`en`), Lista de Historias de Usuario, and `OPEN_QUESTION` (if any).
3. Each `US-XXX-<english-slug>.md` must include:
   - Metadata header (English keys): `id`, `prd_ref`, `fr_refs`, `depends_on` (or `none`), `priority`.
   - Narrative (Spanish): Como / Quiero / Para.
   - At least **3 verifiable acceptance criteria** in Spanish using Dado / Cuando / Entonces (`Given / When / Then`), including i18n/error cases where relevant.
   - Technical notes (endpoints, RBAC roles, i18n namespaces).
4. `contracts/openapi.yaml` must be valid OpenAPI 3.1, use `/api/v1/`, include pagination on list endpoints, document `Accept-Language` (`es` | `en`), and follow the standard error envelope.
5. Do not include stories blocked by unscheduled modules without marking `blocked_by`.
6. Update `specs/index.md` and `specs/traceability.md` in the same run.
