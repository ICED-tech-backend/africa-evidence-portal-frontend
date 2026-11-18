import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Send, UserPlus } from 'lucide-react';
import { useStore } from '@/app/store';
import { Page, PageHeader } from '@/components/ui/page';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AiTag, Badge, HumanTag, StatusBadge } from '@/components/ui/badge';
import { Confidence, EmptyState, Notice, useToast } from '@/components/ui/feedback';
import { Input, Select, Textarea } from '@/components/ui/form';
import { DocumentPreview } from '@/components/evidence/DocumentPreview';
import { AuditTimeline } from '@/components/screening/AuditTimeline';
import { AssignDialog } from '@/components/screening/AssignDialog';
import { FIELD_DEFS } from '@/data/fields';
import { selectableTerms } from '@/data/taxonomy';
import { workingValues } from '@/domain/workflow';
import { fileFor } from '@/utils/files';
import { fmtDateTime } from '@/utils';
import type { FieldKey } from '@/types';

export function RecordInspector() {
  const { id } = useParams();
  const { state, can, actions, user } = useStore();
  const toast = useToast();
  const rec = state.records.find((r) => r.id === id);
  const [editing, setEditing] = useState<FieldKey | null>(null);
  const [draft, setDraft] = useState('');
  const [assign, setAssign] = useState(false);
  const [reply, setReply] = useState('');
  const [ask, setAsk] = useState('');

  if (!rec) return <EmptyState title="Record not found" className="mt-6 bg-white" />;
  const v = workingValues(rec);
  const editable = can('extraction.edit') && ['processing', 'extracted', 'needs_info'].includes(rec.status);
  const flag = state.policy.aiConfidenceFlag;
  const real = fileFor(rec.id);
  const open = rec.infoRequests.find((q) => !q.response);
  const events = state.audit.filter((e) => e.recordId === rec.id);

  return (
    <Page>
      <Button asChild variant="ghost" size="sm" className="mb-2"><Link to="/ingestion?tab=submissions"><ArrowLeft /> Submissions</Link></Button>
      <PageHeader
        eyebrow={<span className="num">{rec.id}</span>}
        title="Extraction review"
        description={v.title}
        actions={
          <>
            <StatusBadge status={rec.status} />
            {can('review.assign') && rec.status === 'extracted' && <Button variant="primary" onClick={() => setAssign(true)}><UserPlus /> Assign reviewers</Button>}
          </>
        }
      />
      {rec.status === 'processing' && <Notice tone="info" className="mb-3.5">Mock extraction is running. AI suggestions below are provisional.</Notice>}
      {rec.status === 'extracted' && <Notice tone="info" className="mb-3.5">Next step: an evidence manager assigns {rec.requiredReviews ?? state.policy.requiredReviewers} independent reviewers. Curator corrections made now are visible to reviewers as the starting values.</Notice>}
      {['in_review', 'awaiting_adjudication'].includes(rec.status) && <Notice tone="info" className="mb-3.5">This record is in validation; metadata is now edited only through the review workflow.</Notice>}

      <div className="grid gap-3.5 xl:grid-cols-2">
        <Panel className="flex min-h-[560px] flex-col p-3">
          {real ? (
            <object data={real.url} type="application/pdf" className="min-h-[540px] w-full flex-1 rounded-2xl" aria-label="Uploaded document">
              <DocumentPreview record={rec} className="h-full" />
            </object>
          ) : (
            <DocumentPreview record={rec} className="h-full flex-1" />
          )}
        </Panel>

        <div className="flex flex-col gap-3.5">
          <Panel>
            <PanelHeader title="AI-extracted metadata" description={<>Extractor: {rec.ai.extractor} · taxonomy {rec.taxonomyVersion} · {fmtDateTime(rec.ai.extractedAt)}</>} />
            <PanelBody>
              <div className="mb-3 flex flex-wrap gap-3 text-xs text-ink-3">
                <span className="flex items-center gap-1.5"><AiTag /> AI suggestion, unverified</span>
                <span className="flex items-center gap-1.5"><Badge tone="brand" className="px-2"><Pencil />Curator</Badge> corrected before review</span>
                <span className="flex items-center gap-1.5"><HumanTag /> human-validated</span>
              </div>
              <ul className="flex flex-col divide-y divide-line-soft">
                {FIELD_DEFS.map((f) => {
                  const ai = rec.ai.fields[f.key];
                  const corrected = rec.curatorEdits[f.key] !== undefined;
                  const finalV = rec.final?.[f.key];
                  const shown = finalV ?? v[f.key];
                  const opts = f.taxonomy ? selectableTerms(state.taxonomy, f.taxonomy) : [];
                  return (
                    <li key={f.key} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:gap-4">
                      <div className="w-36 shrink-0 text-xs font-semibold text-ink-3">{f.label}</div>
                      <div className="min-w-0 flex-1">
                        {editing === f.key ? (
                          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); actions.curatorEdit(rec.id, f.key, draft); setEditing(null); toast(`${f.label} corrected — logged in the audit trail.`); }}>
                            {f.taxonomy ? (
                              <Select aria-label={f.label} value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus>
                                {!opts.includes(draft) && <option value={draft}>{draft || '—'}</option>}
                                {opts.map((o) => <option key={o}>{o}</option>)}
                              </Select>
                            ) : (
                              <Input aria-label={f.label} value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
                            )}
                            <Button type="submit" size="sm" variant="primary" className="h-10">Save</Button>
                            <Button type="button" size="sm" className="h-10" onClick={() => setEditing(null)}>Cancel</Button>
                          </form>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={shown ? 'text-sm' : 'text-sm italic text-ink-3'}>{shown || 'Not detected'}</span>
                            {finalV !== undefined ? <HumanTag /> : corrected ? <Badge tone="brand" className="px-2"><Pencil />Curator</Badge> : <AiTag />}
                          </div>
                        )}
                        {corrected && finalV === undefined && <p className="mt-1 text-xs text-ink-3">AI suggested: “{ai.value || '—'}”</p>}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Confidence value={ai.confidence} flagBelow={flag} compact />
                        {editable && editing !== f.key && (
                          <Button size="icon-sm" variant="ghost" aria-label={`Correct ${f.label}`} onClick={() => { setEditing(f.key); setDraft(v[f.key]); }}><Pencil /></Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-xs text-ink-3">Fields below {Math.round(flag * 100)}% confidence are flagged for reviewers (validation policy).</p>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader title="Information requests" />
            <PanelBody className="flex flex-col gap-3">
              {rec.infoRequests.length === 0 && <p className="text-sm text-ink-3">No requests.</p>}
              {rec.infoRequests.map((q) => (
                <div key={q.id} className="rounded-2xl border border-line-soft p-3 text-sm">
                  <p><strong>{user(q.fromId)?.name}</strong> <span className="text-xs text-ink-3">{fmtDateTime(q.at)}</span></p>
                  <p className="mt-1 text-ink-2">{q.message}</p>
                  {q.response && <p className="mt-2 rounded-xl bg-ok-soft p-2 text-ok-ink"><strong>Response:</strong> {q.response}</p>}
                </div>
              ))}
              {open && can('ingest.upload') && rec.createdBy === state.currentUserId && (
                <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (!reply.trim()) return; actions.respondInfo(rec.id, open.id, reply.trim()); setReply(''); toast('Response sent — the record is back in the assignment queue.'); }}>
                  <label htmlFor="reply" className="text-xs font-semibold text-ink-2">Your response</label>
                  <Textarea id="reply" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="e.g. Full text attached; obtained from the ministry repository." />
                  <Button type="submit" variant="primary" className="self-start" disabled={!reply.trim()}><Send /> Send response</Button>
                </form>
              )}
              {can('review.assign') && ['extracted', 'in_review'].includes(rec.status) && (
                <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (!ask.trim()) return; actions.requestInfo(rec.id, ask.trim()); setAsk(''); toast(`Request sent to ${user(rec.createdBy)?.name}.`); }}>
                  <label htmlFor="ask" className="text-xs font-semibold text-ink-2">Ask the curator for more information</label>
                  <Textarea id="ask" value={ask} onChange={(e) => setAsk(e.target.value)} />
                  <Button type="submit" className="self-start" disabled={!ask.trim()}><Send /> Send request</Button>
                </form>
              )}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader title="Audit trail" />
            <PanelBody><AuditTimeline events={events} /></PanelBody>
          </Panel>
        </div>
      </div>
      {assign && <AssignDialog record={rec} open={assign} onOpenChange={setAssign} />}
    </Page>
  );
}
