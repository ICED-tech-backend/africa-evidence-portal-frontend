import type { EvidenceRecord, ReportType, ReviewAssignment, ReviewDecision, User } from '@/types';
import { displayValues, STATUS_META } from '@/domain/workflow';
import { evaluationMetrics, gapMatrix, MAP_COLS, MAP_ROWS, statusCounts, reviewerWorkload } from '@/domain/selectors';
import { countBy, fmtDate, pct } from '@/utils';

export const REPORT_TYPES: { id: ReportType; name: string; description: string; internal: boolean; exportable: ('csv' | 'md')[] }[] = [
  { id: 'evidence_summary', name: 'Evidence summary', description: 'Counts and characteristics of verified evidence for a topic.', internal: false, exportable: ['md'] },
  { id: 'gap_report', name: 'Evidence gap report', description: 'Intervention × outcome coverage with gaps called out.', internal: false, exportable: ['md'] },
  { id: 'inventory', name: 'Evidence inventory', description: 'Full list of verified records with classifications.', internal: false, exportable: ['csv', 'md'] },
  { id: 'policy_brief', name: 'Policy brief (template)', description: 'Brief structure pre-filled with evidence counts; analysis written by people.', internal: false, exportable: ['md'] },
  { id: 'screening_progress', name: 'Screening progress', description: 'Pipeline status and reviewer workload.', internal: true, exportable: ['md'] },
  { id: 'validation_quality', name: 'Validation quality', description: 'AI–reviewer agreement and adjudication (illustrative).', internal: true, exportable: ['md'] },
];

