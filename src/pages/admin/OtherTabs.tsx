import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileLock2, Scale, ShieldAlert } from 'lucide-react';
import { useStore } from '@/app/store';
import { Panel, PanelBody, PanelHeader, Stat } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, Notice } from '@/components/ui/feedback';
import { Checkbox, Field, Input, Select } from '@/components/ui/form';
import { Table, Td, Th, Tr } from '@/components/ui/table';
import { actionLabel } from '@/components/screening/AuditTimeline';
import { evaluationMetrics, reviewerWorkload } from '@/domain/selectors';
import { FIELD_LABEL } from '@/data/fields';
import { EXPORT_VERB, exportText, fmtDateTime, pct } from '@/utils';
import { useToast } from '@/components/ui/feedback';
import type { AuditEvent, FieldKey } from '@/types';

export function ReviewersTab() {
  const { state } = useStore();
  const wl = reviewerWorkload(state.users, state.assignments);
  return (
    <Panel>
      <PanelHeader title="Reviewer directory" description="Expert reviewers, their domains and current workload." actions={<Button asChild size="sm" variant="primary"><Link to="/screening?tab=assign">Assign reviewers</Link></Button>} />
      <PanelBody>
        <Table>
          <thead><tr><Th>Reviewer</Th><Th>Domains</Th><Th>Open</Th><Th className="hidden md:table-cell">Submitted</Th><Th className="hidden md:table-cell">Overdue</Th><Th className="hidden lg:table-cell">Status</Th></tr></thead>
          <tbody>
            {wl.map((w) => (
              <Tr key={w.user.id}>
                <Td><div className="flex items-center gap-3"><Avatar initials={w.user.initials} /><span><span className="block font-semibold">{w.user.name}</span><span className="text-xs text-ink-3">{w.user.title}</span></span></div></Td>
                <Td><div className="flex flex-wrap gap-1">{w.user.domains.map((d) => <Badge key={d} tone="outline">{d}</Badge>)}</div></Td>
                <Td className="num">{w.open}</Td>
                <Td className="num hidden md:table-cell">{w.done}</Td>
                <Td className="num hidden md:table-cell">{w.overdue ? <span className="font-semibold text-alert-ink">{w.overdue}</span> : 0}</Td>
                <Td className="hidden lg:table-cell"><Badge tone={w.user.status === 'active' ? 'ok' : 'warn'}>{w.user.status}</Badge></Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </PanelBody>
    </Panel>
  );
}

export function CollectionsTab() {
  const { state } = useStore();
  return (
    <div className="grid gap-3.5 md:grid-cols-2">
      {state.collections.map((c) => {
        const recs = state.records.filter((r) => r.collectionId === c.id);
        return (
          <Panel key={c.id}>
            <PanelHeader title={c.name} description={c.description} actions={<Badge tone={c.status === 'active' ? 'ok' : 'outline'}>{c.status}</Badge>} />
            <PanelBody className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div className="rounded-xl bg-sunken p-3"><p className="text-xs text-ink-3">Records</p><p className="num text-xl">{recs.length}</p></div>
                <div className="rounded-xl bg-sunken p-3"><p className="text-xs text-ink-3">Verified</p><p className="num text-xl">{recs.filter((r) => r.status === 'verified').length}</p></div>
                <div className="rounded-xl bg-sunken p-3"><p className="text-xs text-ink-3">Taxonomy</p><p className="text-xl">v0.2</p></div>
              </div>
              <Field label="Gap map axes" htmlFor={`ax-${c.id}`}><Select id={`ax-${c.id}`} disabled><option>Intervention × outcome (default)</option></Select></Field>
              <p className="text-xs text-ink-3">Per-collection taxonomy, search strategy and access settings are planned for Beta.</p>
            </PanelBody>
          </Panel>
        );
      })}
    </div>
  );
}

export function AuditTab() {
  const { state, user } = useStore();
  const toast = useToast();
  const [action, setAction] = useState('');
  const [q, setQ] = useState('');
  const rows = state.audit.filter((e) => (!action || e.action === action) && (!q || [e.recordId, e.detail, user(e.actorId)?.name].join(' ').toLowerCase().includes(q.toLowerCase())));
  const actions = Array.from(new Set(state.audit.map((e) => e.action))).sort() as AuditEvent['action'][];
  return (
    <Panel>
      <PanelHeader
        title="Audit log"
        description={`${state.audit.length} events · actor, action and timestamp recorded for every change (demo store).`}
        actions={<Button size="sm" onClick={async () => { const r = await exportText('aep-audit-log.csv', ['at,actor,action,record,detail', ...rows.map((e) => [e.at, user(e.actorId)?.name ?? e.actorId, e.action, e.recordId ?? '', `"${e.detail.replace(/"/g, '""')}"`].join(','))].join('\n'), 'text/csv'); if (r === 'copied') toast('Audit log CSV copied.'); }}><Download /> {EXPORT_VERB} CSV</Button>}
      />
      <PanelBody>
        <div className="mb-3 flex flex-wrap gap-2">
          <Input aria-label="Search audit log" placeholder="Search record, actor or detail" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
          <Select aria-label="Action" value={action} onChange={(e) => setAction(e.target.value)} className="w-auto"><option value="">All actions</option>{actions.map((a) => <option key={a} value={a}>{actionLabel(a)}</option>)}</Select>
        </div>
        <Table>
          <thead><tr><Th>When</Th><Th>Actor</Th><Th>Action</Th><Th className="hidden md:table-cell">Record</Th><Th className="hidden lg:table-cell">Detail</Th></tr></thead>
          <tbody>
            {rows.slice(0, 150).map((e) => (
              <Tr key={e.id}>
                <Td className="whitespace-nowrap text-xs text-ink-3">{fmtDateTime(e.at)}</Td>
                <Td className="whitespace-nowrap">{e.actorId === 'system' ? <Badge tone="ai">System</Badge> : user(e.actorId)?.name}</Td>
                <Td className="whitespace-nowrap font-semibold">{actionLabel(e.action)}</Td>
                <Td className="num hidden md:table-cell">{e.recordId ? <Link className="text-brand hover:underline" to={`/library/${e.recordId}?tab=validation`}>{e.recordId}</Link> : '—'}</Td>
                <Td className="hidden max-w-[420px] text-ink-2 lg:table-cell">{e.detail}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        {rows.length > 150 && <p className="mt-2 text-xs text-ink-3">Showing 150 of {rows.length}. Export for the full log.</p>}
      </PanelBody>
    </Panel>
  );
}

const LEGAL = [
  { icon: <Scale />, title: 'Terms and conditions', body: '[PLACEHOLDER — terms of use for contributors and evidence users. To be drafted and approved by the AEP team’s legal and governance leads. Required before public uploads go live.]' },
  { icon: <FileLock2 />, title: 'Upload declaration', body: '[PLACEHOLDER — the confirmation every uploader accepts. The Alpha shows interim wording on the upload screen, clearly marked as placeholder.]' },
  { icon: <ShieldAlert />, title: 'Data-use notice', body: '[PLACEHOLDER — how uploaded documents and metadata are processed, including AI extraction, storage location and retention.]' },
  { icon: <Scale />, title: 'Copyright and ownership acknowledgement', body: '[PLACEHOLDER — rights retained by authors and publishers; permitted uses of full texts versus metadata.]' },
];

export function LegalTab() {
  const { can } = useStore();
  return (
    <div className="flex flex-col gap-3.5">
      <Notice tone="warn" title="Public uploads are not launched">Terms and conditions are a prerequisite for public uploads. All legal text below is placeholder only — nothing here is an approved policy.</Notice>
      <div className="grid gap-3.5 md:grid-cols-2">
        {LEGAL.map((l) => (
          <Panel key={l.title}>
            <PanelHeader title={<span className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:text-brand">{l.icon}{l.title}</span>} actions={<Badge tone="demo">Placeholder</Badge>} />
            <PanelBody><p className="rounded-xl border border-dashed border-line bg-sunken/60 p-3 text-sm italic text-ink-3">{l.body}</p><p className="mt-2 text-xs text-ink-3">Status: not drafted · Owner: to be assigned</p></PanelBody>
          </Panel>
        ))}
      </div>
      <Panel>
        <PanelHeader title="Document access restrictions" />
        <PanelBody className="flex flex-col gap-2">
          <Checkbox checked disabled label="Internal uploads: files visible to the AEP team only" />
          <Checkbox checked disabled label="Metadata-only publication: verified metadata published, file restricted" />
          <Checkbox checked={false} disabled label="Open access publication of full texts (requires approved terms)" />
          <Checkbox checked={false} disabled={!can('admin.legal')} label="Enable public uploads (blocked until terms are approved)" onChange={() => undefined} />
        </PanelBody>
      </Panel>
    </div>
  );
}

export function SettingsTab() {
  return (
    <div className="grid gap-3.5 md:grid-cols-2">
      <Panel>
        <PanelHeader title="General" />
        <PanelBody className="flex flex-col gap-3">
          <Field label="Platform name" htmlFor="pn"><Input id="pn" defaultValue="Africa Evidence Portal" disabled /></Field>
          <Field label="Default collection" htmlFor="dc"><Select id="dc" disabled><option>AEP pilot collection</option></Select></Field>
          <Field label="Languages" htmlFor="lg" hint="English only in the Alpha; French and Portuguese under discussion."><Input id="lg" defaultValue="English" disabled /></Field>
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Integrations" />
        <PanelBody className="flex flex-col gap-2 text-sm">
          {[
            ['OpenAlex', 'Mock search — not connected'],
            ['AI extraction / classification', 'Mock extractor — no model connected'],
            ['Transferability model', 'Illustrative rules — no model connected'],
            ['Evidence assistant', 'Keyword retrieval — no language model'],
            ['Authentication', 'Demo role switcher — no real sign-in'],
            ['Backend API (Django REST)', 'Not connected; local browser storage only'],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line-soft p-3"><span className="font-semibold">{k}</span><Badge tone="warn">{v}</Badge></div>
          ))}
        </PanelBody>
      </Panel>
    </div>
  );
}

export function EvaluationTab() {
  const { state } = useStore();
  const m = useMemo(() => evaluationMetrics(state.records, state.decisions, state.assignments), [state]);
  const planned = [
    ['AI classification agreement with expert reviewers', 'Field-level approve vs edit/reject per reviewer decision', 'Collected (demo)'],
    ['Field-level correction rates', 'Edits and rejections per field over decisions', 'Collected (demo)'],
    ['Reviewer disagreement rate', 'Records escalated / records with complete reviews', 'Collected (demo)'],
    ['Adjudication frequency', 'Adjudication events per verified record', 'Collected (demo)'],
    ['Time required for validation', 'Time in workspace per decision (secondsSpent) + assignment-to-verification time', 'Partially collected (mock timings)'],
    ['Evidence processing throughput', 'Records per stage per week from audit events', 'Derivable from audit log'],
    ['AI confidence vs reviewer agreement', 'Approval rate by confidence band', 'Collected (demo)'],
    ['User interaction & task completion', 'Event instrumentation and usability-test protocol', 'Not built — needs consent & analytics design'],
  ];
  return (
    <div className="flex flex-col gap-3.5">
      <Notice tone="prototype" title="Illustrative only — not research findings">These numbers are computed live from mock decisions in the demo store to show how evaluation metrics would be collected and reported. They must not be cited.</Notice>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Field judgements" value={m.fieldsJudged} />
        <Stat label="AI suggestions accepted" value={`${Math.round(m.aiAgreement * 100)}%`} />
        <Stat label="Awaiting adjudication" value={m.adjudicationNeeded} />
        <Stat label="Median time / review (mock)" value={`${Math.round(m.medianSeconds / 60)}m`} />
      </div>
      <div className="grid gap-3.5 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Correction rate by field" />
          <PanelBody>
            <ul className="flex flex-col gap-2.5">
              {Object.entries(m.perField).map(([k, x]) => (
                <li key={k}>
                  <div className="flex justify-between text-sm"><span>{FIELD_LABEL[k as FieldKey]}</span><span className="num">{pct(x.corrected, x.judged)}% <span className="text-xs text-ink-3">({x.corrected}/{x.judged})</span></span></div>
                  <div className="mt-1 h-2 rounded-full bg-sunken"><div className="h-full rounded-full bg-alert" style={{ width: `${pct(x.corrected, x.judged)}%` }} /></div>
                </li>
              ))}
            </ul>
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="AI confidence vs reviewer acceptance" />
          <PanelBody>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-ink-3"><th className="py-2">Confidence band</th><th>Judged</th><th>Accepted</th><th>Rate</th></tr></thead>
              <tbody>{m.confBuckets.map((b) => <tr key={b.label} className="border-t border-line-soft"><td className="py-2">{b.label}</td><td className="num">{b.judged}</td><td className="num">{b.approved}</td><td className="num font-semibold">{pct(b.approved, b.judged)}%</td></tr>)}</tbody>
            </table>
          </PanelBody>
        </Panel>
      </div>
      <Panel>
        <PanelHeader title="Planned evaluation measures" description="Foundation for the anticipated papers on AI-enabled evidence gap mapping." />
        <PanelBody>
          <Table>
            <thead><tr><Th>Measure</Th><Th className="hidden md:table-cell">How it is captured</Th><Th>Alpha status</Th></tr></thead>
            <tbody>{planned.map(([a, b, c]) => <Tr key={a}><Td className="font-semibold">{a}</Td><Td className="hidden text-ink-2 md:table-cell">{b}</Td><Td><Badge tone={c.startsWith('Collected') ? 'ok' : c.startsWith('Not') ? 'bad' : 'warn'}>{c}</Badge></Td></Tr>)}</tbody>
          </Table>
        </PanelBody>
      </Panel>
    </div>
  );
}
