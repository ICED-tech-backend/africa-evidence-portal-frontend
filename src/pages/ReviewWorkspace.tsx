import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, EyeOff, Flag, Lock, Pencil, Save, Send, X } from 'lucide-react';
import { useStore } from '@/app/store';
import { Panel } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AiTag, Badge, StatusBadge } from '@/components/ui/badge';
import { Confidence, EmptyState, Notice, useToast } from '@/components/ui/feedback';
import { Input, Segmented, Select, Textarea } from '@/components/ui/form';
import { Dialog } from '@/components/ui/dialog';
import { DocumentPreview } from '@/components/evidence/DocumentPreview';
import { FIELD_DEFS, FIELD_LABEL } from '@/data/fields';
import { selectableTerms } from '@/data/taxonomy';
import { decisionCompleteness, workingValues } from '@/domain/workflow';
import { cn, fmtDate } from '@/utils';
import type { Eligibility, FieldAction, FieldDecision, FieldKey, ReviewDecision } from '@/types';

const EXCLUSION_REASONS = ['Not an intervention evaluation', 'Outside geographic scope', 'No primary data (commentary/review)', 'Conference abstract only', 'Duplicate record', 'Other'];

export function ReviewWorkspace() {
  const { assignmentId } = useParams();
  const { state, me, actions } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const a = state.assignments.find((x) => x.id === assignmentId);
  const rec = a && state.records.find((r) => r.id === a.recordId);
  const saved = state.decisions.find((d) => d.assignmentId === assignmentId);
  const started = useRef(Date.now());

  const [fields, setFields] = useState<Partial<Record<FieldKey, FieldDecision>>>(saved?.fields ?? {});
  const [eligibility, setEligibility] = useState<Eligibility | null>(saved?.eligibility ?? null);
  const [reason, setReason] = useState(saved?.exclusionReason ?? '');
  const [notes, setNotes] = useState(saved?.notes ?? '');
  const [editing, setEditing] = useState<FieldKey | null>(null);
  const [pane, setPane] = useState<'doc' | 'form'>('form');
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    started.current = Date.now();
  }, [assignmentId]);

  const suggested = useMemo(() => (rec ? workingValues(rec) : null), [rec]);
  if (!a || !rec || !suggested) return <EmptyState title="Assignment not found" className="mt-6 bg-white" />;
  if (a.reviewerId !== me.id) {
    return (
      <EmptyState icon={<Lock />} title="This review belongs to another reviewer" className="mt-6 bg-white">
        Reviews are independent: only the assigned reviewer can open this workspace.
      </EmptyState>
    );
  }
  const locked = a.status === 'submitted' || rec.status !== 'in_review';
  const flag = state.policy.aiConfidenceFlag;
  const decision: ReviewDecision = {
    assignmentId: a.id, recordId: rec.id, reviewerId: me.id, fields, eligibility, exclusionReason: eligibility === 'exclude' ? reason : undefined, notes,
    savedAt: '', secondsSpent: (saved?.secondsSpent ?? 0) + Math.round((Date.now() - started.current) / 1000),
  };
  const comp = decisionCompleteness(decision);
  const decidedCount = FIELD_DEFS.filter((f) => fields[f.key]).length;

  const setField = (k: FieldKey, action: FieldAction, value?: string) => {
    setFields((fs) => ({ ...fs, [k]: { action, value: value ?? (action === 'approve' ? suggested[k] : action === 'reject' ? 'Not reported' : suggested[k]) } }));
  };

  const approveAllHigh = () => {
    const next = { ...fields };
    FIELD_DEFS.forEach((f) => {
      if (!next[f.key] && rec.ai.fields[f.key].confidence >= 0.85) next[f.key] = { action: 'approve', value: suggested[f.key] };
    });
    setFields(next);
  };

  const others = state.assignments.filter((x) => x.recordId === rec.id && x.id !== a.id);

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="ghost" size="sm"><Link to="/screening"><ArrowLeft /> My reviews</Link></Button>
        <span className="num text-sm text-ink-3">{rec.id}</span>
        <Badge tone="brand">You are reviewer {a.slot}</Badge>
        <StatusBadge status={rec.status} />
        {a.dueDate && <Badge tone={new Date(a.dueDate) < new Date() ? 'alert' : 'neutral'}>Due {fmtDate(a.dueDate)}</Badge>}
        <div className="ml-auto xl:hidden">
          <Segmented label="Workspace pane" value={pane} onChange={setPane} options={[{ value: 'doc', label: 'Document' }, { value: 'form', label: 'Coding form' }]} />
        </div>
      </div>
      <Notice tone="info" className="py-2.5">
        <span className="inline-flex items-center gap-1.5 font-semibold"><EyeOff className="size-4" /> Independent review.</span>{' '}
        {others.length} other reviewer{others.length === 1 ? '' : 's'} assigned. Their decisions are hidden until everyone has submitted; you’ll only see the outcome.
      </Notice>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <Panel className={cn('flex h-[calc(100vh-230px)] min-h-[520px] flex-col p-3 xl:sticky xl:top-3', pane === 'doc' ? 'flex' : 'hidden xl:flex')}>
          <DocumentPreview record={rec} className="h-full flex-1" />
        </Panel>

        <Panel className={cn('flex-col', pane === 'form' ? 'flex' : 'hidden xl:flex')}>
          <div className="flex flex-col items-start gap-2 border-b border-line-soft px-5 py-4 sm:flex-row sm:items-center sm:gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-medium leading-snug">Structured coding form</h1>
              <p className="text-xs text-ink-3">Approve, edit or reject each suggestion · taxonomy {rec.taxonomyVersion} · <span className="num">{decidedCount}/{FIELD_DEFS.length}</span> fields decided</p>
            </div>
            {!locked && <Button size="sm" variant="ghost" onClick={approveAllHigh}><Check /> Approve all ≥85% confidence</Button>}
          </div>

          {locked && (
            <Notice tone={rec.status === 'verified' ? 'ok' : 'info'} className="mx-5 mt-4">
              {a.status === 'submitted' ? 'You submitted this review. ' : 'This record is no longer open for review. '}
              Outcome so far: <strong>{rec.status === 'in_review' ? 'waiting for the other independent review' : rec.status === 'awaiting_adjudication' ? 'reviewers disagreed — sent to adjudication' : rec.status === 'verified' ? 'verified' : rec.status === 'excluded' ? 'excluded' : rec.status}</strong>.
            </Notice>
          )}

          <ul className="flex flex-col divide-y divide-line-soft px-5">
            {FIELD_DEFS.map((f) => {
              const ai = rec.ai.fields[f.key];
              const d = fields[f.key];
              const low = ai.confidence < flag;
              const opts = f.taxonomy ? selectableTerms(state.taxonomy, f.taxonomy) : [];
              const corrected = rec.curatorEdits[f.key] !== undefined;
              return (
                <li key={f.key} className={cn('py-4', low && !d && 'relative')}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-ink-3">{f.label}</span>
                    {f.taxonomy && <Badge tone="outline" className="px-2 text-[10px]">taxonomy</Badge>}
                    {low && <Badge tone="alert" className="px-2"><Flag />Low confidence</Badge>}
                    <span className="ml-auto"><Confidence value={ai.confidence} flagBelow={flag} /></span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={cn('rounded-xl px-3 py-2 text-sm', !d ? 'ai-dashed bg-ai-soft/40' : d.action === 'approve' ? 'bg-ok-soft text-ok-ink' : 'bg-sunken text-ink-3 line-through')}>
                      {suggested[f.key] || <em>Not detected</em>}
                    </span>
                    {corrected ? <Badge tone="brand" className="px-2"><Pencil />Curator-corrected</Badge> : <AiTag />}
                  </div>

                  {editing === f.key && !locked ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {f.taxonomy ? (
                        <Select aria-label={`Your value for ${f.label}`} value={d?.value ?? suggested[f.key]} onChange={(e) => setField(f.key, 'edit', e.target.value)} className="max-w-sm">
                          {!opts.includes(d?.value ?? suggested[f.key]) && <option>{d?.value ?? suggested[f.key]}</option>}
                          {opts.map((o) => <option key={o}>{o}</option>)}
                        </Select>
                      ) : (
                        <Input aria-label={`Your value for ${f.label}`} value={d?.value ?? suggested[f.key]} onChange={(e) => setField(f.key, 'edit', e.target.value)} className="max-w-xl" />
                      )}
                      <Button size="sm" className="h-10" onClick={() => { if (!fields[f.key]) setField(f.key, 'edit'); setEditing(null); }}>Done</Button>
                    </div>
                  ) : d && d.action !== 'approve' ? (
                    <p className="mt-2 text-sm">
                      <span className="font-semibold">{d.action === 'edit' ? 'Your value:' : 'Rejected →'}</span> {d.value}
                    </p>
                  ) : null}

                  {!locked && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label={`Decision for ${f.label}`}>
                      <Button size="sm" aria-pressed={d?.action === 'approve'} className={cn(d?.action === 'approve' && 'border-ok-line bg-ok-soft text-ok-ink hover:bg-ok-soft')} onClick={() => { setField(f.key, 'approve'); setEditing(null); }}><Check /> Approve</Button>
                      <Button size="sm" aria-pressed={d?.action === 'edit'} className={cn(d?.action === 'edit' && 'border-brand-line bg-brand-soft text-brand-ink hover:bg-brand-soft')} onClick={() => { setField(f.key, 'edit', d?.value ?? suggested[f.key]); setEditing(f.key); }}><Pencil /> Edit</Button>
                      <Button size="sm" aria-pressed={d?.action === 'reject'} className={cn(d?.action === 'reject' && 'border-bad-line bg-bad-soft text-bad-ink hover:bg-bad-soft')} onClick={() => { setField(f.key, 'reject'); setEditing(null); }}><X /> Reject (not reported)</Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-4 border-t border-line-soft px-5 py-5">
            <fieldset disabled={locked}>
              <legend className="text-xs font-semibold uppercase tracking-wider text-ink-3">Eligibility for the evidence base</legend>
              <div className="mt-2">
                <Segmented label="Eligibility" value={eligibility ?? ('' as Eligibility)} onChange={(v) => setEligibility(v)} options={[{ value: 'include', label: 'Include' }, { value: 'exclude', label: 'Exclude' }]} />
              </div>
              {eligibility === 'exclude' && (
                <Select aria-label="Exclusion reason" className="mt-2 max-w-sm" value={reason} onChange={(e) => setReason(e.target.value)}>
                  <option value="">Choose a reason…</option>
                  {EXCLUSION_REASONS.map((r) => <option key={r}>{r}</option>)}
                </Select>
              )}
            </fieldset>
            <div>
              <label htmlFor="notes" className="text-xs font-semibold uppercase tracking-wider text-ink-3">Reviewer notes</label>
              <Textarea id="notes" disabled={locked} className="mt-2" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Justify edits, note uncertainties for the adjudicator…" />
            </div>
            {!locked && (
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => { actions.saveDecision(decision, false); toast('Draft saved.', 'info'); }}><Save /> Save draft</Button>
                <Button variant="primary" disabled={!comp.complete} onClick={() => setConfirm(true)}><Send /> Submit review</Button>
                {!comp.complete && <span className="text-xs text-ink-3">To submit: {comp.missing.slice(0, 3).map((m) => FIELD_LABEL[m as FieldKey] ?? m).join(', ')}{comp.missing.length > 3 ? ` +${comp.missing.length - 3} more` : ''}</span>}
              </div>
            )}
          </div>
        </Panel>
      </div>

      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Submit independent review?"
        description="Submitted reviews can’t be changed. The system compares all reviews once every required reviewer has submitted."
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>Back</Button>
            <Button
              variant="primary"
              onClick={() => {
                actions.saveDecision(decision, true);
                setConfirm(false);
                toast('Review submitted. You’ll see the outcome once the comparison runs.');
                nav('/screening');
              }}
            >
              <Send /> Submit
            </Button>
          </>
        }
      >
        <ul className="flex flex-col gap-1 text-sm">
          <li><strong>Eligibility:</strong> {eligibility}{eligibility === 'exclude' ? ` — ${reason}` : ''}</li>
          <li><strong>Approved:</strong> {Object.values(fields).filter((x) => x?.action === 'approve').length} · <strong>Edited:</strong> {Object.values(fields).filter((x) => x?.action === 'edit').length} · <strong>Rejected:</strong> {Object.values(fields).filter((x) => x?.action === 'reject').length}</li>
        </ul>
      </Dialog>
    </div>
  );
}
