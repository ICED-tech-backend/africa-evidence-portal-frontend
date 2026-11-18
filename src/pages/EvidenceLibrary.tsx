import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, LayoutGrid, List, Search, SlidersHorizontal } from 'lucide-react';
import { useStore } from '@/app/store';
import { Page, PageHeader } from '@/components/ui/page';
import { Panel } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { EmptyState, Notice } from '@/components/ui/feedback';
import { Segmented, Select } from '@/components/ui/form';
import { Dialog } from '@/components/ui/dialog';
import { Table, Td, Th, Tr } from '@/components/ui/table';
import { FilterPanel, activeFilterCount, ClearFilters } from '@/components/evidence/FilterPanel';
import { EMPTY_FILTERS, applyFilters, visibleRecords } from '@/domain/selectors';
import { displayValues } from '@/domain/workflow';
import { inventoryCsv } from '@/services/mock/reports';
import { EXPORT_VERB, exportText } from '@/utils';
import { useToast } from '@/components/ui/feedback';
import type { EvidenceFilters, RecordStatus } from '@/types';

const INTERNAL_STATUSES: { value: string; label: string; statuses: RecordStatus[] }[] = [
  { value: 'verified', label: 'Verified', statuses: ['verified'] },
  { value: 'review', label: 'Under review', statuses: ['in_review', 'awaiting_adjudication'] },
  { value: 'draft', label: 'Draft', statuses: ['processing', 'extracted', 'needs_info'] },
  { value: 'all', label: 'All', statuses: [] },
];

