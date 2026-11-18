import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bot, Download, FileDown, FileText, Loader2, Lock, Printer, Send, Sparkles } from 'lucide-react';
import { useStore } from '@/app/store';
import { services, type AssistantAnswer } from '@/services';
import { REPORT_TYPES, buildReport, inventoryCsv, reportToMarkdown, type Block } from '@/services/mock/reports';
import { Page, PageHeader } from '@/components/ui/page';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState, Notice, useToast } from '@/components/ui/feedback';
import { Field, Select } from '@/components/ui/form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarList } from '@/components/charts/Bars';
import { displayValues } from '@/domain/workflow';
import { MAP_ROWS } from '@/domain/selectors';
import { cn, exportText, HOSTED, uniq } from '@/utils';
import type { ReportType } from '@/types';

function RenderBlock({ b }: { b: Block }) {
  if (b.kind === 'p') return <p className="text-sm leading-relaxed text-ink-2">{b.text}</p>;
  if (b.kind === 'placeholder') return <p className="rounded-xl border border-dashed border-line bg-sunken/60 p-3 text-sm italic text-ink-3">{b.text}</p>;
  if (b.kind === 'stats') return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {b.items.map((i) => <div key={i.label} className="rounded-xl bg-sunken p-3"><dt className="text-xs text-ink-3">{i.label}</dt><dd className="num mt-0.5 text-xl">{i.value}</dd></div>)}
    </dl>
  );
  if (b.kind === 'bars') return <BarList items={b.items} />;
  return (
    <div className="scroll-thin overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr>{b.head.map((h) => <th key={h} className="border-b border-line px-2 py-2 text-left text-xs font-semibold text-ink-3">{h}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={cn('border-b border-line-soft px-2 py-2 align-top', c === '—' && 'gap-hatch text-center text-ink-3')}>{c}</td>)}</tr>)}</tbody>
      </table>
      {b.rows.length === 0 && <p className="py-3 text-sm text-ink-3">None.</p>}
    </div>
  );
}

