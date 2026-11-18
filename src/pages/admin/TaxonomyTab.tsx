import { useMemo, useState } from 'react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useStore } from '@/app/store';
import { TAXONOMY_CATEGORIES, TAXONOMY_VERSIONS } from '@/data/taxonomy';
import { Panel, PanelBody, PanelHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Notice, useToast } from '@/components/ui/feedback';
import { Dialog } from '@/components/ui/dialog';
import { countBy, cn, fmtDate } from '@/utils';
import type { TaxonomyCategoryId, TaxonomyTerm } from '@/types';

const STATUS_TONE = { active: 'ok', draft: 'outline', deprecated: 'bad' } as const;

export function TaxonomyTab() {
  const { state, actions, can } = useStore();
  const toast = useToast();
  const [cat, setCat] = useState<TaxonomyCategoryId>('intervention');
  const [q, setQ] = useState('');
  const [showDeprecated, setShowDeprecated] = useState(true);
  const [adding, setAdding] = useState(false);
  const [nt, setNt] = useState({ label: '', parentId: '', definition: '' });
  const editable = can('admin.taxonomy.edit');
  const terms = state.taxonomy.filter((t) => t.category === cat && (showDeprecated || t.status !== 'deprecated'));
  const allInCat = state.taxonomy.filter((t) => t.category === cat);
  const versionCounts = useMemo(() => countBy(state.records, (r) => r.taxonomyVersion), [state.records]);
  const usage = useMemo(() => {
    const field = TAXONOMY_CATEGORIES.find((c) => c.id === cat)!.field as 'country';
    return countBy(state.records.filter((r) => r.final), (r) => (r.final as Record<string, string>)[field]);
  }, [state.records, cat]);

  const matches = (t: TaxonomyTerm) => !q || t.label.toLowerCase().includes(q.toLowerCase());
  const roots = terms.filter((t) => !t.parentId || !terms.some((p) => p.id === t.parentId));

  const Node = ({ t, depth }: { t: TaxonomyTerm; depth: number }) => {
    const kids = terms.filter((c) => c.parentId === t.id);
    const visible = matches(t) || kids.some((k) => matches(k) || terms.some((g) => g.parentId === k.id && matches(g)));
    if (!visible) return null;
    return (
      <li>
        <div className={cn('flex flex-wrap items-center gap-2 rounded-xl px-2 py-2 hover:bg-sunken', t.status === 'deprecated' && 'opacity-70')} style={{ paddingLeft: 8 + depth * 22 }}>
          {kids.length ? <ChevronRight className="size-4 rotate-90 text-ink-3" /> : <span className="w-4" />}
          <span className={cn('text-sm', t.status === 'deprecated' ? 'line-through' : 'font-medium', matches(t) && q && 'bg-warn-soft')}>{t.label}</span>
          <Badge tone={STATUS_TONE[t.status]}>{t.status}</Badge>
          <span className="text-xs text-ink-3">since {t.since}</span>
          {t.replacedBy && <span className="text-xs text-ink-3">→ use “{t.replacedBy}”</span>}
          {usage[t.label] ? <span className="num text-xs text-ink-3">· {usage[t.label]} verified record{usage[t.label] > 1 ? 's' : ''}</span> : null}
          {editable && t.status === 'draft' && (
            <span className="ml-auto flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => { actions.updateTerm(t.id, { status: 'deprecated' }); toast(`“${t.label}” marked deprecated.`, 'info'); }}>Deprecate</Button>
            </span>
          )}
          {editable && t.status === 'deprecated' && !t.replacedBy && (
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => actions.updateTerm(t.id, { status: 'draft' })}>Restore to draft</Button>
          )}
        </div>
        {t.definition && <p className="pb-1 text-xs text-ink-3" style={{ paddingLeft: 38 + depth * 22 }}>{t.definition}</p>}
        {kids.length > 0 && <ul>{kids.map((k) => <Node key={k.id} t={k} depth={depth + 1} />)}</ul>}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-3.5">
      <Notice tone="prototype" title="Draft taxonomy — not finalised">
        Terms are illustrative examples for demonstration. The agreed AEP taxonomy is still being developed; nothing here is a final decision. Activating terms for classification is reserved for the taxonomy governance process (not in Alpha).
      </Notice>
      <div className="grid gap-3.5 xl:grid-cols-[260px_minmax(0,1fr)_300px]">
        <Panel className="h-fit p-2">
          <ul className="flex flex-col gap-0.5" aria-label="Taxonomy categories">
            {TAXONOMY_CATEGORIES.map((c) => (
              <li key={c.id}>
                <button onClick={() => setCat(c.id)} aria-current={cat === c.id} className={cn('flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold', cat === c.id ? 'bg-brand text-white' : 'text-ink-2 hover:bg-sunken')}>
                  {c.label}<span className="num text-xs opacity-80">{state.taxonomy.filter((t) => t.category === c.id).length}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelHeader
            title={TAXONOMY_CATEGORIES.find((c) => c.id === cat)?.label}
            description={TAXONOMY_CATEGORIES.find((c) => c.id === cat)?.description}
            actions={editable && <Button size="sm" variant="primary" onClick={() => { setNt({ label: '', parentId: '', definition: '' }); setAdding(true); }}><Plus /> Add draft term</Button>}
          />
          <PanelBody>
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                <Input aria-label="Search terms" placeholder="Search terms" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
              </div>
              <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" className="size-4 accent-brand" checked={showDeprecated} onChange={(e) => setShowDeprecated(e.target.checked)} />Show deprecated</label>
            </div>
            <ul>{roots.map((t) => <Node key={t.id} t={t} depth={0} />)}</ul>
            <p className="mt-3 text-xs text-ink-3">{allInCat.filter((t) => t.status === 'active').length} active · {allInCat.filter((t) => t.status === 'draft').length} draft · {allInCat.filter((t) => t.status === 'deprecated').length} deprecated</p>
          </PanelBody>
        </Panel>
        <Panel className="h-fit">
          <PanelHeader title="Versions" description="Each record stores the version used to classify it." />
          <PanelBody>
            <ol className="flex flex-col gap-3">
              {[...TAXONOMY_VERSIONS].reverse().map((v) => (
                <li key={v.id} className="rounded-2xl border border-line-soft p-3">
                  <div className="flex items-center gap-2"><span className="font-semibold">{v.id}</span><Badge tone={v.status === 'in_use' ? 'ok' : v.status === 'draft' ? 'outline' : 'neutral'}>{v.status.replace('_', ' ')}</Badge></div>
                  <p className="mt-1 text-xs text-ink-3">{fmtDate(v.date)} · {v.notes}</p>
                  <p className="num mt-1 text-xs font-semibold text-ink-2">{versionCounts[v.id] ?? 0} records classified</p>
                </li>
              ))}
            </ol>
          </PanelBody>
        </Panel>
      </div>
      <Dialog
        open={adding}
        onOpenChange={setAdding}
        title="Add draft term"
        description="Draft terms are proposals for the next taxonomy version and are not used for classification until approved."
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" disabled={!nt.label.trim()} onClick={() => { actions.addTerm({ category: cat, label: nt.label.trim(), parentId: nt.parentId || null, status: 'draft', since: 'v0.3', definition: nt.definition.trim() || undefined }); setAdding(false); toast(`Draft term “${nt.label}” added to v0.3.`); }}>Add draft term</Button></>}
      >
        <div className="flex flex-col gap-3">
          <Field label="Label" htmlFor="nt-l"><Input id="nt-l" value={nt.label} onChange={(e) => setNt({ ...nt, label: e.target.value })} /></Field>
          <Field label="Parent (optional)" htmlFor="nt-p">
            <Select id="nt-p" value={nt.parentId} onChange={(e) => setNt({ ...nt, parentId: e.target.value })}>
              <option value="">None (top level)</option>
              {(cat === 'intervention' ? state.taxonomy.filter((t) => t.category === 'sector' || t.category === 'intervention') : allInCat).filter((t) => t.status !== 'deprecated').map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </Select>
          </Field>
          <Field label="Definition" htmlFor="nt-d"><Input id="nt-d" value={nt.definition} onChange={(e) => setNt({ ...nt, definition: e.target.value })} /></Field>
        </div>
      </Dialog>
    </div>
  );
}