export function EvidenceLibrary() {
  const { state, can } = useStore();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const internal = can('library.view_internal');
  const [filters, setFilters] = useState<EvidenceFilters>(() => ({
    ...EMPTY_FILTERS,
    q: sp.get('q') ?? '',
    sector: sp.get('sector') ? [sp.get('sector')!] : [],
    intervention: sp.get('intervention') ? [sp.get('intervention')!] : [],
    outcome: sp.get('outcome') ? [sp.get('outcome')!] : [],
    country: sp.get('country') ? [sp.get('country')!] : [],
  }));
  const [statusView, setStatusView] = useState('verified');
  const [view, setView] = useState<'cards' | 'table'>('cards');
  const [sort, setSort] = useState('year');
  const [mobileFilters, setMobileFilters] = useState(false);

  const base = useMemo(() => {
    const vis = visibleRecords(state.records, internal).filter((r) => r.status !== 'excluded' || statusView === 'all');
    const st = INTERNAL_STATUSES.find((s) => s.value === statusView)!;
    return internal && st.statuses.length ? vis.filter((r) => st.statuses.includes(r.status)) : vis;
  }, [state.records, internal, statusView]);
  const results = useMemo(() => {
    const r = applyFilters(base, filters);
    return [...r].sort((a, b) => {
      const va = displayValues(a), vb = displayValues(b);
      if (sort === 'title') return va.title.localeCompare(vb.title);
      if (sort === 'recent') return (b.verifiedAt ?? b.createdAt).localeCompare(a.verifiedAt ?? a.createdAt);
      return +vb.year - +va.year;
    });
  }, [base, filters, sort]);

  const n = activeFilterCount(filters);
  const clear = () => { setFilters({ ...EMPTY_FILTERS }); setSp({}); };

  return (
    <Page>
      <PageHeader
        title="Evidence library"
        description={internal ? 'Verified evidence, plus draft and under-review records visible to your role.' : 'Verified evidence that has passed independent human validation.'}
        actions={<Button size="sm" onClick={async () => { const r = await exportText('aep-evidence-inventory.csv', inventoryCsv(results), 'text/csv'); if (r === 'copied') toast('CSV copied to clipboard.'); if (r === 'failed') toast('Couldn’t copy — your browser blocked clipboard access.', 'warn'); }}><Download /> {EXPORT_VERB} CSV ({results.length})</Button>}
      />
      <div className="flex gap-3.5">
        <aside className="hidden w-[280px] shrink-0 lg:block">
          <Panel className="sticky top-3 max-h-[calc(100vh-24px)] overflow-y-auto p-5 scroll-thin">
            <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-medium">Filters</h2>{n > 0 && <ClearFilters onClick={clear} />}</div>
            <FilterPanel records={base} filters={filters} onChange={setFilters} />
          </Panel>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <Panel className="flex flex-col gap-3 p-4">
            <form role="search" className="relative" onSubmit={(e) => e.preventDefault()}>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
              <label htmlFor="lib-q" className="sr-only">Search evidence</label>
              <input id="lib-q" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Search titles, authors, interventions, countries…" className="h-11 w-full rounded-xl border border-line pl-10 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" />
            </form>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" className="lg:hidden" onClick={() => setMobileFilters(true)}><SlidersHorizontal /> Filters{n ? ` (${n})` : ''}</Button>
              {internal && <Segmented size="sm" label="Validation status" value={statusView} onChange={setStatusView} options={INTERNAL_STATUSES.map((s) => ({ value: s.value, label: s.label }))} />}
              <span className="num text-sm text-ink-3">{results.length} record{results.length === 1 ? '' : 's'}</span>
              <div className="ml-auto flex items-center gap-2">
                <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className="h-8 w-auto text-xs">
                  <option value="year">Newest publication</option>
                  <option value="recent">Recently validated</option>
                  <option value="title">Title A–Z</option>
                </Select>
                <Segmented size="sm" label="View" value={view} onChange={setView} options={[{ value: 'cards', label: <LayoutGrid className="size-4" aria-label="Cards" /> }, { value: 'table', label: <List className="size-4" aria-label="Table" /> }]} />
              </div>
            </div>
            {n > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {(['country', 'sector', 'intervention', 'outcome', 'population', 'studyDesign', 'source'] as const).flatMap((k) => filters[k].map((v) => (
                  <button key={k + v} onClick={() => setFilters({ ...filters, [k]: filters[k].filter((x) => x !== v) })} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-ink hover:bg-brand-line" aria-label={`Remove filter ${v}`}>{v} ✕</button>
                )))}
                <ClearFilters onClick={clear} />
              </div>
            )}
          </Panel>

          {internal && statusView !== 'verified' && <Notice tone="warn">Records that are not verified are shown for internal work only. They are not visible to evidence users and must not be cited.</Notice>}

          {results.length === 0 ? (
            <EmptyState icon={<Search />} title="No records match" className="bg-white" action={<Button size="sm" onClick={clear}>Clear filters</Button>}>
              This may be a genuine evidence gap in the collection, or the filters may be too narrow.
            </EmptyState>
          ) : view === 'cards' ? (
            <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {results.map((r) => {
                const v = displayValues(r);
                return (
                  <li key={r.id}>
                    <Link to={`/library/${r.id}`} className="flex h-full flex-col gap-3 rounded-[18px] border border-line-soft bg-white p-4 transition hover:border-brand-line hover:shadow-lift">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={r.status} />
                        <span className="num ml-auto text-xs text-ink-3">{r.id}</span>
                      </div>
                      <p className="line-clamp-3 font-semibold leading-snug">{v.title}</p>
                      <p className="text-xs text-ink-3">{v.authors} · {v.year}</p>
                      <div className="mt-auto flex flex-wrap gap-1.5">
                        <Badge tone="outline">{v.country}</Badge>
                        <Badge tone="outline">{v.intervention}</Badge>
                        <Badge tone="outline">{v.outcome}</Badge>
                        <Badge tone="brand">{v.studyDesign}</Badge>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Panel className="p-2">
              <Table>
                <thead><tr><Th>Title</Th><Th>Year</Th><Th className="hidden md:table-cell">Country</Th><Th className="hidden lg:table-cell">Intervention</Th><Th className="hidden lg:table-cell">Outcome</Th><Th className="hidden md:table-cell">Design</Th><Th>Status</Th></tr></thead>
                <tbody>
                  {results.map((r) => {
                    const v = displayValues(r);
                    return (
                      <Tr key={r.id}>
                        <Td className="max-w-[380px]"><Link to={`/library/${r.id}`} className="line-clamp-2 font-semibold hover:text-brand">{v.title}</Link></Td>
                        <Td className="num">{v.year}</Td>
                        <Td className="hidden md:table-cell">{v.country}</Td>
                        <Td className="hidden lg:table-cell">{v.intervention}</Td>
                        <Td className="hidden lg:table-cell">{v.outcome}</Td>
                        <Td className="hidden md:table-cell">{v.studyDesign}</Td>
                        <Td><StatusBadge status={r.status} /></Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </Table>
            </Panel>
          )}
        </div>
      </div>
      <Dialog open={mobileFilters} onOpenChange={setMobileFilters} side title="Filters" footer={<><ClearFilters onClick={clear} /><Button variant="primary" onClick={() => setMobileFilters(false)}>Show {results.length} results</Button></>}>
        <FilterPanel records={base} filters={filters} onChange={setFilters} />
      </Dialog>
    </Page>
  );
}
