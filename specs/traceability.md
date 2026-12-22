# Traceability Matrix — VetFlow

> Maps each User Story (`US-*`) to its parent `PRD`, Functional Requirement (`FR-*`), API endpoints, implementation status, i18n coverage, tests, and blockers (`OPEN_QUESTION`, `CONTRACT_ISSUE`, `CONTRACT_CHANGE`, `BLOCKED`).

| US ID | PRD ID | Source FR | Contract Endpoints | Backend | Frontend | i18n (`en`/`es`) | Tests (Unit/Int/E2E) | Issues / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| [`US-001`](./features/001-owners-and-pets/user-stories/US-001-create-owner.md) | `001-owners-and-pets` | `FR-01.1`, `BR-01`, `BR-03`, `BR-04` | `POST /api/v1/owners` | ❌ | ❌ | ❌ | ❌ | `OPEN_QUESTION-01`, `OPEN_QUESTION-02`, `OPEN_QUESTION-05` |
| [`US-002`](./features/001-owners-and-pets/user-stories/US-002-list-and-view-owner.md) | `001-owners-and-pets` | `FR-01.1`, `BR-01`, `BR-02`, `BR-04` | `GET /api/v1/owners`, `GET /api/v1/owners/{ownerId}` | ❌ | ❌ | ❌ | ❌ | `OPEN_QUESTION-01`, `OPEN_QUESTION-02` |
| [`US-003`](./features/001-owners-and-pets/user-stories/US-003-update-and-soft-delete-owner.md) | `001-owners-and-pets` | `FR-01.1`, `FR-01.3`, `BR-01`, `BR-02`, `BR-03`, `BR-04` | `PATCH /api/v1/owners/{ownerId}`, `DELETE /api/v1/owners/{ownerId}` | ❌ | ❌ | ❌ | ❌ | `OPEN_QUESTION-01`, `OPEN_QUESTION-02`, `OPEN_QUESTION-03`, `OPEN_QUESTION-05` |
| [`US-004`](./features/001-owners-and-pets/user-stories/US-004-register-and-list-pets.md) | `001-owners-and-pets` | `FR-01.2`, `FR-01.3`, `BR-01`, `BR-03`, `BR-04` | `POST /api/v1/pets`, `GET /api/v1/pets`, `GET /api/v1/pets/{petId}` | ❌ | ❌ | ❌ | ❌ | `OPEN_QUESTION-01`, `OPEN_QUESTION-02`, `OPEN_QUESTION-04`, `OPEN_QUESTION-06` |
| [`US-005`](./features/001-owners-and-pets/user-stories/US-005-update-and-soft-delete-pet.md) | `001-owners-and-pets` | `FR-01.2`, `FR-01.3`, `BR-01`, `BR-02`, `BR-03`, `BR-04` | `PATCH /api/v1/pets/{petId}`, `DELETE /api/v1/pets/{petId}` | ❌ | ❌ | ❌ | ❌ | `OPEN_QUESTION-01`, `OPEN_QUESTION-02`, `OPEN_QUESTION-04`, `OPEN_QUESTION-06` |
| [`US-006`](./features/001-owners-and-pets/user-stories/US-006-unified-owners-pets-search.md) | `001-owners-and-pets` | `FR-01.4`, `BR-01`, `BR-02`, `BR-04` | `GET /api/v1/search` | ❌ | ❌ | ❌ | ❌ | `OPEN_QUESTION-01`, `OPEN_QUESTION-02` |
