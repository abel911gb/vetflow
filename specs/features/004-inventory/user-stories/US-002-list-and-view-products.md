---
id: US-002
prd_ref: 004-inventory
fr_refs: [FR-04.1, BR-01, BR-02, BR-04]
depends_on: [US-001]
priority: high
---

# US-002: Listado paginado, filtros y detalle de producto

## Narrativa
- **Como** administrador (y personal autorizado según política RBAC en `OPEN_QUESTION-01`)
- **Quiero** consultar el catálogo paginado de productos filtrable por categoría, estado o texto de búsqueda, y abrir el detalle de un producto
- **Para** verificar precios, unidades, existencias actuales y umbrales mínimos de reposición.

## Criterios de Aceptación

1. **Camino feliz — Listado paginado con filtros y aislamiento multi-tenant**
   - **Dado** productos no archivados en el tenant `T1` (más productos archivados `deletedAt != null` en `T1` y productos de `T2`)
   - **Cuando** se solicita `GET /api/v1/products?category=VACCINE&status=ACTIVE&q=rabia&page=1&limit=20`
   - **Entonces** la API retorna HTTP `200 OK` con `{ data: [...productos coincidentes de T1...], meta: { page: 1, limit: 20, total, totalPages } }`, excluyendo productos archivados y cualquier registro de `T2`.

2. **Consulta de detalle y recurso inexistente o de otro tenant**
   - **Dado** un `productId` existente en `T1` y otro `P2` perteneciente a `T2` (o archivado/inexistente)
   - **Cuando** un usuario de `T1` solicita `GET /api/v1/products/{productId}`
   - **Entonces** retorna HTTP `200 OK` para el producto de `T1` y HTTP `404 Not Found` (`PRODUCT_NOT_FOUND`) para `P2` o IDs inexistentes con mensaje localizado según `Accept-Language`.

3. **Estados explícitos de UI (`loading`, `empty`, `error`) y formato `Intl` (`BR-04`)**
   - **Dado** un usuario navegando en el catálogo o detalle de producto en español o inglés
   - **Cuando** la lista está cargando, no hay coincidencias o falla la petición, o cuando alterna `LanguageSwitcher`
   - **Entonces** la interfaz renderiza estados internacionalizados (`loading`, `empty`, `error`), traduce categorías (`Medicamento`/`Medication`, `Vacuna`/`Vaccine`, `Alimento`/`Food`, `Consumible`/`Consumable`) y formatea precios y stock con `Intl.NumberFormat` acorde al locale activo.

## Notas Técnicas
- **Endpoints**: `GET /api/v1/products`, `GET /api/v1/products/{productId}`
- **Roles RBAC**: `ADMIN` (lectura de `VET`/`RECEPTIONIST` sujeta a `OPEN_QUESTION-01`).
- **Namespaces i18n**: `inventory`, `common`
- **Paginación**: Reutilizar `PaginationQuerySchema` y `createPaginatedResponseSchema` de `@vetflow/shared`.
