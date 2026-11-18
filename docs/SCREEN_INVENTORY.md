# Screen inventory

Status: ✅ complete for Alpha demo · 🟡 partial / placeholder · ⬜ not built

| Area | Screen / route | Status | Notes |
|---|---|---|---|
| Shell | Sidebar, top bar, role switcher, demo guide, reset | ✅ | Responsive drawer below 1024px |
| Dashboard | `/` (adapts to permissions) | ✅ | Charts are lightweight SVG/CSS; QC panel labelled illustrative |
| Ingestion | `/ingestion?tab=openalex` | ✅ | Mock search pool, not live |
| | `/ingestion?tab=upload` | ✅ | Non-PDF/Word formats stored, not parsed |
| | `/ingestion?tab=submissions` | ✅ | Duplicates, info requests |
| | `/ingestion/:id` extraction review | ✅ | Real PDF preview only for files uploaded this session |
| Screening | `/screening?tab=mine` | ✅ | |
| | `/screening?tab=assign` + assign dialog | ✅ | |
| | `/screening?tab=adjudication` | ✅ | |
| | `/screening?tab=all` validation monitor | ✅ | |
| | `/screening?tab=domain` SME input | ✅ | Notes only |
| | `/screening/review/:assignmentId` | ✅ | |
| | `/screening/adjudicate/:id` | ✅ | |
| Library | `/library` | ✅ | |
| | `/library/:id` (overview / validation / related) | ✅ | |
| Gap map | `/gap-maps` | ✅ | Second collection is a "planned" placeholder |
| Transferability | `/transferability` | 🟡 | Illustrative rules; effect sizes not extracted |
| Reports | `/reports` builder | 🟡 | Word/DOCX export not implemented |
| | `/reports?tab=assistant` | 🟡 | Concept: keyword retrieval, no LLM |
| Admin | Users & roles, permission matrix | ✅ | Invite user is a disabled placeholder |
| | Reviewers | ✅ | |
| | Validation rules | ✅ | "Third reviewer" escalation disabled |
| | Taxonomy | 🟡 | Browse/search/versions/add-deprecate draft terms; no approval workflow, no version diffing |
| | Collections | 🟡 | Read-only; settings planned for Beta |
| | Audit log | ✅ | CSV export |
| | Legal & uploads | 🟡 | Placeholder text by design |
| | Settings / integrations | 🟡 | Read-only status |
| | Evaluation | 🟡 | Illustrative metrics from demo state |
| Not built | Sign-in / account settings, notifications inbox, bulk import (RIS/CSV), record version history diff, public (unauthenticated) portal, French/Portuguese UI | ⬜ | |
