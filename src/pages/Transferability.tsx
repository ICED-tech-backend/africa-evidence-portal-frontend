import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, CircleDashed, HelpCircle, Loader2, MinusCircle, Play } from 'lucide-react';
import { useStore } from '@/app/store';
import { services } from '@/services';
import { DEFAULT_COMPLEXITY, REGION, TARGETS } from '@/services/mock/transferability';
import { Page, PageHeader } from '@/components/ui/page';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Notice } from '@/components/ui/feedback';
import { Field, Segmented, Select } from '@/components/ui/form';
import { displayValues } from '@/domain/workflow';
import { MAP_ROWS } from '@/domain/selectors';
import { cn, fmtDateTime } from '@/utils';
import type { ContextAssumptions, TransferabilityResult } from '@/types';

const LEVELS = [{ value: '1', label: 'Low' }, { value: '2', label: 'Medium' }, { value: '3', label: 'High' }];
const ASSUMPTIONS: { key: keyof ContextAssumptions; label: string; help: string }[] = [
  { key: 'populationSimilarity', label: 'Population similarity', help: 'How similar is the target population to those studied?' },
  { key: 'deliveryCapacity', label: 'Local delivery capacity', help: 'Systems, staff and infrastructure to implement.' },
  { key: 'implementationComplexity', label: 'Implementation complexity', help: 'How hard the intervention is to deliver well.' },
  { key: 'costLevel', label: 'Cost relative to budget', help: 'Low = affordable within likely budgets.' },
  { key: 'policyPriority', label: 'Policy priority', help: 'Importance of the problem locally.' },
];

const RATING: Record<string, { icon: React.ReactNode; cls: string; label: string }> = {
  favourable: { icon: <CheckCircle2 className="size-4" />, cls: 'bg-ok-soft text-ok-ink', label: 'Favourable' },
  mixed: { icon: <MinusCircle className="size-4" />, cls: 'bg-warn-soft text-warn-ink', label: 'Mixed' },
  unfavourable: { icon: <AlertTriangle className="size-4" />, cls: 'bg-alert-soft text-alert-ink', label: 'Unfavourable' },
  unknown: { icon: <HelpCircle className="size-4" />, cls: 'bg-sunken text-ink-2', label: 'Unknown' },
};

