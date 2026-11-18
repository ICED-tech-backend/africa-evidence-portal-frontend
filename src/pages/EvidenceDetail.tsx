import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ExternalLink, Globe2, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '@/app/store';
import { Page } from '@/components/ui/page';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AiTag, Badge, HumanTag, StatusBadge } from '@/components/ui/badge';
import { EmptyState, Notice } from '@/components/ui/feedback';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DocumentPreview } from '@/components/evidence/DocumentPreview';
import { AuditTimeline } from '@/components/screening/AuditTimeline';
import { FIELD_DEFS } from '@/data/fields';
import { displayValues, norm, STATUS_META, submittedFor } from '@/domain/workflow';
import { cn, fmtDate } from '@/utils';

function Stepper({ status }: { status: keyof typeof STATUS_META }) {
  const steps = ['Ingested', 'AI extraction', 'Independent review', 'Adjudication', status === 'excluded' ? 'Excluded' : 'Verified'];
  const at = STATUS_META[status].stage;
  return (
    <ol className="flex flex-wrap gap-2" aria-label="Validation progress">
      {steps.map((s, i) => {
        const done = i + 1 < at || (i + 1 === at && (status === 'verified' || status === 'excluded'));
        const cur = i + 1 === at && !done;
        return (
          <li key={s} className={cn('flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold', done ? 'bg-ok-soft text-ok-ink' : cur ? 'bg-warn-soft text-warn-ink' : 'bg-sunken text-ink-3')}>
            {done ? <CheckCircle2 className="size-3.5" /> : <span className="num">{i + 1}</span>}{s}{cur && ' · current'}
          </li>
        );
      })}
    </ol>
  );
}

