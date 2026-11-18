# Africa Evidence Portal — Alpha UI

A working React/TypeScript front end for the AEP Alpha. It demonstrates how evidence moves from **ingestion → AI classification (mock) → independent human validation → adjudication → exploration → evidence use**. Everything runs in the browser with mock services and seeded demo data. No backend, database or API keys are needed.

> **Demonstration only.** All records are illustrative. AI extraction, OpenAlex search, transferability and the evidence assistant are simulated. Role switching is a prototype feature, not authentication. None of the validation settings, taxonomy terms or legal text are approved decisions.

## Run it

Requires Node 18+ (tested on Node 22).

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck    # TypeScript project check
npm run build        # production build → dist/
npm run build:single # one self-contained index.html → dist-single/ (Claude-hosted demo)
npm run build:standalone # one self-contained index.html → dist-standalone/ (upload to any web host)
```

The app uses hash routing (`#/library`), so the build works from any static host or straight from the file.

## Demo quick-start

1. Open **Demo guide** in the top bar. It has seven scripted scenarios, and each button switches account and opens the right screen.
2. Use the dashed **Demo · viewing as** switcher to change user. Dr. Halima Bello is the multi-role example (Manager + Health SME + Adjudicator).
3. The core story runs in this order:
   - Grace (Reviewer A) reviews **AEP-0031**.
   - Tunde (Reviewer B) changes Study design.
   - The record escalates to adjudication.
   - Prof. Diop resolves it.
   - The record becomes Verified and appears in the library and gap map.
4. **Reset demo data** (in the Demo guide) restores the seed. State is saved in `localStorage` (`aep-alpha-demo-v1`) for this browser only.

## Project structure

```
src/
  app/            App routes, store (state + actions), demo route guard
  components/
    layout/       AppShell, sidebar nav, RoleSwitcher, DemoGuide
    ui/           Button, Badge/StatusBadge, Panel/Stat, form controls, Dialog, Tabs, Table, Notice, Toast, Confidence…
    evidence/     DocumentPreview, FilterPanel
    screening/    AssignDialog, AuditTimeline
    charts/       BarList, StackedBar, Columns (dependency-free, accessible)
  pages/          Dashboard, Ingestion, RecordInspector, Screening, ReviewWorkspace, AdjudicationWorkspace,
                  EvidenceLibrary, EvidenceDetail, EvidenceGapMap, Transferability, Reports, Administration (+ admin/ tabs)
  domain/         workflow.ts (validation rules: compare, evaluate, adjudicate, conflicts)
                  selectors.ts (filters, facets, gap matrix, workload, evaluation metrics)
  data/           seed.ts (records, assignments, decisions, audit, policy), people.ts (roles, permission matrix, users),
                  taxonomy.ts (DRAFT taxonomy + versions), fields.ts (coding-form fields)
  services/       contracts.ts (interfaces) + mock/ implementations: openalex, transferability, assistant, reports
  hooks/          useMyTasks, useMedia
  types/          Shared domain types (User, Role, Permission, EvidenceRecord, …)
  utils/          formatting, ids, downloads, file-format rules
reference/mvp-design-export/   Original MVP design files, untouched
docs/                          Audit, change log, screen inventory, backend integrations, open decisions
```

**Design rules followed in the code**

- **UI checks permissions, never role names.** `can('review.assign')` is used everywhere, and roles map to permissions through an editable matrix (Administration › Users & roles).
- **Workflow rules are pure functions** in `src/domain/workflow.ts`. They are framework-free, so they can be mirrored or replaced by the Django backend.
- **Services sit behind interfaces** (`src/services/contracts.ts`). Swap `services/index.ts` to HTTP implementations to connect Django REST without touching pages.
- **One seeded dataset.** The library, gap map, reports, transferability and dashboards are all computed from the same records, so the counts always agree.

## Documentation

- `docs/AUDIT.md`: audit of the original prototype and the implementation plan
- `docs/CHANGELOG.md`: what changed from the MVP
- `docs/SCREEN_INVENTORY.md`: completed and incomplete screens
- `docs/BACKEND_INTEGRATIONS.md`: what a Django build needs to provide
- `docs/OPEN_DECISIONS.md`: product decisions needing team confirmation
