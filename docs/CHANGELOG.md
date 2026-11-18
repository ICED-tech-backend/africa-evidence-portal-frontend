# UI change log: MVP prototype → Alpha

## Structure
- Rebuilt as a React + TypeScript + Vite app (Tailwind, Radix-based shadcn-style components, Lucide, React Router) instead of a single design artboard.
- **Navigation:** Dashboard · Evidence Ingestion · Screening & Validation · Evidence Library · Evidence Gap Maps · Transferability · Reports & Insights · Administration.
  - Items appear only when the user holds a matching permission.
  - Sub-areas are contextual tabs, not extra sidebar items.
- Responsive: a drawer menu on tablet/phone, filters move into a sheet, and the review workspace switches between Document and Coding form panes.

## Roles & permissions (new)
- Seven functional roles map to permissions through a configurable matrix. Users can hold several roles.
- A demo role switcher shows 10 demo accounts, including a multi-role user. It is clearly marked as a prototype.
- A demo-only route guard shows "Not available for this account".

## Dashboard (new)
- Adapts to the user's permissions: manager, reviewer, adjudicator, curator, SME, admin and evidence-user panels.

## Ingestion
- **OpenAlex:** query, preview results, select, duplicate skip, choose collection, import progress. Clearly labelled as mock.
- **Upload:**
  - Required declaration (placeholder) and an access setting.
  - File validation: size limit and accepted types.
  - Formats marked Demo (PDF, Word) or Future (images, Excel, CSV, SPSS). Future formats are stored but not parsed.
  - Real in-browser preview for uploaded PDFs during the session.
- **Extraction review:**
  - AI confidence on every field.
  - AI / curator-corrected / verified markers.
  - Logged curator corrections.
  - Information requests and responses.
- Submissions table, duplicate resolution, retry for stalled mock extraction.

## Screening & validation (rebuilt)
- **Workflow:** assign reviewers (domain matching, workload, conflict flag, deadline), then blind independent review, then automatic comparison against the policy, then adjudication.
- **Review workspace:** split screen with document and coding form; approve / edit / reject per field; taxonomy-based selects; low-confidence flags; eligibility with exclusion reasons; notes; save draft; submit with confirmation.
- **Independence:** reviewers can't open each other's workspace or see decisions. Comparison appears only after all required reviews are in, and only for authorised roles.
- **Adjudication:** queue with disagreement chips, and a conflict-of-interest rule for adjudicators who reviewed the record. The workspace has an AI / A / B / final comparison with "Differs" text labels (not colour alone), SME notes, a required rationale, and a link to the original document.
- **Monitoring:** validation monitor (progress only, no values) and an SME domain-input tab.
- **Audit trail:** every action is recorded with actor, action and timestamp, on each record and in a global log.

## Exploration
- **Evidence library:**
  - Faceted filters with live counts, plus search, sort, card/table views and CSV export.
  - Internal users can switch between draft, under-review and verified records.
  - Evidence users see verified records only.
- **Record detail:** overview, classification with verified/AI markers, source, document preview, validation stepper, reviewer comparison, adjudication note, audit, related evidence, transferability action.
- **Gap map:** rebuilt on the same dataset.
  - Counts match the library.
  - Collection selector; filters by country, sector, population and design.
  - Count/design modes; accessible cell labels and explicit "Gap" text.
  - Cell panel links to records, the library and transferability.

## Transferability (new)
- Select a record or an intervention, then a target country or city, then your context assumptions.
- The result rates 6 dimensions, each with a rationale and its basis (source evidence vs target assumption), plus limitations.
- Labelled as exploratory, behind a service interface.

## Reports & insights (new)
- **Report builder:** six report types with a live preview. Exports: Markdown, CSV (inventory), and print to PDF. Word is marked as prototype.
- **Evidence assistant:** concept with matched terms, cited records, related records and coverage limitations. No language model is connected.

## Administration (new)
- Users & roles with the permission matrix; reviewers; validation rules (all marked as demonstration settings); draft taxonomy browser with versions and draft-term editing; collections; audit log; legal & upload placeholders; integrations status; evaluation metrics (illustrative).
