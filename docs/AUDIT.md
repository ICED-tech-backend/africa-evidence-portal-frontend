# Audit of the MVP prototype

Source: `reference/mvp-design-export/Main.dc.html` (single 1440×900 interactive artboard) and `canvas.json`.
The design export's `support.js`, vendor React and README were not in the files provided. They are runtime files for the design canvas, so they weren't needed to audit the screens.

## Existing screens

| Screen | What it did |
|---|---|
| Ingest | Pipeline strip with 4 stage counts. OpenAlex search box (mock import of 5 works). PDF/DOCX drag-and-drop upload. "Current batch" table with status chips. Duplicate prompt (Confirm duplicate / Keep both). |
| Validate | Review queue list, mock PDF preview, extracted-field list (metadata + tags) with approve / edit / reject per field. A **Reviewer A / Reviewer B toggle in the header** set who was reviewing. |
| Search | Country / sector / design / year filters, study list, study drawer with verified tags and an approval trail. Transferability shown as a disabled filter ("Coming in v1.1"). |
| Evidence Map | Intervention × outcome and country × sector matrices, count or design-bubble modes, hatched gap cells, filters, clickable cells opening a study list. |

## Reusable design patterns (carried forward)

- **Type:** Figtree for UI text, Outfit for display and tabular numbers.
- **Layout:** white rounded panels floating on a grey ground, with a 2×2 brand mark.
- **Colour:** the blue primary (#2152E8), and status chips (grey / blue / amber / green / red) with dots.
- **Controls:** pill buttons and segmented toggles.
- **Gap map:** hatched "gap" cells, the blue count ramp and design-group colours.
- **Review:** the field-level approve / edit / reject pattern and the mock PDF preview.
- **Data:** the 50-study seed dataset (illustrative) and its mock OpenAlex pool.

## Gaps against the Alpha requirements

- **Roles:** no user model, roles or permissions. The A/B toggle let one person act as both reviewers.
- **Review independence:** not enforced. Approvals from both reviewers showed in the same queue, and there was no comparison step or adjudication.
- **Missing areas:** no dashboard, audit trail beyond a two-line approval list, validation policy, taxonomy management or versioning, reports, evidence assistant, administration, or legal/upload conditions.
- **Uploads and AI:** only PDF/DOCX accepted; AI confidence was not shown to reviewers; no curator correction step.
- **Gap map:** used the dataset, but there was no record detail page and no route from a cell to a full record.
- **Transferability:** not implemented.
- **Layout:** fixed 1440×900 artboard, so nothing was responsive.

## Decisions taken

- Retained: gap map (rebuilt), ingestion (expanded), field-level review (rebuilt as blind A/B workflow), search (became the Evidence Library + record detail).
- Replaced: the reviewer toggle (now the demo role switcher), and the study drawer (now a full record page with validation and audit tabs).
- Added: dashboards, adjudication, assignment, audit, policy, taxonomy, reports, assistant, transferability, administration.
- Colour system: the provisional blue was kept as the primary, inside a defined token set (`tailwind.config.js`) with semantic status colours and a distinct violet for AI suggestions. This lets the palette be changed in one place later.