export function EvidenceDetail() {
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const { state, can, user } = useStore();
  const rec = state.records.find((r) => r.id === id);
  if (!rec) return <EmptyState title="Record not found" className="mt-6 bg-white" />;
  if (rec.status !== 'verified' && !can('library.view_internal')) {
    return <EmptyState icon={<Lock />} title="Not yet available" className="mt-6 bg-white">This record has not completed validation and is not published to evidence users.</EmptyState>;
  }
  const v = displayValues(rec);
  const entries = submittedFor(rec.id, state.assignments, state.decisions).sort((a, b) => a.assignment.slot.localeCompare(b.assignment.slot));
  const allIn = entries.length >= (rec.requiredReviews ?? 2);
  const adj = state.adjudications.find((a) => a.recordId === rec.id);
  const related = state.records.filter((r) => r.id !== rec.id && r.status === 'verified' && (displayValues(r).intervention === v.intervention || (displayValues(r).outcome === v.outcome && displayValues(r).country === v.country))).slice(0, 6);
  const tab = sp.get('tab') ?? 'overview';
  const internal = can('library.view_internal');

  return (
    <Page>
      <Button variant="ghost" size="sm" className="mb-2" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/library'))}><ArrowLeft /> Back</Button>
      <Panel className="mb-3.5 p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={rec.status} />
          <span className="num text-sm text-ink-3">{rec.id}</span>
          <Badge tone="outline">{rec.pubType}</Badge>
          <Badge tone="demo">Illustrative record</Badge>
        </div>
        <h1 className="mt-3 max-w-4xl text-2xl font-medium leading-snug sm:text-[28px]">{v.title}</h1>
        <p className="mt-2 text-sm text-ink-2">{v.authors} · {v.year} · {rec.language}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {can('transfer.use') && rec.status === 'verified' && <Button asChild variant="primary"><Link to={`/transferability?record=${rec.id}`}><Globe2 /> Check transferability</Link></Button>}
          {rec.doi && <Button asChild><a href={`https://doi.org/${rec.doi}`} target="_blank" rel="noreferrer" onClick={(e) => e.preventDefault()} title="Demo DOI — does not resolve"><ExternalLink /> DOI {rec.doi}</a></Button>}
          {can('gapmap.view') && <Button asChild variant="ghost"><Link to={`/gap-maps?row=${encodeURIComponent(v.intervention)}&col=${encodeURIComponent(v.outcome)}`}>Show on gap map</Link></Button>}
        </div>
      </Panel>

      <Tabs value={tab} onValueChange={(t) => setSp({ tab: t })}>
        <TabsList label="Record sections" className="mb-3.5 rounded-t-panel bg-white px-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="validation">Validation</TabsTrigger>
          <TabsTrigger value="related" count={related.length}>Related evidence</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-3.5 xl:grid-cols-2">
            <div className="flex flex-col gap-3.5">
              <Panel>
                <PanelHeader title="Abstract" />
                <PanelBody><p className="text-sm leading-relaxed text-ink-2">{rec.abstract}</p></PanelBody>
              </Panel>
              <Panel>
                <PanelHeader title="Classification" description={`Taxonomy ${rec.taxonomyVersion} (draft) · ${rec.final ? 'human-verified values' : 'AI suggestions — not verified'}`} />
                <PanelBody>
                  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    {FIELD_DEFS.filter((f) => f.group === 'Classification').map((f) => (
                      <div key={f.key}>
                        <dt className="text-xs font-semibold text-ink-3">{f.label}</dt>
                        <dd className="mt-0.5 flex flex-wrap items-center gap-2 text-sm">{v[f.key]}{rec.final ? <HumanTag /> : <AiTag />}</dd>
                      </div>
                    ))}
                  </dl>
                </PanelBody>
              </Panel>
              <Panel>
                <PanelHeader title="Source" />
                <PanelBody>
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-xs font-semibold text-ink-3">Evidence source</dt><dd>{rec.source === 'OpenAlex' ? `OpenAlex (${rec.sourceRef})` : 'Uploaded document'}</dd></div>
                    <div><dt className="text-xs font-semibold text-ink-3">Collection</dt><dd>{state.collections.find((c) => c.id === rec.collectionId)?.name}</dd></div>
                    <div><dt className="text-xs font-semibold text-ink-3">Added</dt><dd>{fmtDate(rec.createdAt)}{internal ? ` by ${user(rec.createdBy)?.name}` : ''}</dd></div>
                    <div><dt className="text-xs font-semibold text-ink-3">DOI</dt><dd>{rec.doi ?? '—'}</dd></div>
                  </dl>
                </PanelBody>
              </Panel>
            </div>
            <Panel className="flex min-h-[560px] flex-col p-3">
              <DocumentPreview record={rec} className="h-full flex-1" />
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="validation">
          <div className="grid gap-3.5 xl:grid-cols-3">
            <div className="flex flex-col gap-3.5 xl:col-span-2">
              <Panel>
                <PanelHeader title="Validation status" />
                <PanelBody className="flex flex-col gap-4">
                  <Stepper status={rec.status} />
                  {rec.status === 'verified' && (
                    <Notice tone="ok" title={adj ? 'Verified after adjudication' : `Verified by ${entries.length} independent reviewer${entries.length === 1 ? '' : 's'}`}>
                      {fmtDate(rec.verifiedAt)} · demonstration validation policy · taxonomy {rec.taxonomyVersion}{rec.qcSampled ? ' · selected for quality-control sampling' : ''}
                    </Notice>
                  )}
                  {rec.status === 'excluded' && <Notice tone="warn" title="Excluded">{rec.exclusionReason}</Notice>}
                  {rec.nonBlockingDiffs && rec.nonBlockingDiffs.length > 0 && <Notice tone="info">Non-blocking differences on {rec.nonBlockingDiffs.join(', ')} — Reviewer A’s value kept (open product decision).</Notice>}
                </PanelBody>
              </Panel>

              {can('review.view_comparison') && (
                <Panel>
                  <PanelHeader title="Reviewer comparison" description="Visible to authorised roles only, and only after all required reviews are submitted." />
                  <PanelBody>
                    {!allIn ? (
                      <EmptyState icon={<ShieldCheck />} title="Hidden until all reviews are submitted" className="py-6">{entries.length} of {rec.requiredReviews ?? 2} submitted. Showing decisions now would break review independence.</EmptyState>
                    ) : (
                      <div className="scroll-thin overflow-x-auto">
                        <table className="w-full min-w-[620px] text-sm">
                          <thead><tr className="text-left text-xs text-ink-3"><th className="py-2 pr-3">Field</th><th className="py-2 pr-3">AI</th>{entries.map((e) => <th key={e.assignment.id} className="py-2 pr-3">Reviewer {e.assignment.slot} · {user(e.assignment.reviewerId)?.name}</th>)}<th className="py-2">Final</th></tr></thead>
                          <tbody>
                            {FIELD_DEFS.map((f) => {
                              const d = new Set(entries.map((e) => norm(e.decision.fields[f.key]?.value))).size > 1;
                              return (
                                <tr key={f.key} className={cn('border-t border-line-soft', d && 'bg-alert-soft/40')}>
                                  <td className="py-2.5 pr-3 font-semibold">{f.label}{d && <span className="ml-1.5 text-xs font-semibold text-alert-ink">≠ differs</span>}</td>
                                  <td className="py-2.5 pr-3 text-ink-3">{rec.ai.fields[f.key].value || '—'}</td>
                                  {entries.map((e) => <td key={e.assignment.id} className="py-2.5 pr-3">{e.decision.fields[f.key]?.value ?? '—'} <span className="text-xs text-ink-3">{e.decision.fields[f.key]?.action === 'approve' ? '✓' : e.decision.fields[f.key]?.action === 'edit' ? '✎' : e.decision.fields[f.key]?.action === 'reject' ? '✗' : ''}</span></td>)}
                                  <td className="py-2.5">{rec.final?.[f.key] ?? '—'}</td>
                                </tr>
                              );
                            })}
                            <tr className="border-t border-line-soft">
                              <td className="py-2.5 pr-3 font-semibold">Eligibility</td><td />
                              {entries.map((e) => <td key={e.assignment.id} className="py-2.5 pr-3">{e.decision.eligibility}</td>)}
                              <td className="py-2.5">{rec.status === 'verified' ? 'include' : rec.status === 'excluded' ? 'exclude' : '—'}</td>
                            </tr>
                          </tbody>
                        </table>
                        <p className="mt-2 text-xs text-ink-3">✓ approved AI · ✎ edited · ✗ rejected</p>
                      </div>
                    )}
                    {adj && (
                      <div className="mt-4 rounded-2xl border border-alert-line bg-alert-soft/40 p-4 text-sm">
                        <p className="font-semibold">Adjudication · {user(adj.adjudicatorId)?.name} · {fmtDate(adj.decidedAt)}</p>
                        <p className="mt-1">{adj.rationale}</p>
                      </div>
                    )}
                  </PanelBody>
                </Panel>
              )}
            </div>
            <Panel>
              <PanelHeader title="Audit trail" description={internal ? undefined : 'Summary of validation events'} />
              <PanelBody><AuditTimeline events={state.audit.filter((e) => e.recordId === rec.id && (internal || ['verified', 'agreement', 'adjudication', 'ai_extraction', 'import', 'upload'].includes(e.action)))} /></PanelBody>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="related">
          <Panel>
            <PanelHeader title="Related verified evidence" description={`Same intervention (${v.intervention}), or same outcome in ${v.country}.`} />
            <PanelBody>
              {related.length === 0 ? <EmptyState title="No related verified records" /> : (
                <ul className="grid gap-2 md:grid-cols-2">
                  {related.map((r) => {
                    const rv = displayValues(r);
                    return (
                      <li key={r.id}>
                        <Link to={`/library/${r.id}`} className="block rounded-2xl border border-line-soft p-4 hover:border-brand-line">
                          <p className="line-clamp-2 font-semibold">{rv.title}</p>
                          <p className="mt-1 text-xs text-ink-3">{rv.country} · {rv.year} · {rv.studyDesign}</p>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </PanelBody>
          </Panel>
        </TabsContent>
      </Tabs>
    </Page>
  );
}
