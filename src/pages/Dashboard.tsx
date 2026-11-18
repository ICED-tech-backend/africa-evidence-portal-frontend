import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, BarChart3, CalendarClock, CheckCircle2, ClipboardList, FileInput, FileText, GitMerge, Globe2, Grid3x3, HelpCircle,
  Inbox, Layers, Loader2, Search, ShieldCheck, Users,
} from 'lucide-react';
import { useStore } from '@/app/store';
import { useMyTasks } from '@/hooks/useMyTasks';
import { Page } from '@/components/ui/page';
import { Panel, PanelBody, PanelHeader, Stat } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Avatar, EmptyState, Notice } from '@/components/ui/feedback';
import { BarList, Columns, StackedBar } from '@/components/charts/Bars';
import { AuditTimeline } from '@/components/screening/AuditTimeline';
import { displayValues } from '@/domain/workflow';
import { evaluationMetrics, reviewerWorkload, statusCounts } from '@/domain/selectors';
import { ROLES } from '@/data/people';
import { countBy, fmtDate, pct } from '@/utils';
import { REPORT_TYPES } from '@/services/mock/reports';

function Greeting() {
  const { me } = useStore();
  const h = new Date().getHours();
  const hello = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return (
    <div className="flex flex-wrap items-end gap-3 px-1 pb-5">
      <div className="min-w-0 flex-1">
        <h1 className="text-[26px] font-medium tracking-tight sm:text-[30px]">{hello}, {me.name.replace(/^(Dr\.|Prof\.)\s/, '').split(' ')[0]}</h1>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {me.roles.map((r) => <Badge key={r} tone="brand">{ROLES.find((x) => x.id === r)?.name}</Badge>)}
          {me.domains.length > 0 && <Badge tone="outline">Domains: {me.domains.join(', ')}</Badge>}
        </div>
      </div>
      <p className="text-sm text-ink-3">{fmtDate(new Date().toISOString())}</p>
    </div>
  );
}

function ExploreHero() {
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const { state } = useStore();
  const verified = state.records.filter((r) => r.status === 'verified');
  return (
    <div className="flex flex-col gap-5 rounded-panel bg-brand p-6 text-white sm:p-8" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)', backgroundSize: '56px 56px' }}>
      <div>
        <p className="text-sm font-semibold text-white/80">Search validated evidence</p>
        <p className="mt-1 font-display text-2xl font-medium leading-snug sm:text-[28px]"><span className="num">{verified.length}</span> verified records across <span className="num">{new Set(verified.map((r) => displayValues(r).country)).size}</span> countries</p>
      </div>
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); nav(`/library?q=${encodeURIComponent(q)}`); }} role="search">
        <label htmlFor="hero-q" className="sr-only">Search evidence</label>
        <input id="hero-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. school feeding Ghana, teacher training, mHealth" className="h-12 flex-1 rounded-2xl border-0 px-4 text-ink placeholder:text-ink-3 focus:outline-none focus:ring-4 focus:ring-white/40" />
        <Button type="submit" variant="dark" size="lg" className="h-12"><Search /> Search</Button>
      </form>
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" className="border-white/30 bg-white/10 text-white hover:bg-white/20"><Link to="/gap-maps"><Grid3x3 /> Explore gap maps</Link></Button>
        <Button asChild size="sm" className="border-white/30 bg-white/10 text-white hover:bg-white/20"><Link to="/transferability"><Globe2 /> Check transferability</Link></Button>
        <Button asChild size="sm" className="border-white/30 bg-white/10 text-white hover:bg-white/20"><Link to="/reports?tab=assistant"><HelpCircle /> Ask the evidence assistant</Link></Button>
      </div>
    </div>
  );
}