export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'placeholder'; text: string }
  | { kind: 'stats'; items: { label: string; value: string }[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'bars'; items: { label: string; value: number }[] };

export interface ReportModel {
  title: string;
  subtitle: string;
  sections: { heading: string; blocks: Block[] }[];
}

export function buildReport(
  type: ReportType,
  scope: { label: string; records: EvidenceRecord[] },
  ctx: { allRecords: EvidenceRecord[]; assignments: ReviewAssignment[]; decisions: ReviewDecision[]; users: User[] },
): ReportModel {
  const verified = scope.records.filter((r) => r.status === 'verified');
  const v = verified.map(displayValues);
  const by = (k: keyof ReturnType<typeof displayValues>) => Object.entries(countBy(v, (x) => x[k])).sort((a, b) => b[1] - a[1]);
  const subtitle = `${scope.label} · generated ${fmtDate(new Date().toISOString())} · demonstration data`;
  const yrs = v.map((x) => +x.year).filter(Boolean);
  const yearSpan = yrs.length ? `${Math.min(...yrs)}–${Math.max(...yrs)}` : '—';

  switch (type) {
    case 'evidence_summary':
      return {
        title: 'Evidence summary', subtitle,
        sections: [
          { heading: 'At a glance', blocks: [{ kind: 'stats', items: [
            { label: 'Verified records', value: String(verified.length) },
            { label: 'Countries', value: String(new Set(v.map((x) => x.country)).size) },
            { label: 'Publication years', value: yearSpan },
            { label: 'Experimental designs', value: `${v.filter((x) => x.studyDesign === 'RCT' || x.studyDesign === 'Quasi-experimental').length}` },
          ] }] },
          { heading: 'By intervention', blocks: [{ kind: 'bars', items: by('intervention').map(([label, value]) => ({ label, value })) }] },
          { heading: 'By country', blocks: [{ kind: 'bars', items: by('country').map(([label, value]) => ({ label, value })) }] },
          { heading: 'By study design', blocks: [{ kind: 'bars', items: by('studyDesign').map(([label, value]) => ({ label, value })) }] },
          { heading: 'Interpretation', blocks: [{ kind: 'placeholder', text: 'Narrative interpretation is written by the evidence team. The prototype does not generate findings.' }] },
        ],
      };
    case 'gap_report': {
      const m = gapMatrix(verified);
      const gaps: string[][] = [];
      m.forEach((row) => row.forEach((c) => { if (!c.records.length) gaps.push([c.row, c.col]); }));
      return {
        title: 'Evidence gap report', subtitle,
        sections: [
          { heading: 'Coverage matrix (verified records)', blocks: [{ kind: 'table', head: ['Intervention', ...MAP_COLS], rows: m.map((row, i) => [MAP_ROWS[i], ...row.map((c) => (c.records.length ? String(c.records.length) : '—'))]) }] },
          { heading: `Gaps (${gaps.length} of ${MAP_ROWS.length * MAP_COLS.length} cells empty)`, blocks: [{ kind: 'table', head: ['Intervention', 'Outcome'], rows: gaps }] },
          { heading: 'Caveat', blocks: [{ kind: 'p', text: 'An empty cell means no verified record in this collection — not that no evidence exists. Coverage depends on search strategy and ingestion to date.' }] },
        ],
      };
    }
    case 'inventory':
      return {
        title: 'Evidence inventory', subtitle,
        sections: [{ heading: `${verified.length} verified records`, blocks: [{ kind: 'table', head: ['ID', 'Title', 'Year', 'Country', 'Intervention', 'Outcome', 'Design'], rows: verified.map((r, i) => [r.id, v[i].title, v[i].year, v[i].country, v[i].intervention, v[i].outcome, v[i].studyDesign]) }] }],
      };
    case 'policy_brief':
      return {
        title: `Policy brief — ${scope.label}`, subtitle: `${subtitle} · TEMPLATE`,
        sections: [
          { heading: 'The question', blocks: [{ kind: 'placeholder', text: '[State the policy question agreed with the requesting ministry or agency.]' }] },
          { heading: 'What evidence exists', blocks: [
            { kind: 'p', text: `${verified.length} verified record${verified.length === 1 ? '' : 's'} in this collection (${yearSpan}), from ${Array.from(new Set(v.map((x) => x.country))).join(', ') || 'no countries'}. Designs: ${by('studyDesign').map(([d, n]) => `${n} ${d}`).join(', ') || '—'}.` },
            { kind: 'table', head: ['Record', 'Country', 'Design'], rows: verified.slice(0, 8).map((_r, i) => [v[i].title, v[i].country, v[i].studyDesign]) },
          ] },
          { heading: 'What the evidence suggests', blocks: [{ kind: 'placeholder', text: '[Written by the evidence team after appraisal. Not generated by the prototype.]' }] },
          { heading: 'Transferability considerations', blocks: [{ kind: 'placeholder', text: '[Summarise contextual fit for the target setting; see the Transferability workspace.]' }] },
          { heading: 'Gaps and limitations', blocks: [{ kind: 'placeholder', text: '[Note gaps from the gap map and limits of the search.]' }] },
        ],
      };
    case 'screening_progress': {
      const sc = statusCounts(ctx.allRecords);
      return {
        title: 'Screening progress report', subtitle,
        sections: [
          { heading: 'Pipeline', blocks: [{ kind: 'table', head: ['Status', 'Records'], rows: (Object.keys(sc) as (keyof typeof sc)[]).map((k) => [STATUS_META[k].label, String(sc[k])]) }] },
          { heading: 'Reviewer workload', blocks: [{ kind: 'table', head: ['Reviewer', 'Open', 'Drafts', 'Submitted', 'Overdue'], rows: reviewerWorkload(ctx.users, ctx.assignments).map((w) => [w.user.name, String(w.open), String(w.drafts), String(w.done), String(w.overdue)]) }] },
        ],
      };
    }
    case 'validation_quality': {
      const m = evaluationMetrics(ctx.allRecords, ctx.decisions, ctx.assignments);
      return {
        title: 'Validation quality report', subtitle: `${subtitle} · ILLUSTRATIVE`,
        sections: [
          { heading: 'Headline (from demo state)', blocks: [{ kind: 'stats', items: [
            { label: 'Fields judged by reviewers', value: String(m.fieldsJudged) },
            { label: 'AI suggestion accepted', value: `${Math.round(m.aiAgreement * 100)}%` },
            { label: 'Records awaiting adjudication', value: String(m.adjudicationNeeded) },
            { label: 'Median review time (mock)', value: `${Math.round(m.medianSeconds / 60)} min` },
          ] }] },
          { heading: 'Correction rate by field', blocks: [{ kind: 'table', head: ['Field', 'Judged', 'Corrected', 'Rate'], rows: Object.entries(m.perField).map(([k, x]) => [k, String(x.judged), String(x.corrected), `${pct(x.corrected, x.judged)}%`]) }] },
          { heading: 'Note', blocks: [{ kind: 'p', text: 'These figures are computed from mock decisions and illustrate how metrics would be reported. They are not research results.' }] },
        ],
      };
    }
  }
}

export function reportToMarkdown(m: ReportModel): string {
  const out = [`# ${m.title}`, `_${m.subtitle}_`, ''];
  m.sections.forEach((s) => {
    out.push(`## ${s.heading}`, '');
    s.blocks.forEach((b) => {
      if (b.kind === 'p') out.push(b.text, '');
      if (b.kind === 'placeholder') out.push(`> ${b.text}`, '');
      if (b.kind === 'stats') out.push(...b.items.map((i) => `- **${i.label}:** ${i.value}`), '');
      if (b.kind === 'bars') out.push(...b.items.map((i) => `- ${i.label}: ${i.value}`), '');
      if (b.kind === 'table') out.push(`| ${b.head.join(' | ')} |`, `| ${b.head.map(() => '---').join(' | ')} |`, ...b.rows.map((r) => `| ${r.join(' | ')} |`), '');
    });
  });
  return out.join('\n');
}

export function inventoryCsv(records: EvidenceRecord[]): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const head = ['id', 'title', 'authors', 'year', 'country', 'sector', 'intervention', 'outcome', 'population', 'study_design', 'source', 'doi', 'status', 'taxonomy_version'];
  const rows = records.map((r) => {
    const v = displayValues(r);
    return [r.id, v.title, v.authors, v.year, v.country, v.sector, v.intervention, v.outcome, v.population, v.studyDesign, r.source, r.doi ?? '', r.status, r.taxonomyVersion].map((x) => esc(String(x)));
  });
  return [head.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
