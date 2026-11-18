import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Copy, Database, FileUp, Loader2, RefreshCw, Search, Upload } from 'lucide-react';
import { useStore } from '@/app/store';
import { services, type OpenAlexWork } from '@/services';
import { Page, PageHeader } from '@/components/ui/page';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Checkbox, Field, Input, Select } from '@/components/ui/form';
import { EmptyState, Notice, Progress, useToast } from '@/components/ui/feedback';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, Td, Th, Tr } from '@/components/ui/table';
import { displayValues, norm } from '@/domain/workflow';
import { CODES } from '@/data/seed';
import { FORMATS, MAX_MB, formatOf, rememberFile } from '@/utils/files';
import { cn, fmtDate, relTime, uid } from '@/utils';
import type { EvidenceRecord, RecordStatus } from '@/types';

function PipelineStrip() {
  const { state } = useStore();
  const c = (ss: RecordStatus[]) => state.records.filter((r) => ss.includes(r.status)).length;
  const stages = [
    { n: c(['processing']), label: 'Processing', cap: 'extraction running' },
    { n: c(['extracted', 'needs_info']), label: 'Awaiting assignment', cap: 'AI suggestions ready' },
    { n: c(['in_review', 'awaiting_adjudication']), label: 'In validation', cap: 'independent review' },
    { n: c(['verified']), label: 'Verified', cap: 'in the library' },
  ];
  return (
    <div className="mb-3.5 grid grid-cols-2 gap-3 rounded-panel bg-white p-3 md:grid-cols-4">
      {stages.map((s, i) => (
        <div key={s.label} className="rounded-2xl bg-sunken p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-3"><span className="num grid size-5 place-items-center rounded-full bg-white text-[11px]">{i + 1}</span>{s.label}</div>
          <div className="mt-1 flex items-baseline gap-2"><span className="num text-2xl">{s.n}</span><span className="text-xs text-ink-3">{s.cap}</span></div>
        </div>
      ))}
    </div>
  );
}

