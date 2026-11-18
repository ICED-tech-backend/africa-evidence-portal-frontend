import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Equal, FileText, Gavel, Lock } from 'lucide-react';
import { useStore } from '@/app/store';
import { Page, PageHeader } from '@/components/ui/page';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AiTag, Badge, StatusBadge } from '@/components/ui/badge';
import { Confidence, EmptyState, Notice, useToast } from '@/components/ui/feedback';
import { Checkbox, Input, Segmented, Select, Textarea } from '@/components/ui/form';
import { Dialog } from '@/components/ui/dialog';
import { DocumentPreview } from '@/components/evidence/DocumentPreview';
import { AuditTimeline } from '@/components/screening/AuditTimeline';
import { FIELD_DEFS } from '@/data/fields';
import { selectableTerms } from '@/data/taxonomy';
import { canAdjudicate, norm, submittedFor, workingValues } from '@/domain/workflow';
import { cn } from '@/utils';
import type { Eligibility, FieldKey, ResolutionSource } from '@/types';

export function AdjudicationWorkspace() {
  const { id } = useParams();
  const { state, me, actions, user } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const rec = state.records.find((r) => r.id === id);
  const entries = useMemo(() => (rec ? submittedFor(rec.id, state.assignments, state.decisions).sort((a, b) => a.assignment.slot.localeCompare(b.assignment.slot)) : []), [rec, state.assignments, state.decisions]);
  const ai = rec ? workingValues(rec) : null;

  const initial = useMemo(() => {
    const o = {} as Record<FieldKey, { value: string; source: ResolutionSource }>;
    if (!ai) return o;
    FIELD_DEFS.forEach((f) => {
      const vals = entries.map((e) => e.decision.fields[f.key]?.value ?? '');
      const agree = new Set(vals.map(norm)).size <= 1;
      o[f.key] = agree && vals.length ? { value: vals[0], source: 'A' } : { value: '', source: 'custom' };
    });
    return o;
  }, [entries, ai]);
  const [choice, setChoice] = useState(initial);
  const [elig, setElig] = useState<Eligibility | ''>(() => {
    const e = entries.map((x) => x.decision.eligibility);
    return new Set(e).size === 1 && e[0] ? e[0] : '';
  });
  const [rationale, setRationale] = useState('');
  const [showAgree, setShowAgree] = useState(false);
  const [showDoc, setShowDoc] = useState(false);
  const [confirm, setConfirm] = useState(false);

  if (!rec || !ai) return <EmptyState title="Record not found" className="mt-6 bg-white" />;
  const allowed = canAdjudicate(me.id, rec.id, state.assignments, state.policy);
  if (!allowed.ok) return <EmptyState icon={<Lock />} title="Conflict of interest" className="mt-6 bg-white">{allowed.reason}</EmptyState>;
  if (rec.status !== 'awaiting_adjudication') {
    return (
      <Page>
        <EmptyState title="Nothing to adjudicate" className="mt-6 bg-white" action={<Button asChild size="sm"><Link to={`/library/${rec.id}?tab=validation`}>View record</Link></Button>}>
          {rec.id} is <StatusBadge status={rec.status} />.
        </EmptyState>
      </Page>
    );
  }

  const differs = (k: FieldKey) => new Set(entries.map((e) => norm(e.decision.fields[k]?.value))).size > 1;
  const eligDiff = new Set(entries.map((e) => e.decision.eligibility)).size > 1;
  const diffFields = FIELD_DEFS.filter((f) => differs(f.key));
  const unresolved = elig === 'include' ? diffFields.filter((f) => !choice[f.key]?.value.trim()) : [];
  const ready = !!elig && rationale.trim().length >= 10 && unresolved.length === 0;

  const pick = (k: FieldKey, source: ResolutionSource, value: string) => setChoice((c) => ({ ...c, [k]: { source, value } }));

  return (
    <Page>
      <Button asChild variant="ghost" size="sm" className="mb-2"><Link to="/screening?tab=adjudication"><ArrowLeft /> Adjudication queue</Link></Button>
      <PageHeader
        eyebrow={<span className="num">{rec.id} · adjudication</span>}
        title={ai.title}
        description={`${diffFields.length + (eligDiff ? 1 : 0)} disagreement${diffFields.length + (eligDiff ? 1 : 0) === 1 ? '' : 's'} between ${entries.length} independent reviews. Pick the final value for each disputed field and record your reasoning.`}
        actions={<Button onClick={() => setShowDoc(true)}><FileText /> Original document</Button>}
      />

      <div className="grid gap-3.5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader
            title="Decision comparison"
            description="Rows marked “Differs” need your decision. Agreeing fields are carried into the final record."
            actions={<Checkbox checked={showAgree} onChange={(e) => setShowAgree(e.target.checked)} label="Show agreeing fields" />}
          />
          <PanelBody>
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-ink-3">
                    <th className="w-36 py-2 pr-3 font-semibold">Field</th>
                    <th className="py-2 pr-3 font-semibold"><span className="inline-flex items-center gap-1">AI suggestion <AiTag /></span></th>
                    {entries.map((e) => <th key={e.assignment.id} className="py-2 pr-3 font-semibold">Reviewer {e.assignment.slot} · {user(e.assignment.reviewerId)?.name}</th>)}
                    <th className="min-w-[210px] py-2 font-semibold">Final decision</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className={cn('border-t border-line-soft', eligDiff && 'bg-alert-soft/40')}>
                    <td className="py-3 pr-3 align-top">
                      <div className="font-semibold">Eligibility</div>
                      {eligDiff ? <Badge tone="alert" className="mt-1"><AlertTriangle />Differs</Badge> : <Badge tone="ok" className="mt-1"><Equal />Agree</Badge>}
                    </td>
                    <td className="py-3 pr-3 align-top text-ink-3">—</td>
                    {entries.map((e) => (
                      <td key={e.assignment.id} className="py-3 pr-3 align-top">
                        <span className={cn('font-semibold', e.decision.eligibility === 'exclude' ? 'text-bad-ink' : 'text-ok-ink')}>{e.decision.eligibility === 'exclude' ? '✗ Exclude' : '✓ Include'}</span>
                        {e.decision.exclusionReason && <p className="text-xs text-ink-3">{e.decision.exclusionReason}</p>}
                      </td>
                    ))}
                    <td className="py-3 align-top">
                      <Segmented label="Final eligibility" size="sm" value={elig as Eligibility} onChange={(v) => setElig(v)} options={[{ value: 'include', label: 'Include' }, { value: 'exclude', label: 'Exclude' }]} />
                    </td>
                  </tr>
                  {FIELD_DEFS.filter((f) => showAgree || differs(f.key)).map((f) => {
                    const d = differs(f.key);
                    const opts = f.taxonomy ? selectableTerms(state.taxonomy, f.taxonomy) : [];
                    const c = choice[f.key];
                    const disabled = elig === 'exclude';
                    return (
                      <tr key={f.key} className={cn('border-t border-line-soft', d && 'bg-alert-soft/40')}>
                        <td className="py-3 pr-3 align-top">
                          <div className="font-semibold">{f.label}</div>
                          {d ? <Badge tone="alert" className="mt-1"><AlertTriangle />Differs</Badge> : <Badge tone="ok" className="mt-1"><Equal />Agree</Badge>}
                        </td>
                        <td className="py-3 pr-3 align-top">
                          <button type="button" disabled={!d || disabled} onClick={() => pick(f.key, 'AI', ai[f.key])} className={cn('w-full rounded-xl border p-2 text-left disabled:cursor-default', c.source === 'AI' && d ? 'border-brand bg-brand-soft' : 'border-transparent hover:border-line')} aria-pressed={c.source === 'AI'}>
                            <span className="block">{ai[f.key] || <em className="text-ink-3">—</em>}</span>
                            <Confidence value={rec.ai.fields[f.key].confidence} flagBelow={state.policy.aiConfidenceFlag} compact />
                          </button>
                        </td>
                        {entries.map((e) => {
                          const fd = e.decision.fields[f.key];
                          const slot = e.assignment.slot as ResolutionSource;
                          return (
                            <td key={e.assignment.id} className="py-3 pr-3 align-top">
                              <button type="button" disabled={!d || disabled || !fd} onClick={() => fd && pick(f.key, slot, fd.value)} className={cn('w-full rounded-xl border p-2 text-left disabled:cursor-default', c.source === slot && d ? 'border-brand bg-brand-soft' : 'border-transparent hover:border-line')} aria-pressed={c.source === slot}>
                                <span className="block">{fd?.value || <em className="text-ink-3">—</em>}</span>
                                <span className="text-xs text-ink-3">{fd?.action === 'approve' ? 'approved AI' : fd?.action === 'edit' ? 'edited' : fd?.action === 'reject' ? 'rejected AI' : ''}</span>
                              </button>
                            </td>
                          );
                        })}
                        <td className="py-3 align-top">
                          {d ? (
                            f.taxonomy ? (
                              <Select aria-label={`Final ${f.label}`} disabled={disabled} value={c.value} onChange={(e) => pick(f.key, 'custom', e.target.value)} className={cn(!c.value && !disabled && 'border-alert')}>
                                <option value="">Choose…</option>
                                {[...new Set([...opts, ...entries.map((e) => e.decision.fields[f.key]?.value ?? '').filter(Boolean)])].map((o) => <option key={o}>{o}</option>)}
                              </Select>
                            ) : (
                              <Input aria-label={`Final ${f.label}`} disabled={disabled} value={c.value} onChange={(e) => pick(f.key, 'custom', e.target.value)} />
                            )
                          ) : (
                            <span>{c.value}</span>
                          )}
                          {d && c.value && <p className="mt-1 text-xs text-ink-3">Source: {c.source === 'custom' ? 'adjudicator' : c.source === 'AI' ? 'AI suggestion' : `Reviewer ${c.source}`}</p>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </PanelBody>
        </Panel>

        <div className="flex flex-col gap-3.5">
          <Panel>
            <PanelHeader title="Reviewer notes" />
            <PanelBody className="flex flex-col gap-2">
              {entries.map((e) => (
                <div key={e.assignment.id} className="rounded-xl bg-sunken p-3 text-sm">
                  <p className="text-xs font-semibold text-ink-3">Reviewer {e.assignment.slot}</p>
                  <p className="mt-0.5">{e.decision.notes || <em className="text-ink-3">No notes</em>}</p>
                </div>
              ))}
              {rec.domainNotes.map((n, i) => (
                <div key={i} className="rounded-xl border border-ai-line bg-ai-soft/50 p-3 text-sm">
                  <p className="text-xs font-semibold text-ai-ink">Subject matter expert · {user(n.userId)?.name}</p>
                  <p className="mt-0.5">{n.text}</p>
                </div>
              ))}
            </PanelBody>
          </Panel>
          <Panel>
            <PanelHeader title="Resolution" />
            <PanelBody className="flex flex-col gap-3">
              <label htmlFor="rat" className="text-xs font-semibold text-ink-2">Reason for resolution (required, logged in the audit trail)</label>
              <Textarea id="rat" value={rationale} onChange={(e) => setRationale(e.target.value)} placeholder="e.g. Methods section confirms cluster randomisation with 6 districts; coded as RCT per taxonomy definition." />
              {unresolved.length > 0 && <p className="text-xs text-alert-ink">Choose a final value for: {unresolved.map((f) => f.label).join(', ')}</p>}
              <Button variant="primary" disabled={!ready} onClick={() => setConfirm(true)}><Gavel /> Record final decision</Button>
              <Notice tone="info">The final decision verifies (or excludes) the record. It will then {elig === 'exclude' ? 'be excluded from' : 'appear in'} the library and gap map.</Notice>
            </PanelBody>
          </Panel>
          <Panel>
            <PanelHeader title="Audit trail" />
            <PanelBody><AuditTimeline events={state.audit.filter((e) => e.recordId === rec.id).slice(0, 8)} /></PanelBody>
          </Panel>
        </div>
      </div>

      <Dialog open={showDoc} onOpenChange={setShowDoc} side title="Original document" description={rec.id}>
        <DocumentPreview record={rec} className="h-[75vh]" />
      </Dialog>

      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Record final decision?"
        description="This closes adjudication for the record."
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>Back</Button>
            <Button
              variant="primary"
              onClick={() => {
                actions.adjudicate({ recordId: rec.id, fields: choice, eligibility: elig as Eligibility, rationale: rationale.trim() });
                setConfirm(false);
                toast(<>{rec.id} {elig === 'exclude' ? 'excluded' : 'verified'} after adjudication.</>);
                nav(elig === 'exclude' ? '/screening?tab=adjudication' : `/library/${rec.id}?tab=validation`);
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-sm">Final eligibility: <strong>{elig}</strong></p>
        {elig === 'include' && (
          <ul className="mt-2 text-sm">
            {diffFields.map((f) => <li key={f.key}>{f.label}: <strong>{choice[f.key].value}</strong></li>)}
          </ul>
        )}
      </Dialog>
    </Page>
  );
}