function EvidenceUserPanels() {
  const { state } = useStore();
  const nav = useNavigate();
  const verified = state.records.filter((r) => r.status === 'verified');
  const bySector = Object.entries(countBy(verified, (r) => displayValues(r).sector)).sort((a, b) => b[1] - a[1]);
  const recent = [...verified].sort((a, b) => (b.verifiedAt ?? '').localeCompare(a.verifiedAt ?? '')).slice(0, 5);
  return (
    <div className="grid gap-3.5 xl:grid-cols-3">
      <Panel>
        <PanelHeader title="Browse by sector" description="Verified records only" />
        <PanelBody><BarList items={bySector.map(([label, value]) => ({ label, value }))} onSelect={(s) => nav(`/library?sector=${encodeURIComponent(s)}`)} /></PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Recently validated" actions={<Button asChild variant="ghost" size="sm"><Link to="/library">All <ArrowRight /></Link></Button>} />
        <PanelBody>
          <ul className="flex flex-col divide-y divide-line-soft">
            {recent.map((r) => {
              const v = displayValues(r);
              return (
                <li key={r.id} className="py-2.5">
                  <Link to={`/library/${r.id}`} className="line-clamp-2 text-sm font-semibold hover:text-brand">{v.title}</Link>
                  <p className="mt-0.5 text-xs text-ink-3">{v.country} · {v.studyDesign} · verified {fmtDate(r.verifiedAt)}</p>
                </li>
              );
            })}
          </ul>
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Reports & briefs" actions={<Button asChild variant="ghost" size="sm"><Link to="/reports">Open <ArrowRight /></Link></Button>} />
        <PanelBody>
          <ul className="flex flex-col gap-2">
            {REPORT_TYPES.filter((r) => !r.internal).map((r) => (
              <li key={r.id}>
                <Link to={`/reports?type=${r.id}`} className="flex items-start gap-3 rounded-xl border border-line-soft p-3 hover:border-brand-line">
                  <FileText className="mt-0.5 size-4 shrink-0 text-brand" />
                  <span><span className="block text-sm font-semibold">{r.name}</span><span className="block text-xs text-ink-3">{r.description}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </PanelBody>
      </Panel>
    </div>
  );
}

function ManagerPanels() {
  const { state } = useStore();
  const sc = statusCounts(state.records);
  const awaitingScreening = sc.processing + sc.extracted + sc.needs_info;
  const wl = reviewerWorkload(state.users, state.assignments);
  const m = evaluationMetrics(state.records, state.decisions, state.assignments);
  const reviewedDual = state.records.filter((r) => ['verified', 'excluded', 'awaiting_adjudication'].includes(r.status) && r.requiredReviews);
  const everDisagreed = new Set(state.audit.filter((e) => e.action === 'disagreement').map((e) => e.recordId));
  const overdue = wl.reduce((a, w) => a + w.overdue, 0);
  const byMonth = useMemo(() => {
    const months: { key: string; label: string }[] = [];
    const d = new Date();
    for (let i = 5; i >= 0; i--) {
      const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
      months.push({ key: `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`, label: x.toLocaleString('en', { month: 'short' }) });
    }
    const c = countBy(state.records, (r) => r.createdAt.slice(0, 7));
    return months.map((mm) => ({ label: mm.label, value: c[mm.key] ?? 0 }));
  }, [state.records]);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Stat label="Total records" value={state.records.length} icon={<Layers />} />
        <Stat label="Awaiting screening" value={awaitingScreening} hint={`${sc.extracted} need reviewers · ${sc.needs_info} info requested`} icon={<Inbox />} tone="brand" />
        <Stat label="In independent review" value={sc.in_review} icon={<ClipboardList />} tone="warn" />
        <Stat label="Need adjudication" value={sc.awaiting_adjudication} icon={<GitMerge />} tone="alert" />
        <Stat label="Verified" value={sc.verified} hint={`${sc.excluded} excluded`} icon={<CheckCircle2 />} tone="ok" />
      </div>
      <div className="grid gap-3.5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Screening progress" description="Every record, by pipeline stage" actions={<Button asChild size="sm"><Link to="/screening?tab=all">Open queue</Link></Button>} />
          <PanelBody className="flex flex-col gap-6">
            <StackedBar
              label="Pipeline"
              parts={[
                { label: 'Processing', value: sc.processing, color: '#8A8F98' },
                { label: 'Awaiting assignment', value: sc.extracted + sc.needs_info, color: '#6B4FD8' },
                { label: 'In review', value: sc.in_review, color: '#E0A100' },
                { label: 'Adjudication', value: sc.awaiting_adjudication, color: '#D9622B' },
                { label: 'Verified', value: sc.verified, color: '#1E9E5A' },
                { label: 'Excluded', value: sc.excluded, color: '#D93A2F', pattern: true },
              ]}
            />
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-3 font-sans text-sm font-semibold">Records ingested per month</h3>
                <Columns items={byMonth} label="Records ingested per month" />
              </div>
              <div>
                <h3 className="mb-3 font-sans text-sm font-semibold">Quality-control indicators <Badge tone="demo" className="ml-1">illustrative</Badge></h3>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-sunken p-3"><dt className="text-xs text-ink-3">AI suggestions accepted</dt><dd className="num text-xl">{Math.round(m.aiAgreement * 100)}%</dd></div>
                  <div className="rounded-xl bg-sunken p-3"><dt className="text-xs text-ink-3">Records ever disputed</dt><dd className="num text-xl">{pct(everDisagreed.size, reviewedDual.length)}%</dd></div>
                  <div className="rounded-xl bg-sunken p-3"><dt className="text-xs text-ink-3">QC-sampled records</dt><dd className="num text-xl">{state.records.filter((r) => r.qcSampled).length}</dd></div>
                  <div className="rounded-xl bg-sunken p-3"><dt className="text-xs text-ink-3">Overdue reviews</dt><dd className={`num text-xl ${overdue ? 'text-alert-ink' : ''}`}>{overdue}</dd></div>
                </dl>
              </div>
            </div>
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Reviewer workload" description="Open = pending + draft" actions={<Button asChild variant="ghost" size="sm"><Link to="/admin?tab=reviewers">Manage</Link></Button>} />
          <PanelBody>
            <ul className="flex flex-col gap-3">
              {wl.map((w) => (
                <li key={w.user.id} className="flex items-center gap-3">
                  <Avatar initials={w.user.initials} />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2 text-sm"><span className="truncate font-semibold">{w.user.name}</span><span className="num text-ink-2">{w.open} open</span></div>
                    <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-sunken">
                      <div className="bg-warn" style={{ width: `${Math.min(100, w.open * 12)}%` }} />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-3">{w.done} submitted{w.overdue ? <span className="font-semibold text-alert-ink"> · {w.overdue} overdue</span> : ''}{w.user.status === 'invited' ? ' · invited' : ''}</p>
                  </div>
                </li>
              ))}
            </ul>
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}

function TaskList({ title, description, children, empty, action }: { title: string; description?: string; children: ReactNode[]; empty: string; action?: ReactNode }) {
  return (
    <Panel>
      <PanelHeader title={title} description={description} actions={action} />
      <PanelBody>{children.length ? <ul className="flex flex-col gap-2">{children}</ul> : <EmptyState title={empty} className="py-6" />}</PanelBody>
    </Panel>
  );
}

function ReviewerPanels() {
  const { state, me } = useStore();
  const tasks = useMyTasks();
  const mine = state.assignments.filter((a) => a.reviewerId === me.id);
  const done = mine.filter((a) => a.status === 'submitted');
  const dueSoon = tasks.myOpen.filter((a) => a.dueDate && new Date(a.dueDate).getTime() - Date.now() < 3 * 864e5);
  const recent = state.audit.filter((e) => e.actorId === me.id).slice(0, 5);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Assigned to me" value={mine.length} icon={<ClipboardList />} />
        <Stat label="Pending reviews" value={tasks.myOpen.length} icon={<Inbox />} tone="warn" />
        <Stat label="Completed" value={done.length} icon={<CheckCircle2 />} tone="ok" />
        <Stat label="Due within 3 days" value={dueSoon.length} icon={<CalendarClock />} tone={dueSoon.length ? 'alert' : 'ink'} />
      </div>
      <div className="grid gap-3.5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TaskList title="My review tasks" description="Independent — you will not see other reviewers’ decisions until both are submitted." empty="No pending reviews" action={<Button asChild size="sm"><Link to="/screening">All tasks</Link></Button>}>
            {tasks.myOpen.slice(0, 6).map((a) => {
              const r = state.records.find((x) => x.id === a.recordId)!;
              const v = displayValues(r);
              const late = a.dueDate && new Date(a.dueDate) < new Date();
              return (
                <li key={a.id}>
                  <Link to={`/screening/review/${a.id}`} className="flex flex-col gap-1 rounded-2xl border border-line-soft p-3.5 hover:border-brand-line hover:shadow-lift sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-semibold">{v.title}</p>
                      <p className="text-xs text-ink-3"><span className="num">{r.id}</span> · {v.country} · {v.sector} · you are reviewer {a.slot}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {a.status === 'draft' && <Badge tone="outline">Draft saved</Badge>}
                      {a.dueDate && <Badge tone={late ? 'alert' : 'neutral'}><CalendarClock />{late ? 'Overdue' : `Due ${fmtDate(a.dueDate)}`}</Badge>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </TaskList>
        </div>
        <Panel>
          <PanelHeader title="My recent activity" />
          <PanelBody><AuditTimeline events={recent} showRecord /></PanelBody>
        </Panel>
      </div>
    </>
  );
}

function AdjudicatorPanel() {
  const { state } = useStore();
  const tasks = useMyTasks();
  const conflicted = state.records.filter((r) => r.status === 'awaiting_adjudication').length - tasks.adj.length;
  return (
    <TaskList title="Adjudication queue" description={conflicted ? `${conflicted} disputed record(s) hidden because you reviewed them.` : 'Records where independent reviewers disagree.'} empty="No disagreements waiting" action={<Button asChild size="sm"><Link to="/screening?tab=adjudication">Open queue</Link></Button>}>
      {tasks.adj.slice(0, 5).map((r) => {
        const v = displayValues(r);
        return (
          <li key={r.id}>
            <Link to={`/screening/adjudicate/${r.id}`} className="flex items-center gap-3 rounded-2xl border border-line-soft p-3.5 hover:border-brand-line">
              <GitMerge className="size-4 shrink-0 text-alert" />
              <span className="min-w-0 flex-1"><span className="line-clamp-1 text-sm font-semibold">{v.title}</span><span className="text-xs text-ink-3">{r.id} · {v.country}</span></span>
              <ArrowRight className="size-4 text-ink-3" />
            </Link>
          </li>
        );
      })}
    </TaskList>
  );
}

function CuratorPanels() {
  const { state, me } = useStore();
  const mine = state.records.filter((r) => r.createdBy === me.id);
  const processing = mine.filter((r) => r.status === 'processing');
  const awaiting = mine.filter((r) => ['extracted', 'in_review', 'awaiting_adjudication'].includes(r.status));
  const corrections = mine.filter((r) => r.infoRequests.some((q) => !q.response));
  const completed = mine.filter((r) => r.status === 'verified' || r.status === 'excluded').sort((a, b) => (b.verifiedAt ?? '').localeCompare(a.verifiedAt ?? ''));
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="My submissions" value={mine.length} icon={<FileInput />} />
        <Stat label="Processing" value={processing.length} icon={<Loader2 />} />
        <Stat label="Awaiting / in review" value={awaiting.length} icon={<ClipboardList />} tone="warn" />
        <Stat label="Need my input" value={corrections.length} icon={<AlertTriangle />} tone={corrections.length ? 'alert' : 'ink'} />
      </div>
      <div className="grid gap-3.5 xl:grid-cols-2">
        <TaskList title="Requests for information" empty="Nothing to answer" action={<Button asChild size="sm" variant="primary"><Link to="/ingestion"><FileInput /> Add evidence</Link></Button>}>
          {corrections.map((r) => (
            <li key={r.id}>
              <Link to={`/ingestion/${r.id}`} className="flex flex-col gap-1 rounded-2xl border border-alert-line bg-alert-soft/40 p-3.5 hover:border-alert">
                <span className="line-clamp-1 text-sm font-semibold">{displayValues(r).title}</span>
                <span className="text-xs text-alert-ink">“{r.infoRequests.find((q) => !q.response)?.message}”</span>
              </Link>
            </li>
          ))}
        </TaskList>
        <TaskList title="Recently completed" empty="No completed submissions yet">
          {completed.slice(0, 5).map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-2xl border border-line-soft p-3">
              <span className="min-w-0 flex-1"><span className="line-clamp-1 text-sm font-semibold">{displayValues(r).title}</span><span className="text-xs text-ink-3">{r.id} · {fmtDate(r.verifiedAt)}</span></span>
              <StatusBadge status={r.status} />
            </li>
          ))}
        </TaskList>
      </div>
    </>
  );
}

function SmePanel() {
  const { state, me } = useStore();
  const recs = state.records.filter((r) => ['in_review', 'awaiting_adjudication', 'extracted'].includes(r.status) && me.domains.includes(displayValues(r).sector));
  return (
    <TaskList title={`Records in my domains (${me.domains.join(', ') || 'none set'})`} description="Add technical input on classification. SMEs advise; reviewers and adjudicators decide." empty="Nothing in your domains right now">
      {recs.slice(0, 5).map((r) => (
        <li key={r.id}>
          <Link to={`/library/${r.id}`} className="flex items-center gap-3 rounded-2xl border border-line-soft p-3 hover:border-brand-line">
            <span className="min-w-0 flex-1"><span className="line-clamp-1 text-sm font-semibold">{displayValues(r).title}</span><span className="text-xs text-ink-3">{r.id} · {displayValues(r).sector}</span></span>
            <StatusBadge status={r.status} />
          </Link>
        </li>
      ))}
    </TaskList>
  );
}

function AdminPanel() {
  const { state } = useStore();
  return (
    <div className="grid gap-3.5 xl:grid-cols-3">
      <Panel className="xl:col-span-2">
        <PanelHeader title="Platform activity" actions={<Button asChild size="sm"><Link to="/admin?tab=audit">Audit log</Link></Button>} />
        <PanelBody><AuditTimeline events={state.audit.slice(0, 7)} showRecord /></PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Configuration" />
        <PanelBody className="flex flex-col gap-2 text-sm">
          <Link to="/admin?tab=users" className="flex items-center gap-3 rounded-xl border border-line-soft p-3 hover:border-brand-line"><Users className="size-4 text-brand" /><span className="flex-1">Users</span><span className="num">{state.users.length}</span></Link>
          <Link to="/admin?tab=validation" className="flex items-center gap-3 rounded-xl border border-line-soft p-3 hover:border-brand-line"><ShieldCheck className="size-4 text-brand" /><span className="flex-1">Validation rules</span><Badge tone="demo">demo</Badge></Link>
          <Link to="/admin?tab=taxonomy" className="flex items-center gap-3 rounded-xl border border-line-soft p-3 hover:border-brand-line"><Layers className="size-4 text-brand" /><span className="flex-1">Taxonomy</span><Badge tone="outline">draft</Badge></Link>
          <Link to="/admin?tab=evaluation" className="flex items-center gap-3 rounded-xl border border-line-soft p-3 hover:border-brand-line"><BarChart3 className="size-4 text-brand" /><span className="flex-1">Evaluation metrics</span><Badge tone="outline">planned</Badge></Link>
        </PanelBody>
      </Panel>
    </div>
  );
}

export function Dashboard() {
  const { can } = useStore();
  const internal = can('review.monitor') || can('review.perform') || can('adjudicate.perform') || can('ingest.upload') || can('admin.users') || can('sme.domain_input');
  return (
    <Page>
      <Greeting />
      <div className="flex flex-col gap-3.5">
        {!internal && <ExploreHero />}
        {can('review.monitor') && <ManagerPanels />}
        {can('review.perform') && <ReviewerPanels />}
        {can('adjudicate.perform') && <AdjudicatorPanel />}
        {can('ingest.upload') && !can('review.monitor') && <CuratorPanels />}
        {can('sme.domain_input') && <SmePanel />}
        {can('admin.users') && <AdminPanel />}
        {internal && (
          <Panel>
            <PanelHeader title="Explore evidence" description="What evidence users see — verified records only." />
            <PanelBody className="flex flex-wrap gap-2">
              <Button asChild size="sm"><Link to="/library"><Search /> Evidence library</Link></Button>
              <Button asChild size="sm"><Link to="/gap-maps"><Grid3x3 /> Gap maps</Link></Button>
              <Button asChild size="sm"><Link to="/transferability"><Globe2 /> Transferability</Link></Button>
              <Button asChild size="sm"><Link to="/reports"><BarChart3 /> Reports & insights</Link></Button>
            </PanelBody>
          </Panel>
        )}
        {!internal && <EvidenceUserPanels />}
        {!internal && (
          <Notice tone="prototype" title="About this data">All records shown are illustrative demonstration data, not real verified research. “Verified” means a record passed the demo validation workflow.</Notice>
        )}
      </div>
    </Page>
  );
}