function BatchProgress({ ids }: { ids: string[] }) {
  const { state } = useStore();
  const recs = ids.map((id) => state.records.find((r) => r.id === id)).filter(Boolean) as EvidenceRecord[];
  if (!recs.length) return null;
  const done = recs.filter((r) => r.status !== 'processing').length;
  return (
    <div className="mt-4 rounded-2xl border border-line-soft p-4">
      <div className="flex items-center justify-between text-sm"><span className="font-semibold">Latest batch</span><span className="num text-ink-3">{done}/{recs.length} extracted</span></div>
      <Progress value={done} max={recs.length} label="Extraction progress" className="mt-2" tone={done === recs.length ? 'ok' : 'brand'} />
      <ul className="mt-3 flex flex-col gap-1.5">
        {recs.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="num text-xs text-ink-3">{r.id}</span>
            <span className="min-w-0 flex-1 truncate">{displayValues(r).title}</span>
            <StatusBadge status={r.status} />
            {r.status !== 'processing' && <Link to={`/ingestion/${r.id}`} className="text-xs font-semibold text-brand hover:underline">Inspect extraction</Link>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function OpenAlexImport() {
  const { state, actions } = useStore();
  const toast = useToast();
  const [q, setQ] = useState('"school feeding" OR "digital learning" OR "cash transfers"');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<OpenAlexWork[] | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [col, setCol] = useState('col-pilot');
  const [batch, setBatch] = useState<string[]>([]);
  const titles = useMemo(() => new Set(state.records.map((r) => norm(displayValues(r).title))), [state.records]);

  const run = async () => {
    setLoading(true);
    setSel([]);
    const res = await services.openAlex.search(q);
    setResults(res);
    setLoading(false);
  };

  return (
    <div className="grid gap-3.5 xl:grid-cols-5">
      <Panel className="xl:col-span-3">
        <PanelHeader title="Import from OpenAlex" description="Search, preview, select and send records into screening." actions={<Badge tone="demo">Mock results</Badge>} />
        <PanelBody>
          <Notice tone="prototype" className="mb-4">No live OpenAlex connection. Searches run over a fixed set of illustrative works so the import flow can be demonstrated.</Notice>
          <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); run(); }}>
            <label htmlFor="oa-q" className="sr-only">OpenAlex-compatible search query</label>
            <Input id="oa-q" value={q} onChange={(e) => setQ(e.target.value)} className="font-mono text-[13px]" />
            <Button type="submit" variant="primary" disabled={loading}>{loading ? <Loader2 className="animate-spin" /> : <Search />} Search</Button>
          </form>
          <p className="mt-1.5 text-xs text-ink-3">Supports quoted phrases and AND / OR, as in OpenAlex <code>search=</code> queries.</p>

          {results && (
            <div className="mt-4">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold"><span className="num">{results.length}</span> mock result{results.length === 1 ? '' : 's'}</span>
                {results.length > 0 && <Button size="sm" variant="ghost" onClick={() => setSel(results.filter((w) => !titles.has(norm(w.fields.title))).map((w) => w.openAlexId))}>Select all new</Button>}
              </div>
              {results.length === 0 ? (
                <EmptyState title="No matching mock works" icon={<Search />}>Try terms like “cash transfers”, “sanitation” or “Ghana”.</EmptyState>
              ) : (
                <ul className="flex flex-col gap-2">
                  {results.map((w) => {
                    const dup = titles.has(norm(w.fields.title));
                    const on = sel.includes(w.openAlexId);
                    return (
                      <li key={w.openAlexId} className={cn('rounded-2xl border p-3.5', on ? 'border-brand bg-brand-soft/40' : 'border-line-soft')}>
                        <Checkbox
                          checked={on}
                          disabled={dup}
                          onChange={() => setSel((s) => (on ? s.filter((x) => x !== w.openAlexId) : [...s, w.openAlexId]))}
                          label={
                            <span className="block">
                              <span className="block font-semibold text-ink">{w.fields.title}</span>
                              <span className="mt-0.5 block text-xs text-ink-3">{w.fields.authors} · {w.fields.year} · {w.venue} · cited by {w.citedBy} · <span className="font-mono">{w.openAlexId}</span></span>
                              {dup && <Badge tone="alert" className="mt-1.5"><Copy />Already in AEP — skipped</Badge>}
                            </span>
                          }
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <Field label="Collection" htmlFor="oa-col" className="min-w-[220px]">
                  <Select id="oa-col" value={col} onChange={(e) => setCol(e.target.value)}>
                    {state.collections.map((c) => <option key={c.id} value={c.id}>{c.name}{c.status === 'planned' ? ' (planned)' : ''}</option>)}
                  </Select>
                </Field>
                <Button
                  variant="primary"
                  disabled={!sel.length}
                  onClick={() => {
                    const chosen = results.filter((w) => sel.includes(w.openAlexId));
                    const ids = actions.ingest(chosen.map((w) => ({ source: 'OpenAlex', sourceRef: w.openAlexId, fileType: 'pdf', doi: w.doi, truth: w.fields, collectionId: col })));
                    setBatch(ids);
                    setSel([]);
                    toast(<>{ids.length} record{ids.length > 1 ? 's' : ''} imported. Mock extraction is running.</>);
                  }}
                >
                  <Database /> Import {sel.length || ''} selected
                </Button>
              </div>
            </div>
          )}
          <BatchProgress ids={batch} />
        </PanelBody>
      </Panel>
      <Panel className="xl:col-span-2">
        <PanelHeader title="What happens next" />
        <PanelBody>
          <ol className="flex flex-col gap-3 text-sm">
            {[
              ['Extraction', 'A (mock) extractor suggests metadata and taxonomy classifications with confidence scores.'],
              ['Curator check', 'Curators can correct obvious errors before review. Edits are logged.'],
              ['Assignment', 'An evidence manager assigns independent reviewers per the validation policy.'],
              ['Independent review', 'Reviewers code the record blind to each other.'],
              ['Verification', 'Agreement verifies; disagreement goes to an adjudicator.'],
            ].map(([h, t], i) => (
              <li key={h} className="flex gap-3">
                <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand-ink">{i + 1}</span>
                <span><span className="font-semibold">{h}.</span> <span className="text-ink-2">{t}</span></span>
              </li>
            ))}
          </ol>
        </PanelBody>
      </Panel>
    </div>
  );
}

interface Held { id: string; name: string; size: number; label: string; note: string; progress: number; state: 'uploading' | 'sent' | 'held' | 'rejected'; recordId?: string; reason?: string; preview?: string }

const POOL: [string, string, string, string, string][] = [
  ['Kenya', 'CT', 'HI', 'Low-income households', 'Quasi-experimental'],
  ['Nigeria', 'SF', 'LO', 'School-age children', 'RCT'],
  ['Senegal', 'CHW', 'MCH', 'Women', 'Mixed methods'],
  ['Ghana', 'DL', 'LO', 'School-age children', 'Quasi-experimental'],
];

function UploadEvidence() {
  const { actions, me } = useStore();
  const toast = useToast();
  const [declared, setDeclared] = useState(false);
  const [restricted, setRestricted] = useState('internal');
  const [over, setOver] = useState(false);
  const [files, setFiles] = useState<Held[]>([]);
  const n = useRef(0);

  const handle = (list: FileList | null) => {
    if (!list || !declared) return;
    const arr = Array.from(list);
    const batch: { held: Held; file: File; demo: boolean }[] = arr.map((f) => {
      const { ext, fmt } = formatOf(f.name);
      const id = uid('file');
      if (f.size > MAX_MB * 1024 * 1024) return { file: f, demo: false, held: { id, name: f.name, size: f.size, label: ext.toUpperCase(), note: '', progress: 0, state: 'rejected', reason: `Larger than ${MAX_MB} MB` } };
      if (!fmt) return { file: f, demo: false, held: { id, name: f.name, size: f.size, label: ext.toUpperCase() || '?', note: '', progress: 0, state: 'rejected', reason: 'File type not accepted' } };
      const held: Held = { id, name: f.name, size: f.size, label: fmt.label, note: fmt.note, progress: 0, state: 'uploading' };
      if (f.type.startsWith('image/')) {
        try { held.preview = URL.createObjectURL(f); } catch { /* ignore */ }
      }
      return { file: f, demo: fmt.support === 'demo', held };
    });
    const live = batch.filter((b) => b.held.state === 'uploading');
    const liveIds = new Set(live.map((b) => b.held.id));
    setFiles((xs) => [...batch.map((b) => b.held), ...xs]);
    if (!live.length) return;
    // simulate upload progress, then hand demonstrable formats to (mock) extraction
    let p = 0;
    const iv = setInterval(() => {
      p += 20;
      setFiles((xs) => xs.map((x) => (liveIds.has(x.id) ? { ...x, progress: Math.min(100, p) } : x)));
      if (p < 100) return;
      clearInterval(iv);
      const demo = live.filter((b) => b.demo);
      const ids = demo.length
        ? actions.ingest(demo.map(({ file }) => {
            const pool = POOL[n.current++ % POOL.length];
            const title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || file.name;
            const ext = formatOf(file.name).ext;
            return {
              source: 'Upload' as const, sourceRef: file.name, fileType: ext === 'doc' ? 'docx' : ext, doi: null, collectionId: 'col-pilot',
              truth: { title, authors: '', year: '', country: pool[0], sector: CODES.INT_SECTOR[pool[1]], intervention: CODES.INT[pool[1]], outcome: CODES.OUT[pool[2]], population: pool[3], studyDesign: pool[4] },
            };
          }))
        : [];
      const recFor = new Map<string, string>();
      demo.forEach((b, i) => {
        recFor.set(b.held.id, ids[i]);
        if (b.file.type === 'application/pdf') rememberFile(ids[i], b.file);
      });
      setFiles((xs) => xs.map((x) => (!liveIds.has(x.id) ? x : recFor.has(x.id) ? { ...x, progress: 100, state: 'sent', recordId: recFor.get(x.id) } : { ...x, progress: 100, state: 'held' })));
      if (ids.length) toast(<>{ids.length} document{ids.length > 1 ? 's' : ''} uploaded and sent for mock extraction.</>);
    }, 220);
  };

  return (
    <div className="grid gap-3.5 xl:grid-cols-5">
      <Panel className="xl:col-span-3">
        <PanelHeader title="Upload evidence" description={`Uploading as ${me.name}. Internal uploads only — public uploads are not live.`} />
        <PanelBody className="flex flex-col gap-4">
          <div className="rounded-2xl border border-line-soft bg-sunken/60 p-4">
            <p className="mb-2 text-sm font-semibold">Upload declaration <Badge tone="demo" className="ml-1">placeholder text</Badge></p>
            <Checkbox
              checked={declared}
              onChange={(e) => setDeclared(e.target.checked)}
              label={<>I confirm I have the right to share these documents with the AEP team for evidence synthesis, and that they contain no personal data beyond what is published. <span className="text-ink-3">[Placeholder — final wording to be approved; see Administration › Legal & uploads.]</span></>}
            />
            <Field label="Access" htmlFor="acc" className="mt-3 max-w-xs">
              <Select id="acc" value={restricted} onChange={(e) => setRestricted(e.target.value)}>
                <option value="internal">Internal team only</option>
                <option value="metadata">Publish metadata only (file restricted)</option>
                <option value="open" disabled>Open access (requires approved terms)</option>
              </Select>
            </Field>
          </div>

          <label
            htmlFor="file-in"
            onDragOver={(e) => { e.preventDefault(); if (declared) setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); }}
            className={cn('flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors', !declared ? 'cursor-not-allowed border-line bg-sunken/50 opacity-60' : over ? 'border-brand bg-brand-soft/60' : 'border-line hover:border-brand hover:bg-brand-soft/30')}
            aria-disabled={!declared}
          >
            <span className="grid size-12 place-items-center rounded-full bg-brand-soft text-brand"><Upload className="size-5" /></span>
            <span className="font-semibold">{declared ? 'Drop files here' : 'Accept the declaration to upload'}</span>
            <span className="text-sm text-ink-3">or <span className="font-semibold text-brand">browse your computer</span> · up to {MAX_MB} MB each</span>
          </label>
          <input id="file-in" type="file" multiple disabled={!declared} className="sr-only" accept={FORMATS.flatMap((f) => f.ext.map((e) => `.${e}`)).join(',')} onChange={(e) => { handle(e.target.files); e.target.value = ''; }} />

          {files.length > 0 && (
            <ul className="flex flex-col gap-2" aria-live="polite">
              {files.map((f) => (
                <li key={f.id} className="flex items-center gap-3 rounded-2xl border border-line-soft p-3">
                  {f.preview ? <img src={f.preview} alt="" className="size-10 rounded-lg object-cover" /> : <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sunken text-[10px] font-bold uppercase text-ink-2">{f.label.split(' ')[0]}</span>}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{f.name}</p>
                    {f.state === 'uploading' && <Progress value={f.progress} label={`Uploading ${f.name}`} className="mt-1.5" />}
                    {f.state === 'sent' && <p className="text-xs text-ok-ink">Uploaded · sent for extraction as <Link className="font-semibold underline" to={`/ingestion/${f.recordId}`}>{f.recordId}</Link></p>}
                    {f.state === 'held' && <p className="text-xs text-warn-ink">Stored, not processed — {f.note}</p>}
                    {f.state === 'rejected' && <p className="text-xs font-semibold text-bad-ink">Rejected — {f.reason}</p>}
                  </div>
                  {f.state === 'sent' && <CheckCircle2 className="size-5 text-ok" aria-label="sent" />}
                  {f.state === 'held' && <Badge tone="warn">Future integration</Badge>}
                </li>
              ))}
            </ul>
          )}
        </PanelBody>
      </Panel>
      <Panel className="xl:col-span-2">
        <PanelHeader title="Supported formats" description="Raised by stakeholders; full processing support is not yet agreed." />
        <PanelBody>
          <ul className="flex flex-col divide-y divide-line-soft">
            {FORMATS.map((f) => (
              <li key={f.label} className="flex items-start gap-3 py-2.5">
                <span className="w-24 shrink-0 text-sm font-semibold">{f.label}</span>
                <span className="flex-1 text-xs text-ink-3">{f.note}</span>
                {f.support === 'demo' ? <Badge tone="ok"><CheckCircle2 />Demo</Badge> : <Badge tone="warn">Future</Badge>}
              </li>
            ))}
          </ul>
          <Notice tone="info" className="mt-3">PDF and Word uploads go through mock extraction. Other formats are accepted and stored so the flow can be shown, but nothing is parsed.</Notice>
        </PanelBody>
      </Panel>
    </div>
  );
}

function Submissions() {
  const { state, me, can, actions } = useStore();
  const toast = useToast();
  const all = can('ingest.view_all');
  const [scope, setScope] = useState(all ? 'all' : 'mine');
  const [status, setStatus] = useState('');
  const rows = state.records
    .filter((r) => (scope === 'mine' ? r.createdBy === me.id : true))
    .filter((r) => (status ? r.status === status : true))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const dups = state.records.filter((r) => r.duplicateOf && !r.duplicateResolved);
  return (
    <div className="flex flex-col gap-3.5">
      {dups.length > 0 && (
        <Panel>
          <PanelHeader title="Possible duplicates" description="Detected by title and author similarity (mock rule)." />
          <PanelBody className="flex flex-col gap-2">
            {dups.map((r) => {
              const o = state.records.find((x) => x.id === r.duplicateOf);
              return (
                <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-warn-line bg-warn-soft/50 p-3 text-sm">
                  <Copy className="size-4 text-warn-ink" />
                  <span className="min-w-0 flex-1"><strong>{r.id}</strong> “{displayValues(r).title}” may duplicate <Link to={`/library/${o?.id}`} className="font-semibold underline">{o?.id}</Link> “{o && displayValues(o).title}”.</span>
                  {(can('extraction.edit') || can('review.assign')) && (
                    <span className="flex gap-2">
                      <Button size="sm" onClick={() => { actions.resolveDuplicate(r.id, 'confirmed'); toast(`${r.id} excluded as a duplicate.`); }}>Confirm duplicate</Button>
                      <Button size="sm" variant="dark" onClick={() => { actions.resolveDuplicate(r.id, 'kept'); toast(`${r.id} kept as a separate record.`); }}>Keep both</Button>
                    </span>
                  )}
                </div>
              );
            })}
          </PanelBody>
        </Panel>
      )}
      <Panel>
        <PanelHeader
          title={scope === 'mine' ? 'My submissions' : 'All ingested records'}
          actions={
            <>
              {all && (
                <Select aria-label="Scope" value={scope} onChange={(e) => setScope(e.target.value)} className="h-9 w-auto">
                  <option value="all">All records</option>
                  <option value="mine">Mine</option>
                </Select>
              )}
              <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 w-auto">
                <option value="">Any status</option>
                <option value="processing">Processing</option>
                <option value="extracted">Awaiting assignment</option>
                <option value="needs_info">Info requested</option>
                <option value="in_review">In review</option>
                <option value="awaiting_adjudication">Needs adjudication</option>
                <option value="verified">Verified</option>
                <option value="excluded">Excluded</option>
              </Select>
            </>
          }
        />
        <PanelBody>
          {rows.length === 0 ? (
            <EmptyState icon={<FileUp />} title="No submissions yet">Import from OpenAlex or upload documents to get started.</EmptyState>
          ) : (
            <Table>
              <thead><tr><Th>Record</Th><Th className="hidden md:table-cell">Source</Th><Th className="hidden lg:table-cell">Added</Th><Th>Status</Th><Th><span className="sr-only">Actions</span></Th></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const v = displayValues(r);
                  const open = r.infoRequests.find((q) => !q.response);
                  return (
                    <Tr key={r.id}>
                      <Td className="max-w-[460px]">
                        <Link to={`/ingestion/${r.id}`} className="line-clamp-2 font-semibold hover:text-brand">{v.title}</Link>
                        <div className="text-xs text-ink-3"><span className="num">{r.id}</span> · {state.users.find((u) => u.id === r.createdBy)?.name}</div>
                        {open && <div className="mt-1 text-xs font-semibold text-alert-ink">Info requested: “{open.message}”</div>}
                      </Td>
                      <Td className="hidden md:table-cell"><Badge tone="outline">{r.source}</Badge></Td>
                      <Td className="hidden whitespace-nowrap text-ink-3 lg:table-cell">{relTime(r.createdAt)}</Td>
                      <Td><StatusBadge status={r.status} /></Td>
                      <Td className="text-right">
                        {r.status === 'processing' && Date.now() - new Date(r.createdAt).getTime() > 60000 ? (
                          <Button size="sm" variant="ghost" onClick={() => actions.completeExtraction(r.id)}><RefreshCw /> Retry extraction</Button>
                        ) : (
                          <Button asChild size="sm" variant="ghost"><Link to={`/ingestion/${r.id}`}>Inspect <ArrowRight /></Link></Button>
                        )}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          )}
          <p className="mt-3 text-xs text-ink-3">Showing {rows.length} records · seeded records dated from {fmtDate('2026-08-04')}.</p>
        </PanelBody>
      </Panel>
    </div>
  );
}

export function Ingestion() {
  const { can, state, me } = useStore();
  const [sp, setSp] = useSearchParams();
  const canImport = can('ingest.import');
  const canUpload = can('ingest.upload');
  const tab = sp.get('tab') ?? (canImport ? 'openalex' : canUpload ? 'upload' : 'submissions');
  const myInfo = state.records.filter((r) => r.createdBy === me.id && r.infoRequests.some((q) => !q.response)).length;
  return (
    <Page>
      <PageHeader title="Evidence ingestion" description="Bring evidence in from OpenAlex or by upload. Every record then passes through AI extraction and independent human validation before it reaches the library." />
      <PipelineStrip />
      <Tabs value={tab} onValueChange={(v) => setSp({ tab: v })}>
        <TabsList label="Ingestion" className="mb-3.5 rounded-t-panel bg-white px-3">
          {canImport && <TabsTrigger value="openalex"><Database />Import from OpenAlex</TabsTrigger>}
          {canUpload && <TabsTrigger value="upload"><Upload />Upload evidence</TabsTrigger>}
          <TabsTrigger value="submissions" count={myInfo || undefined}>Submissions</TabsTrigger>
        </TabsList>
        {canImport && <TabsContent value="openalex"><OpenAlexImport /></TabsContent>}
        {canUpload && <TabsContent value="upload"><UploadEvidence /></TabsContent>}
        <TabsContent value="submissions"><Submissions /></TabsContent>
      </Tabs>
    </Page>
  );
}