function Builder() {
  const { state, can } = useStore();
  const toast = useToast();
  const done = (r: string, what: string) => { if (r === 'copied') toast(`${what} copied to clipboard.`); if (r === 'failed') toast('Couldn’t copy — clipboard access was blocked.', 'warn'); };
  const [sp] = useSearchParams();
  const [type, setType] = useState<ReportType>((sp.get('type') as ReportType) || 'evidence_summary');
  const [collection, setCollection] = useState('col-pilot');
  const [sector, setSector] = useState('');
  const [country, setCountry] = useState('');
  const [intervention, setIntervention] = useState('');
  const types = REPORT_TYPES.filter((t) => !t.internal || can('reports.internal'));
  const verified = state.records.filter((r) => r.status === 'verified');
  const scoped = state.records.filter((r) => {
    const v = displayValues(r);
    return r.collectionId === collection && (!sector || v.sector === sector) && (!country || v.country === country) && (!intervention || v.intervention === intervention);
  });
  const label = [state.collections.find((c) => c.id === collection)?.name, sector, country, intervention].filter(Boolean).join(' · ');
  const model = useMemo(() => buildReport(type, { label, records: scoped }, { allRecords: state.records, assignments: state.assignments, decisions: state.decisions, users: state.users }), [type, label, scoped, state]);
  const meta = REPORT_TYPES.find((t) => t.id === type)!;
  const canGen = can('reports.generate');

  return (
    <div className="grid gap-3.5 xl:grid-cols-[340px_minmax(0,1fr)]">
      <Panel className="h-fit">
        <PanelHeader title="Configure" />
        <PanelBody className="flex flex-col gap-4">
          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-ink-2">Report type</legend>
            <div className="flex flex-col gap-1.5">
              {types.map((t) => (
                <label key={t.id} className={cn('flex cursor-pointer gap-3 rounded-xl border p-3', type === t.id ? 'border-brand bg-brand-soft/50' : 'border-line-soft hover:border-brand-line')}>
                  <input type="radio" name="rt" className="mt-1 accent-brand" checked={type === t.id} onChange={() => setType(t.id)} />
                  <span><span className="block text-sm font-semibold">{t.name}{t.internal && <Badge tone="outline" className="ml-1.5">internal</Badge>}</span><span className="block text-xs text-ink-3">{t.description}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Collection" htmlFor="r-col">
            <Select id="r-col" value={collection} onChange={(e) => setCollection(e.target.value)}>{state.collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          </Field>
          {!meta.internal && (
            <>
              <Field label="Topic: sector" htmlFor="r-sec"><Select id="r-sec" value={sector} onChange={(e) => setSector(e.target.value)}><option value="">All</option>{uniq(verified.map((r) => displayValues(r).sector)).sort().map((s) => <option key={s}>{s}</option>)}</Select></Field>
              <Field label="Topic: intervention" htmlFor="r-int"><Select id="r-int" value={intervention} onChange={(e) => setIntervention(e.target.value)}><option value="">All</option>{MAP_ROWS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
              <Field label="Country" htmlFor="r-cty"><Select id="r-cty" value={country} onChange={(e) => setCountry(e.target.value)}><option value="">All</option>{uniq(verified.map((r) => displayValues(r).country)).sort().map((s) => <option key={s}>{s}</option>)}</Select></Field>
            </>
          )}
        </PanelBody>
      </Panel>

      <div className="flex flex-col gap-3">
        <Panel className="flex flex-wrap items-center gap-2 p-3 no-print">
          <span className="px-2 text-sm font-semibold">Preview</span>
          <Badge tone="demo">Demonstration data</Badge>
          <div className="ml-auto flex flex-wrap gap-2">
            {!canGen && <Badge tone="outline"><Lock />Export needs the “Generate reports” permission</Badge>}
            {canGen && meta.exportable.includes('csv') && <Button size="sm" onClick={async () => done(await exportText('aep-inventory.csv', inventoryCsv(scoped.filter((r) => r.status === 'verified')), 'text/csv'), 'CSV')}><Download /> {HOSTED ? 'Copy CSV' : 'CSV'}</Button>}
            {canGen && <Button size="sm" onClick={async () => done(await exportText(`aep-${type}.md`, reportToMarkdown(model), 'text/markdown'), 'Markdown')}><FileDown /> {HOSTED ? 'Copy Markdown' : 'Markdown'}</Button>}
            {canGen && !HOSTED && <Button size="sm" onClick={() => window.print()}><Printer /> Print / PDF</Button>}
            <Button size="sm" disabled title="Prototype — not implemented"><FileText /> Word (prototype)</Button>
          </div>
        </Panel>
        <Panel className="print-area p-6 sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-3">Africa Evidence Portal · Alpha</p>
          <h2 className="mt-1 text-2xl font-medium">{model.title}</h2>
          <p className="mt-1 text-sm text-ink-3">{model.subtitle}</p>
          <div className="mt-6 flex flex-col gap-7">
            {model.sections.map((s) => (
              <section key={s.heading}>
                <h3 className="mb-3 text-base font-semibold">{s.heading}</h3>
                <div className="flex flex-col gap-3">{s.blocks.map((b, i) => <RenderBlock key={i} b={b} />)}</div>
              </section>
            ))}
          </div>
          <p className="mt-8 border-t border-line-soft pt-3 text-xs text-ink-3">Generated from illustrative demonstration records. Not a research output. Narrative sections are written by the evidence team.</p>
        </Panel>
      </div>
    </div>
  );
}

const EXAMPLES = [
  'What evidence exists on digital learning interventions for primary education in Ghana?',
  'Do cash transfers affect school enrolment for adolescent girls?',
  'What is known about community health workers and maternal health in Ethiopia?',
];

function Assistant() {
  const { state } = useStore();
  const [q, setQ] = useState(EXAMPLES[0]);
  const [busy, setBusy] = useState(false);
  const [ans, setAns] = useState<AssistantAnswer | null>(null);
  const [asked, setAsked] = useState('');
  const ask = async (question: string) => {
    if (!question.trim()) return;
    setBusy(true);
    setAsked(question);
    const verified = state.records.filter((r) => r.status === 'verified');
    setAns(await services.assistant.ask(question, verified));
    setBusy(false);
  };
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-3.5">
      <Notice tone="prototype" title="Concept interface — no language model connected">
        Answers are assembled from templates over verified mock records. The assistant only reports what evidence exists and cites it; it does not draw research conclusions.
      </Notice>
      <Panel className="p-4">
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
          <label htmlFor="ask-q" className="sr-only">Ask an evidence question</label>
          <input id="ask-q" value={q} onChange={(e) => setQ(e.target.value)} className="h-12 flex-1 rounded-xl border border-line px-4 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" placeholder="Ask about interventions, outcomes, populations or countries…" />
          <Button type="submit" variant="primary" size="lg" className="h-12" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Send />} Ask</Button>
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {EXAMPLES.map((e) => <button key={e} onClick={() => { setQ(e); ask(e); }} className="rounded-full border border-line px-3 py-1 text-xs text-ink-2 hover:border-brand-line hover:bg-brand-soft/40">{e}</button>)}
        </div>
      </Panel>
      {busy && <Panel className="flex items-center gap-3 p-5 text-sm text-ink-3"><Loader2 className="size-4 animate-spin" /> Searching verified records…</Panel>}
      {!busy && ans && (
        <Panel>
          <div className="flex items-start gap-3 border-b border-line-soft p-5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ai-soft text-ai-ink"><Bot className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{asked}</p>
              <p className="text-xs text-ink-3">{ans.engine}</p>
            </div>
          </div>
          <div className="flex flex-col gap-4 p-5">
            {ans.matched.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-3">Interpreted as {ans.matched.map((m) => <Badge key={m.label} tone="ai"><Sparkles />{m.label}: {m.value}</Badge>)}</div>
            )}
            <div className="flex flex-col gap-2">{ans.answer.map((p, i) => <p key={i} className="leading-relaxed">{p}</p>)}</div>
            {ans.citations.length > 0 && (
              <div>
                <h3 className="font-sans text-sm font-semibold">Supporting records</h3>
                <ol className="mt-2 flex flex-col gap-1.5">
                  {ans.citations.map((c, i) => <li key={c.recordId} className="flex gap-2 text-sm"><span className="num text-ink-3">[{i + 1}]</span><Link to={`/library/${c.recordId}`} className="flex-1 hover:text-brand">{c.title}</Link><span className="shrink-0 text-xs text-ink-3">{c.country} · {c.year} · {c.design}</span></li>)}
                </ol>
              </div>
            )}
            {ans.related.length > 0 && (
              <div>
                <h3 className="font-sans text-sm font-semibold">Related records (not a direct match)</h3>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {ans.related.map((c) => <li key={c.recordId} className="flex gap-2 text-sm"><Link to={`/library/${c.recordId}`} className="flex-1 hover:text-brand">{c.title}</Link><span className="shrink-0 text-xs text-ink-3">{c.country} · {c.year}</span></li>)}
                </ul>
              </div>
            )}
            <div className="rounded-2xl bg-sunken p-4">
              <h3 className="font-sans text-sm font-semibold">Coverage limitations</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-ink-2">{ans.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
            </div>
          </div>
        </Panel>
      )}
      {!busy && !ans && <EmptyState icon={<Bot />} title="Ask a question to see how evidence-grounded answers would look" className="bg-white" />}
    </div>
  );
}

export function Reports() {
  const { can } = useStore();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') === 'assistant' && can('assistant.use') ? 'assistant' : 'builder';
  return (
    <Page>
      <PageHeader title="Reports & insights" description="Turn validated evidence into summaries, gap reports, inventories and briefs — and try the evidence assistant concept." />
      <Tabs value={tab} onValueChange={(v) => setSp(v === 'assistant' ? { tab: v } : {})}>
        <TabsList label="Reports" className="mb-3.5 rounded-t-panel bg-white px-3 no-print">
          <TabsTrigger value="builder"><FileText />Report builder</TabsTrigger>
          {can('assistant.use') && <TabsTrigger value="assistant"><Bot />Evidence assistant</TabsTrigger>}
        </TabsList>
        <TabsContent value="builder"><Builder /></TabsContent>
        {can('assistant.use') && <TabsContent value="assistant"><Assistant /></TabsContent>}
      </Tabs>
    </Page>
  );
}
