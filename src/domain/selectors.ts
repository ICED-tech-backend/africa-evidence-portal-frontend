import type { EvidenceFilters, EvidenceRecord, FieldKey, RecordStatus, ReviewAssignment, ReviewDecision, User } from '@/types';
import { displayValues } from './workflow';
import { FIELD_KEYS } from '@/data/fields';
import { countBy } from '@/utils';

export const EMPTY_FILTERS: EvidenceFilters = {
  q: '', country: [], sector: [], intervention: [], outcome: [], population: [], studyDesign: [], source: [], status: [], yearFrom: 2010, yearTo: 2026,
};

export type FacetKey = 'country' | 'sector' | 'intervention' | 'outcome' | 'population' | 'studyDesign' | 'source';

export function facetValue(r: EvidenceRecord, k: FacetKey): string {
  if (k === 'source') return r.source;
  return displayValues(r)[k];
}

/** Records visible to the current user: published (verified) only, unless they hold library.view_internal. */
export function visibleRecords(records: EvidenceRecord[], internal: boolean) {
  return internal ? records : records.filter((r) => r.status === 'verified');
}

export function applyFilters(records: EvidenceRecord[], f: EvidenceFilters, skip?: FacetKey): EvidenceRecord[] {
  const q = f.q.trim().toLowerCase();
  const facets: FacetKey[] = ['country', 'sector', 'intervention', 'outcome', 'population', 'studyDesign', 'source'];
  return records.filter((r) => {
    const v = displayValues(r);
    const y = parseInt(v.year, 10);
    if (!Number.isNaN(y) && (y < f.yearFrom || y > f.yearTo)) return false;
    if (f.status.length && !f.status.includes(r.status)) return false;
    for (const k of facets) {
      if (k === skip) continue;
      const sel = f[k];
      if (sel.length && !sel.includes(facetValue(r, k))) return false;
    }
    if (q) {
      const hay = [r.id, v.title, v.authors, v.country, v.intervention, v.outcome, v.population, v.sector, v.studyDesign, r.abstract].join(' ').toLowerCase();
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}

/** Facet counts computed with all other filters applied (standard faceted search). */
export function facetCounts(records: EvidenceRecord[], f: EvidenceFilters, k: FacetKey) {
  return countBy(applyFilters(records, f, k), (r) => facetValue(r, k));
}

// ---------- Gap map ----------

export const MAP_ROWS = ['Cash transfers', 'School feeding', 'Teacher training', 'Digital learning', 'Community health workers', 'Mobile health (mHealth)', 'Agricultural extension', 'Microfinance & savings groups', 'WASH infrastructure'];
export const MAP_COLS = ['Learning outcomes', 'School enrolment & attendance', 'Child nutrition', 'Maternal & child health', 'Household income', 'Food security'];
export const OUTCOME_GROUP: Record<string, string> = {
  'Learning outcomes': 'Education', 'School enrolment & attendance': 'Education', 'Child nutrition': 'Health & nutrition',
  'Maternal & child health': 'Health & nutrition', 'Household income': 'Economic & welfare', 'Food security': 'Economic & welfare',
};

export const DESIGN_GROUPS = [
  { label: 'RCT', designs: ['RCT'], color: '#2152E8' },
  { label: 'Quasi-experimental', designs: ['Quasi-experimental'], color: '#E0A100' },
  { label: 'Observational', designs: ['Cohort', 'Cross-sectional'], color: '#1E9E5A' },
  { label: 'Qualitative & mixed', designs: ['Qualitative', 'Mixed methods'], color: '#8A8F98' },
];

export interface GapCell {
  row: string;
  col: string;
  records: EvidenceRecord[];
  byDesign: number[];
}

export function gapMatrix(records: EvidenceRecord[], rows = MAP_ROWS, cols = MAP_COLS, rowKey: FieldKey = 'intervention', colKey: FieldKey = 'outcome'): GapCell[][] {
  return rows.map((row) =>
    cols.map((col) => {
      const rs = records.filter((r) => {
        const v = displayValues(r);
        return v[rowKey] === row && v[colKey] === col;
      });
      return { row, col, records: rs, byDesign: DESIGN_GROUPS.map((g) => rs.filter((r) => g.designs.includes(displayValues(r).studyDesign)).length) };
    }),
  );
}

// ---------- Workload & progress ----------

export function statusCounts(records: EvidenceRecord[]): Record<RecordStatus, number> {
  const base: Record<RecordStatus, number> = { processing: 0, extracted: 0, needs_info: 0, in_review: 0, awaiting_adjudication: 0, verified: 0, excluded: 0 };
  records.forEach((r) => {
    base[r.status] += 1;
  });
  return base;
}

export function reviewerWorkload(users: User[], assignments: ReviewAssignment[]) {
  return users
    .filter((u) => u.roles.includes('expert_reviewer'))
    .map((u) => {
      const mine = assignments.filter((a) => a.reviewerId === u.id);
      return {
        user: u,
        open: mine.filter((a) => a.status !== 'submitted').length,
        drafts: mine.filter((a) => a.status === 'draft').length,
        done: mine.filter((a) => a.status === 'submitted').length,
        overdue: mine.filter((a) => a.status !== 'submitted' && a.dueDate && new Date(a.dueDate) < new Date()).length,
      };
    });
}

// ---------- Evaluation metrics (illustrative, from demo state) ----------

export function evaluationMetrics(records: EvidenceRecord[], decisions: ReviewDecision[], assignments: ReviewAssignment[]) {
  const submitted = decisions.filter((d) => d.submittedAt && d.eligibility === 'include');
  let fieldsJudged = 0;
  let fieldsApproved = 0;
  const perField: Record<string, { judged: number; corrected: number }> = {};
  FIELD_KEYS.forEach((k) => (perField[k] = { judged: 0, corrected: 0 }));
  const confBuckets = [
    { label: '< 0.70', min: 0, max: 0.7, judged: 0, approved: 0 },
    { label: '0.70–0.84', min: 0.7, max: 0.85, judged: 0, approved: 0 },
    { label: '≥ 0.85', min: 0.85, max: 1.01, judged: 0, approved: 0 },
  ];
  submitted.forEach((d) => {
    const r = records.find((x) => x.id === d.recordId);
    if (!r) return;
    FIELD_KEYS.forEach((k) => {
      const fd = d.fields[k];
      if (!fd) return;
      fieldsJudged += 1;
      perField[k].judged += 1;
      const ok = fd.action === 'approve';
      if (ok) fieldsApproved += 1;
      else perField[k].corrected += 1;
      const c = r.ai.fields[k].confidence;
      const b = confBuckets.find((x) => c >= x.min && c < x.max);
      if (b) {
        b.judged += 1;
        if (ok) b.approved += 1;
      }
    });
  });
  const completed = records.filter((r) => (r.status === 'verified' || r.status === 'excluded') && r.requiredReviews);
  const reachedAdj = new Set(assignments.filter((a) => a.status === 'submitted').map((a) => a.recordId));
  const adjudicationNeeded = records.filter((r) => r.status === 'awaiting_adjudication').length;
  const secs = decisions.filter((d) => d.submittedAt && d.secondsSpent).map((d) => d.secondsSpent!);
  return {
    fieldsJudged,
    aiAgreement: fieldsJudged ? fieldsApproved / fieldsJudged : 0,
    perField,
    confBuckets,
    completedRecords: completed.length,
    reviewedRecords: reachedAdj.size,
    adjudicationNeeded,
    medianSeconds: secs.length ? secs.sort((a, b) => a - b)[Math.floor(secs.length / 2)] : 0,
  };
}
