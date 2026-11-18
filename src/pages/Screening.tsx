import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarClock, CheckCircle2, ClipboardList, GitMerge, Lock, MessageSquarePlus, UserPlus, Users } from 'lucide-react';
import { useStore } from '@/app/store';
import { useMyTasks } from '@/hooks/useMyTasks';
import { Page, PageHeader } from '@/components/ui/page';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Avatar, EmptyState, Notice, useToast } from '@/components/ui/feedback';
import { Select, Textarea } from '@/components/ui/form';
import { Dialog } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, Td, Th, Tr } from '@/components/ui/table';
import { AssignDialog } from '@/components/screening/AssignDialog';
import { canAdjudicate, disagreementsFor, displayValues, suggestedReviewers } from '@/domain/workflow';
import { FIELD_LABEL } from '@/data/fields';
import { fmtDate } from '@/utils';
import type { EvidenceRecord, FieldKey } from '@/types';

function MyReviews() {
  const { state, me } = useStore();
  const mine = state.assignments.filter((a) => a.reviewerId === me.id);
  const open = mine.filter((a) => a.status !== 'submitted' && state.records.find((r) => r.id === a.recordId)?.status === 'in_review');
  const done = mine.filter((a) => a.status === 'submitted').sort((a, b) => b.assignedAt.localeCompare(a.assignedAt));
  const row = (aId: string, rec: EvidenceRecord, right: React.ReactNode, sub: React.ReactNode) => (
    <li key={aId}>
      <Link to={`/screening/review/${aId}`} className="flex flex-col gap-2 rounded-2xl border border-line-soft bg-white p-4 hover:border-brand-line hover:shadow-lift sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-semibold">{displayValues(rec).title}</p>
          <p className="mt-0.5 text-xs text-ink-3">{sub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">{right}</div>
      </Link>
    </li>
  );
  return (
    <div className="grid gap-3.5 xl:grid-cols-2">
      <Panel>
        <PanelHeader title="To review" description="Sorted by deadline" />
        <PanelBody>
          {open.length === 0 ? <EmptyState icon={<CheckCircle2 />} title="You’re all caught up" /> : (
            <ul className="flex flex-col gap-2">
              {[...open].sort((a, b) => (a.dueDate ?? 'z').localeCompare(b.dueDate ?? 'z')).map((a) => {
                const r = state.records.find((x) => x.id === a.recordId)!;
                const late = a.dueDate && new Date(a.dueDate) < new Date();
                return row(a.id, r, <>
                  {a.status === 'draft' && <Badge tone="outline">Draft</Badge>}
                  {a.dueDate && <Badge tone={late ? 'alert' : 'neutral'}><CalendarClock />{late ? 'Overdue' : fmtDate(a.dueDate)}</Badge>}
                  <ArrowRight className="size-4 text-ink-3" />
                </>, <><span className="num">{r.id}</span> · {displayValues(r).country} · {displayValues(r).sector} · reviewer {a.slot}</>);
              })}
            </ul>
          )}
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Submitted" description="You see the outcome only — not other reviewers’ decisions." />
        <PanelBody>
          {done.length === 0 ? <EmptyState title="No submitted reviews yet" /> : (
            <ul className="flex flex-col gap-2">
              {done.slice(0, 12).map((a) => {
                const r = state.records.find((x) => x.id === a.recordId)!;
                return row(a.id, r, <StatusBadge status={r.status} />, <><span className="num">{r.id}</span> · submitted {fmtDate(state.decisions.find((d) => d.assignmentId === a.id)?.submittedAt)}</>);
              })}
            </ul>
          )}
        </PanelBody>
      </Panel>
    </div>
  );
}

function AssignQueue() {
  const { state, user } = useStore();
  const [rec, setRec] = useState<EvidenceRecord | null>(null);
  const waiting = state.records.filter((r) => r.status === 'extracted' || r.status === 'needs_info');
  return (
    <Panel>
      <PanelHeader title="Awaiting reviewer assignment" description="Records with AI suggestions ready. Assign independent reviewers per the validation policy." />
      <PanelBody>
        {waiting.length === 0 ? <EmptyState icon={<Users />} title="Nothing waiting for assignment" /> : (
          <Table>
            <thead><tr><Th>Record</Th><Th className="hidden md:table-cell">Sector</Th><Th className="hidden lg:table-cell">Added by</Th><Th>Required</Th><Th><span className="sr-only">Action</span></Th></tr></thead>
            <tbody>
              {waiting.map((r) => {
                const v = displayValues(r);
                const lowConf = Object.values(r.ai.fields).filter((f) => f.confidence < state.policy.aiConfidenceFlag).length;
                return (
                  <Tr key={r.id}>
                    <Td className="max-w-[440px]">
                      <Link to={`/ingestion/${r.id}`} className="line-clamp-2 font-semibold hover:text-brand">{v.title}</Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-3"><span className="num">{r.id}</span>{lowConf > 0 && <Badge tone="alert" className="px-2">{lowConf} low-confidence field{lowConf > 1 ? 's' : ''}</Badge>}{r.status === 'needs_info' && <StatusBadge status={r.status} />}</div>
                    </Td>
                    <Td className="hidden md:table-cell">{v.sector}</Td>
                    <Td className="hidden lg:table-cell text-ink-3">{user(r.createdBy)?.name}</Td>
                    <Td><span className="num">{suggestedReviewers(r, state.policy)}</span> reviews</Td>
                    <Td className="text-right"><Button size="sm" variant="primary" onClick={() => setRec(r)} disabled={r.status === 'needs_info'}><UserPlus /> Assign</Button></Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </PanelBody>
      {rec && <AssignDialog record={rec} open={!!rec} onOpenChange={(o) => !o && setRec(null)} />}
    </Panel>
  );
}

function AdjudicationQueue() {
  const { state, me } = useStore();
  const disputed = state.records.filter((r) => r.status === 'awaiting_adjudication');
  return (
    <Panel>
      <PanelHeader title="Adjudication queue" description="Independent reviewers disagreed on a mandatory field or on eligibility." />
      <PanelBody>
        {disputed.length === 0 ? <EmptyState icon={<GitMerge />} title="No disagreements to resolve" /> : (
          <ul className="flex flex-col gap-2">
            {disputed.map((r) => {
              const v = displayValues(r);
              const { blocking } = disagreementsFor(r, state.assignments, state.decisions, state.policy);
              const ok = canAdjudicate(me.id, r.id, state.assignments, state.policy);
              const inner = (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-semibold">{v.title}</p>
                    <p className="mt-0.5 text-xs text-ink-3"><span className="num">{r.id}</span> · {v.country} · {v.sector}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {blocking.map((d) => <Badge key={d.field} tone="alert"><GitMerge />{d.field === 'eligibility' ? 'Eligibility' : FIELD_LABEL[d.field as FieldKey]}</Badge>)}
                    </div>
                  </div>
                  {ok.ok ? <ArrowRight className="size-4 shrink-0 text-ink-3" /> : <Badge tone="outline"><Lock />{ok.reason}</Badge>}
                </>
              );
              return (
                <li key={r.id}>
                  {ok.ok ? (
                    <Link to={`/screening/adjudicate/${r.id}`} className="flex items-center gap-3 rounded-2xl border border-line-soft p-4 hover:border-brand-line hover:shadow-lift">{inner}</Link>
                  ) : (
                    <div className="flex items-center gap-3 rounded-2xl border border-line-soft p-4 opacity-70">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </PanelBody>
    </Panel>
  );
}

function AllRecords() {
  const { state, user, can } = useStore();
  const [status, setStatus] = useState('in_review');
  const rows = state.records.filter((r) => (status ? r.status === status : true));
  return (
    <Panel>
      <PanelHeader
        title="Validation monitor"
        description="Reviewer progress is shown as submitted/pending only; decision values stay hidden until all reviews are in."
        actions={
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 w-auto">
            <option value="">All statuses</option>
            <option value="in_review">In review</option>
            <option value="awaiting_adjudication">Needs adjudication</option>
            <option value="verified">Verified</option>
            <option value="excluded">Excluded</option>
          </Select>
        }
      />
      <PanelBody>
        <Table>
          <thead><tr><Th>Record</Th><Th>Reviewers</Th><Th className="hidden md:table-cell">Status</Th><Th><span className="sr-only">Open</span></Th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const as = state.assignments.filter((a) => a.recordId === r.id);
              return (
                <Tr key={r.id}>
                  <Td className="max-w-[420px]"><p className="line-clamp-2 font-semibold">{displayValues(r).title}</p><p className="num text-xs text-ink-3">{r.id}</p></Td>
                  <Td>
                    <ul className="flex flex-col gap-1">
                      {as.map((a) => (
                        <li key={a.id} className="flex items-center gap-2 text-xs">
                          <Avatar initials={user(a.reviewerId)?.initials ?? '?'} className="size-6 text-[10px]" />
                          <span className="hidden sm:inline">{user(a.reviewerId)?.name}</span>
                          <Badge tone={a.status === 'submitted' ? 'ok' : a.status === 'draft' ? 'outline' : 'neutral'} className="px-2">{a.slot}: {a.status === 'submitted' ? 'submitted' : a.status === 'draft' ? 'draft' : 'pending'}</Badge>
                        </li>
                      ))}
                      {!as.length && <span className="text-xs text-ink-3">None</span>}
                    </ul>
                  </Td>
                  <Td className="hidden md:table-cell"><StatusBadge status={r.status} /></Td>
                  <Td className="text-right">
                    {can('review.view_comparison') && ['verified', 'excluded', 'awaiting_adjudication'].includes(r.status) ? (
                      <Button asChild size="sm" variant="ghost"><Link to={`/library/${r.id}?tab=validation`}>Comparison</Link></Button>
                    ) : (
                      <Button asChild size="sm" variant="ghost"><Link to={`/ingestion/${r.id}`}>Open</Link></Button>
                    )}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </PanelBody>
    </Panel>
  );
}

function DomainInput() {
  const { state, me, actions, user } = useStore();
  const toast = useToast();
  const [rec, setRec] = useState<EvidenceRecord | null>(null);
  const [text, setText] = useState('');
  const recs = state.records.filter((r) => ['extracted', 'in_review', 'awaiting_adjudication'].includes(r.status) && me.domains.includes(displayValues(r).sector));
  return (
    <Panel>
      <PanelHeader title="Domain input" description={`Records in your domains (${me.domains.join(', ') || 'none'}). Notes are shared with reviewers and adjudicators; they don’t change classifications.`} />
      <PanelBody>
        {recs.length === 0 ? <EmptyState title="Nothing in your domains right now" /> : (
          <ul className="flex flex-col gap-2">
            {recs.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line-soft p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1"><p className="font-semibold">{displayValues(r).title}</p><p className="text-xs text-ink-3">{r.id} · AI: {displayValues(r).intervention} → {displayValues(r).outcome} · {displayValues(r).population}</p></div>
                  <StatusBadge status={r.status} />
                  <Button size="sm" onClick={() => { setRec(r); setText(''); }}><MessageSquarePlus /> Add note</Button>
                </div>
                {r.domainNotes.map((n, i) => <p key={i} className="mt-2 rounded-xl bg-sunken p-2.5 text-sm"><strong>{user(n.userId)?.name}:</strong> {n.text}</p>)}
              </li>
            ))}
          </ul>
        )}
      </PanelBody>
      <Dialog open={!!rec} onOpenChange={(o) => !o && setRec(null)} title="Domain note" description={rec ? displayValues(rec).title : ''} footer={<><Button onClick={() => setRec(null)}>Cancel</Button><Button variant="primary" disabled={!text.trim()} onClick={() => { if (rec) actions.addDomainNote(rec.id, text.trim()); setRec(null); toast('Domain note added.'); }}>Add note</Button></>}>
        <label htmlFor="dn" className="text-xs font-semibold text-ink-2">Technical input on classification or interpretation</label>
        <Textarea id="dn" className="mt-2" value={text} onChange={(e) => setText(e.target.value)} />
      </Dialog>
    </Panel>
  );
}

export function Screening() {
  const { can } = useStore();
  const tasks = useMyTasks();
  const [sp, setSp] = useSearchParams();
  const tabs = [
    can('review.perform') && { id: 'mine', label: 'My reviews', icon: <ClipboardList />, count: tasks.myOpen.length },
    can('review.assign') && { id: 'assign', label: 'Assign reviewers', icon: <UserPlus />, count: tasks.toAssign.length },
    can('adjudicate.perform') && { id: 'adjudication', label: 'Adjudication', icon: <GitMerge />, count: tasks.adj.length },
    can('review.monitor') && { id: 'all', label: 'Validation monitor', icon: <Users /> },
    can('sme.domain_input') && { id: 'domain', label: 'Domain input', icon: <MessageSquarePlus /> },
  ].filter(Boolean) as { id: string; label: string; icon: React.ReactNode; count?: number }[];
  const tab = tabs.some((t) => t.id === sp.get('tab')) ? sp.get('tab')! : tabs[0]?.id;
  const { state } = useStore();
  return (
    <Page>
      <PageHeader
        title="Screening & validation"
        description="Two independent reviewers code each record without seeing each other’s decisions. Agreement verifies the record; disagreement goes to an adjudicator. Every step is logged."
        actions={<Badge tone="demo">Policy: {state.policy.requiredReviewers} independent reviews · demo setting</Badge>}
      />
      <Tabs value={tab} onValueChange={(v) => setSp({ tab: v })}>
        <TabsList label="Screening" className="mb-3.5 rounded-t-panel bg-white px-3">
          {tabs.map((t) => <TabsTrigger key={t.id} value={t.id} count={t.count || undefined}>{t.icon}{t.label}</TabsTrigger>)}
        </TabsList>
        {can('review.perform') && <TabsContent value="mine"><MyReviews /></TabsContent>}
        {can('review.assign') && <TabsContent value="assign"><AssignQueue /></TabsContent>}
        {can('adjudicate.perform') && <TabsContent value="adjudication"><AdjudicationQueue /></TabsContent>}
        {can('review.monitor') && <TabsContent value="all"><AllRecords /></TabsContent>}
        {can('sme.domain_input') && <TabsContent value="domain"><DomainInput /></TabsContent>}
      </Tabs>
      {!tabs.length && <Notice>No screening permissions for this account.</Notice>}
    </Page>
  );
}