export function Transferability() {
  const { state } = useStore();
  const [sp] = useSearchParams();
  const verified = useMemo(() => state.records.filter((r) => r.status === 'verified'), [state.records]);
  const preRec = sp.get('record');
  const preInt = sp.get('intervention');
  const [mode, setMode] = useState<'record' | 'intervention'>(preInt ? 'intervention' : 'record');
  const [recordId, setRecordId] = useState(preRec && verified.some((r) => r.id === preRec) ? preRec : verified[0]?.id ?? '');
  const [intervention, setIntervention] = useState(preInt ?? (preRec ? displayValues(verified.find((r) => r.id === preRec) ?? verified[0]).intervention : 'School feeding'));
  const [targetId, setTargetId] = useState('t-Tamale');
  const [A, setA] = useState<ContextAssumptions>({ populationSimilarity: 2, deliveryCapacity: 2, implementationComplexity: 2, costLevel: 2, policyPriority: 2 });
  const [res, setRes] = useState<TransferabilityResult | null>(null);
  const [busy, setBusy] = useState(false);

  const records = mode === 'record' ? verified.filter((r) => r.id === recordId) : verified.filter((r) => displayValues(r).intervention === intervention);
  const intv = mode === 'record' && records[0] ? displayValues(records[0]).intervention : intervention;
  const target = TARGETS.find((t) => t.id === targetId)!;

  useEffect(() => {
    setA((a) => ({ ...a, implementationComplexity: DEFAULT_COMPLEXITY[intv] ?? 2 }));
    setRes(null);
  }, [intv]);

  const run = async () => {
    setBusy(true);
    const r = await services.transferability.assess({ records, target, assumptions: A, intervention: intv });
    setRes(r);
    setBusy(false);
  };

  return (
    <Page>
      <PageHeader
        title="Transferability check"
        description="Explore whether evidence from one setting might apply in another. An exploratory Alpha feature: it structures the questions, separates evidence from assumptions, and explains its reasoning."
        actions={<Badge tone="demo">Exploratory · not a prediction</Badge>}
      />
      <Notice tone="prototype" className="mb-3.5" title="Not a validated model or policy recommendation">
        Results come from illustrative rules over mock records and the assumptions you enter. A future transferability model can replace this engine through the same interface.
      </Notice>
      <div className="grid gap-3.5 xl:grid-cols-5">
        <div className="flex flex-col gap-3.5 xl:col-span-2">
          <Panel>
            <PanelHeader title="1 · Source evidence" description="Verified records only" />
            <PanelBody className="flex flex-col gap-3">
              <Segmented label="Evidence selection" value={mode} onChange={(v) => { setMode(v); setRes(null); }} options={[{ value: 'record', label: 'One record' }, { value: 'intervention', label: 'An intervention' }]} />
              {mode === 'record' ? (
                <Field label="Evidence record" htmlFor="tr-rec">
                  <Select id="tr-rec" value={recordId} onChange={(e) => { setRecordId(e.target.value); setRes(null); }}>
                    {verified.map((r) => <option key={r.id} value={r.id}>{r.id} — {displayValues(r).title.slice(0, 70)}</option>)}
                  </Select>
                </Field>
              ) : (
                <Field label="Intervention" htmlFor="tr-int">
                  <Select id="tr-int" value={intervention} onChange={(e) => { setIntervention(e.target.value); setRes(null); }}>
                    {MAP_ROWS.map((i) => <option key={i}>{i}</option>)}
                  </Select>
                </Field>
              )}
              <ul className="flex flex-col gap-1.5 rounded-2xl bg-sunken p-3 text-sm">
                {records.length === 0 && <li className="text-ink-3">No verified records for this selection.</li>}
                {records.slice(0, 6).map((r) => {
                  const v = displayValues(r);
                  return <li key={r.id} className="flex gap-2"><Link to={`/library/${r.id}`} className="line-clamp-1 flex-1 hover:text-brand">{v.title}</Link><span className="shrink-0 text-xs text-ink-3">{v.country} · {v.studyDesign}</span></li>;
                })}
                {records.length > 6 && <li className="text-xs text-ink-3">+{records.length - 6} more</li>}
              </ul>
            </PanelBody>
          </Panel>
          <Panel>
            <PanelHeader title="2 · Target context" />
            <PanelBody>
              <Field label="Country or city" htmlFor="tr-t" hint={`Region: ${REGION[target.country] ?? '—'}`}>
                <Select id="tr-t" value={targetId} onChange={(e) => { setTargetId(e.target.value); setRes(null); }}>
                  <optgroup label="Cities">{TARGETS.filter((t) => t.kind === 'city').map((t) => <option key={t.id} value={t.id}>{t.name}, {t.country}</option>)}</optgroup>
                  <optgroup label="Countries">{TARGETS.filter((t) => t.kind === 'country').map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>
                </Select>
              </Field>
            </PanelBody>
          </Panel>
          <Panel>
            <PanelHeader title="3 · Your context assumptions" description="These are judgements, not data. Replace with local evidence and expert input." />
            <PanelBody className="flex flex-col gap-4">
              {ASSUMPTIONS.map((a) => (
                <div key={a.key}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2"><span className="text-sm font-semibold">{a.label}</span><span className="text-xs text-ink-3">{a.help}</span></div>
                  <Segmented size="sm" label={a.label} value={String(A[a.key])} onChange={(v) => { setA({ ...A, [a.key]: +v as 1 | 2 | 3 }); setRes(null); }} options={LEVELS} />
                </div>
              ))}
              <Button variant="primary" onClick={run} disabled={busy || records.length === 0}>{busy ? <Loader2 className="animate-spin" /> : <Play />} Run illustrative assessment</Button>
            </PanelBody>
          </Panel>
        </div>

        <div className="xl:col-span-3">
          {!res ? (
            <Panel className="flex h-full min-h-[320px] flex-col items-center justify-center gap-2 p-8 text-center">
              <CircleDashed className="size-8 text-ink-3" />
              <p className="font-semibold">Set up the check and run it</p>
              <p className="max-w-sm text-sm text-ink-3">The result explains each dimension and shows whether it rests on source evidence, your assumptions, or both.</p>
            </Panel>
          ) : (
            <Panel>
              <div className="flex flex-wrap items-start gap-3 border-b border-line-soft p-5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-3">Illustrative assessment</p>
                  <h2 className="text-xl font-medium leading-snug">{intv} → {res.target.name}{res.target.kind === 'city' ? `, ${res.target.country}` : ''}</h2>
                  <p className="mt-1 text-xs text-ink-3">{res.engine} · {fmtDateTime(res.generatedAt)}</p>
                </div>
                <div className={cn('rounded-2xl px-4 py-2 text-center', res.overall === 'higher' ? 'bg-ok-soft text-ok-ink' : res.overall === 'lower' ? 'bg-alert-soft text-alert-ink' : res.overall === 'insufficient' ? 'bg-sunken text-ink-2' : 'bg-warn-soft text-warn-ink')}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider">Contextual fit signal</p>
                  <p className="font-display text-lg font-medium capitalize">{res.overall}</p>
                </div>
              </div>
              <div className="grid gap-3 border-b border-line-soft p-5 md:grid-cols-2">
                <div className="rounded-2xl border border-brand-line bg-brand-soft/40 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-ink">Source evidence</p>
                  <ul className="mt-2 space-y-1 text-sm">
                    <li>{records.length} verified record{records.length === 1 ? '' : 's'}</li>
                    <li>Countries: {[...new Set(records.map((r) => displayValues(r).country))].join(', ')}</li>
                    <li>Designs: {[...new Set(records.map((r) => displayValues(r).studyDesign))].join(', ')}</li>
                    <li>Populations: {[...new Set(records.map((r) => displayValues(r).population))].join(', ')}</li>
                  </ul>
                </div>
                <div className="rounded-2xl border border-dashed border-warn bg-warn-soft/40 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-warn-ink">Target-context assumptions (yours)</p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {ASSUMPTIONS.map((a) => <li key={a.key}>{a.label}: <strong>{LEVELS[A[a.key] - 1].label}</strong></li>)}
                  </ul>
                </div>
              </div>
              <ul className="flex flex-col divide-y divide-line-soft px-5">
                {res.dimensions.map((d) => (
                  <li key={d.dimension} className="flex flex-col gap-2 py-4 sm:flex-row sm:gap-4">
                    <div className="w-48 shrink-0">
                      <p className="font-semibold">{d.label}</p>
                      <span className={cn('mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold', RATING[d.rating].cls)}>{RATING[d.rating].icon}{RATING[d.rating].label}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-ink-2">{d.rationale}</p>
                      <Badge tone={d.basis === 'source evidence' ? 'brand' : d.basis === 'target assumption' ? 'warn' : 'outline'} className="mt-1.5">Basis: {d.basis}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="border-t border-line-soft p-5">
                <h3 className="font-sans text-sm font-semibold">Limitations</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-2">{res.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </Page>
  );
}
