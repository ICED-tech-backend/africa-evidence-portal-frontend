# Backend integrations required (Django REST)

The front end calls services defined in `src/services/contracts.ts` and mutates state through the actions in `src/app/store.tsx`. For each item below, replace the mock with an API call that returns the shapes in `src/types/index.ts`.

## Identity & access
- **Authentication:** session or JWT, ideally institutional SSO. Replaces the demo role switcher.
- **Users and roles:** `GET/PATCH /api/users`, `/api/users/{id}/roles`, and `/api/roles/permissions` for the matrix.
- **Server-side permission enforcement on every endpoint.** Front-end checks are cosmetic.

## Evidence & ingestion
- **Records:** `GET /api/records` with filters, facets and pagination; `GET /api/records/{id}`.
- **OpenAlex proxy:** `GET /api/openalex/search` and `POST /api/records/import`. Should handle rate limits, deduplication by DOI / OpenAlex ID / fuzzy title, and store provenance.
- **Uploads:** `POST /api/uploads` with object storage (S3 or similar) and virus scanning. Record the size and type limits, the declaration acceptance with its terms version, and the access level.
- **Extraction pipeline:** an async job queue (Celery or similar) that runs text extraction, then AI metadata and classification. Store field values, confidence, model version and taxonomy version. Push status updates over websocket or polling.
- **File processing integrations:** OCR (images, scanned PDFs), spreadsheet/CSV/SPSS readers (agreed scope pending).
- **Duplicate detection service.**

## Validation workflow
- **Assignments:** `POST /api/records/{id}/assignments`, with reviewer suggestions based on domain and workload.
- **Review decisions:**
  - Draft: `PUT /api/assignments/{id}/decision`.
  - Submit: `POST …/submit`.
  - **The server must not return other reviewers' decisions before all required reviews are submitted.**
- **Comparison and state machine** (port of `src/domain/workflow.ts`): evaluate on submit, escalate disagreements, verify or exclude, run QC sampling.
- **Adjudication:** `POST /api/records/{id}/adjudication`, with a conflict-of-interest check.
- **Information requests and SME notes.**
- **Audit log:** append-only `AuditEvent` table, written by the server for every state change; `GET /api/audit` with filters and export.

## Configuration
- **Validation policy:** versioned `ValidationPolicy`. Assignments store the number of reviews required at assignment time.
- **Taxonomy:** categories, terms, hierarchy, status, versions, and the version used per classification. An approval workflow for draft terms, and an export for the AI classifier.
- **Collections:** per-collection taxonomy, gap-map axes and access.
- **Legal:** versioned terms, upload declarations and acceptance records.

## Exploration & outputs
- **Search index** (Postgres full-text or OpenSearch) over verified records only, for evidence users.
- **Gap map aggregation:** `GET /api/gap-map?rows=intervention&cols=outcome&filters…`.
- **Transferability model API:** `POST /api/transferability/assess`, returning `TransferabilityResult`.
- **Evidence assistant:** retrieval over verified records plus an LLM with citation grounding, guardrails and logging.
- **Report generation:** server-side DOCX/PDF rendering, and saved/shared reports.

## Evaluation & research
- **Instrumentation:** time per review, field corrections, AI-vs-human agreement, adjudication outcomes and throughput. Usability-test event capture, subject to consent and ethics approval.
- **Research data export:** de-identified exports of decisions and AI outputs for the planned papers.
