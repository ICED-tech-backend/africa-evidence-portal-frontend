import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Globe2, X } from 'lucide-react';
import { useStore } from '@/app/store';
import { Page, PageHeader } from '@/components/ui/page';
import { Panel, PanelBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Notice } from '@/components/ui/feedback';
import { Segmented, Select } from '@/components/ui/form';
import { Dialog } from '@/components/ui/dialog';
import { DESIGN_GROUPS, MAP_COLS, MAP_ROWS, gapMatrix, EMPTY_FILTERS, applyFilters, type GapCell } from '@/domain/selectors';
import { displayValues } from '@/domain/workflow';
import { CURRENT_TAXONOMY_VERSION } from '@/data/taxonomy';
import { cn, uniq } from '@/utils';
import { useMedia } from '@/hooks/useMedia';

const RAMP = [
  { min: 1, bg: '#E6EDFF', fg: '#1D47C8', label: '1' },
  { min: 2, bg: '#C9D5FA', fg: '#1D47C8', label: '2' },
  { min: 3, bg: '#8FA8F3', fg: '#16181D', label: '3' },
  { min: 4, bg: '#2152E8', fg: '#FFFFFF', label: '4+' },
];
const rampFor = (n: number) => [...RAMP].reverse().find((r) => n >= r.min);

const COUNTRIES = ['Ghana', 'Nigeria', 'Senegal', 'Ethiopia', 'Kenya', 'Rwanda', 'Tanzania', 'Uganda'];
const SECTORS = ['Education', 'Health', 'Agriculture', 'Social protection', 'WASH', 'Livelihoods & finance'];
const INT_SECTOR_GROUP: Record<string, string> = {
  'Cash transfers': 'Social protection', 'School feeding': 'Education', 'Teacher training': 'Education', 'Digital learning': 'Education',
  'Community health workers': 'Health', 'Mobile health (mHealth)': 'Health', 'Agricultural extension': 'Agriculture', 'Microfinance & savings groups': 'Livelihoods & finance', 'WASH infrastructure': 'WASH',
};

export function EvidenceGapMap() {
  const { state } = useStore();
  const desktop = useMedia('(min-width: 1280px)');
  const [sp] = useSearchParams();
  const [axis, setAxis] = useState<'io' | 'cs'>('io');
  const [mode, setMode] = useState<'count' | 'design'>('count');
  const [f, setF] = useState({ country: '', sector: '', population: '', studyDesign: '', collection: 'col-pilot' });
  const [sel, setSel] = useState<{ row: string; col: string } | null>(() => (sp.get('row') && sp.get('col') ? { row: sp.get('row')!, col: sp.get('col')! } : null));

  const verified = useMemo(() => state.records.filter((r) => r.status === 'verified' && r.collectionId === f.collection), [state.records, f.collection]);
  const filtered = useMemo(
    () => applyFilters(verified, {
      ...EMPTY_FILTERS,
      country: f.country ? [f.country] : [], sector: f.sector ? [f.sector] : [], population: f.population ? [f.population] : [], studyDesign: f.studyDesign ? [f.studyDesign] : [],
    }),
    [verified, f],
  );
  const rows = axis === 'io' ? MAP_ROWS : COUNTRIES;
  const cols = axis === 'io' ? MAP_COLS : SECTORS;
  const matrix = useMemo(() => gapMatrix(filtered, rows, cols, axis === 'io' ? 'intervention' : 'country', axis === 'io' ? 'outcome' : 'sector'), [filtered, rows, cols, axis]);
  const cell: GapCell | undefined = sel ? matrix.flat().find((c) => c.row === sel.row && c.col === sel.col) : undefined;
  const gaps = matrix.flat().filter((c) => !c.records.length).length;
  const pops = uniq(verified.map((r) => displayValues(r).population)).sort();
  const designs = uniq(verified.map((r) => displayValues(r).studyDesign)).sort();

  const studies = (
    cell && (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-ink-3"><span className="num font-semibold text-ink">{cell.records.length}</span> verified record{cell.records.length === 1 ? '' : 's'}{(f.country || f.sector || f.population || f.studyDesign) && ' with current filters'}</p>
        {cell.records.length === 0 ? (
          <div className="gap-hatch rounded-2xl p-5 text-sm">
            <p className="font-semibold">Evidence gap</p>
            <p className="mt-1 text-ink-2">No verified record in this collection links <strong>{cell.row}</strong> to <strong>{cell.col}</strong>. This may reflect a true gap or incomplete searching — check records still in review before drawing conclusions.</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {cell.records.map((r) => {
              const v = displayValues(r);
              return (
                <li key={r.id}>
                  <Link to={`/library/${r.id}`} className="flex flex-col gap-1 rounded-2xl border border-line-soft p-3.5 hover:border-brand-line hover:shadow-lift">
                    <span className="line-clamp-2 text-sm font-semibold">{v.title}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-xs text-ink-3">{v.country} · {v.year} <Badge tone="brand" className="ml-auto">{v.studyDesign}</Badge></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {axis === 'io' && cell.records.length > 0 && (
          <Button asChild size="sm"><Link to={`/transferability?intervention=${encodeURIComponent(cell.row)}`}><Globe2 /> Transferability for {cell.row}</Link></Button>
        )}
        <Button asChild variant="ghost" size="sm"><Link to={`/library?${axis === 'io' ? `intervention=${encodeURIComponent(cell.row)}&outcome=${encodeURIComponent(cell.col)}` : `country=${encodeURIComponent(cell.row)}&sector=${encodeURIComponent(cell.col)}`}`}>Open in library <ArrowRight /></Link></Button>
      </div>
    )
  );

  return (
    <Page>
      <PageHeader
        title="Evidence gap map"
        description="Verified evidence only. The same records power the library, so counts always match. Click any cell to see the studies behind it."
        actions={<><Badge tone="outline">Taxonomy {CURRENT_TAXONOMY_VERSION} · draft</Badge><Badge tone="demo">Illustrative data</Badge></>}
      />
      <Panel className="mb-3.5 flex flex-wrap items-end gap-3 p-4">
        <Segmented label="Map axes" value={axis} onChange={(v) => { setAxis(v); setSel(null); }} options={[{ value: 'io', label: 'Intervention × outcome' }, { value: 'cs', label: 'Country × sector' }]} />
        <Segmented label="Cell display" value={mode} onChange={setMode} options={[{ value: 'count', label: 'Counts' }, { value: 'design', label: 'By design' }]} />
        <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:w-auto lg:flex-1 lg:flex-wrap lg:justify-end">
          <Select aria-label="Collection" value={f.collection} onChange={(e) => setF({ ...f, collection: e.target.value })} className="h-9 w-full lg:w-auto lg:max-w-[230px]">
            {state.collections.map((c) => <option key={c.id} value={c.id} disabled={c.status === 'planned'}>{c.name}{c.status === 'planned' ? ' (planned)' : ''}</option>)}
          </Select>
          {axis === 'io' && <Select aria-label="Country" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} className="h-9 w-full lg:w-auto lg:max-w-[230px]"><option value="">All countries</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</Select>}
          {axis === 'io' && <Select aria-label="Sector" value={f.sector} onChange={(e) => setF({ ...f, sector: e.target.value })} className="h-9 w-full lg:w-auto lg:max-w-[230px]"><option value="">All sectors</option>{SECTORS.map((c) => <option key={c}>{c}</option>)}</Select>}
          <Select aria-label="Population" value={f.population} onChange={(e) => setF({ ...f, population: e.target.value })} className="h-9 w-full lg:w-auto lg:max-w-[230px]"><option value="">All populations</option>{pops.map((c) => <option key={c}>{c}</option>)}</Select>
          <Select aria-label="Study design" value={f.studyDesign} onChange={(e) => setF({ ...f, studyDesign: e.target.value })} className="h-9 w-full lg:w-auto lg:max-w-[230px]"><option value="">All designs</option>{designs.map((c) => <option key={c}>{c}</option>)}</Select>
        </div>
      </Panel>

      <div className="flex gap-3.5">
        <Panel className="min-w-0 flex-1 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-2">
            <span><span className="num font-semibold text-ink">{filtered.length}</span> verified records · <span className="num font-semibold text-ink">{gaps}</span> empty cells</span>
            <span className="flex items-center gap-1.5"><span className="gap-hatch inline-block size-4 rounded border border-line" />Gap (0)</span>
            {mode === 'count'
              ? RAMP.map((r) => <span key={r.label} className="flex items-center gap-1.5"><span className="inline-block size-4 rounded" style={{ background: r.bg }} />{r.label}</span>)
              : DESIGN_GROUPS.map((g) => <span key={g.label} className="flex items-center gap-1.5"><span className="inline-block size-3 rounded-full" style={{ background: g.color }} />{g.label}</span>)}
          </div>
          <div className="scroll-thin overflow-x-auto pb-2">
            <table className="w-full min-w-[660px] border-separate border-spacing-1">
              <caption className="sr-only">Evidence gap map: {axis === 'io' ? 'interventions by outcomes' : 'countries by sectors'}</caption>
              <thead>
                <tr>
                  <th className="w-[170px] text-left align-bottom text-[11px] font-bold uppercase tracking-wider text-ink-3">{axis === 'io' ? 'Intervention ↓ / Outcome →' : 'Country ↓ / Sector →'}</th>
                  {cols.map((c) => <th key={c} scope="col" className="px-1 pb-1 text-center align-bottom text-xs font-semibold leading-tight text-ink-2">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row, i) => (
                  <tr key={rows[i]}>
                    <th scope="row" className="pr-2 text-left text-sm font-semibold leading-tight">
                      {rows[i]}
                      {axis === 'io' && <span className="block text-[11px] font-normal text-ink-3">{INT_SECTOR_GROUP[rows[i]]}</span>}
                    </th>
                    {row.map((c) => {
                      const n = c.records.length;
                      const r = rampFor(n);
                      const on = sel?.row === c.row && sel?.col === c.col;
                      return (
                        <td key={c.col} className="p-0">
                          <button
                            type="button"
                            onClick={() => setSel(on ? null : { row: c.row, col: c.col })}
                            aria-pressed={on}
                            aria-label={`${c.row} × ${c.col}: ${n ? `${n} verified record${n > 1 ? 's' : ''}` : 'evidence gap, no verified records'}`}
                            className={cn('flex h-12 w-full items-center justify-center rounded-xl text-[15px] font-medium transition', !n && 'gap-hatch', on && 'ring-2 ring-ink ring-offset-2', 'hover:brightness-95')}
                            style={n && mode === 'count' ? { background: r?.bg, color: r?.fg } : n ? { background: '#F7F8FA' } : undefined}
                          >
                            {n === 0 ? <span className="text-[11px] font-semibold text-ink-3">Gap</span> : mode === 'count' ? <span className="num">{n}</span> : (
                              <span className="flex flex-wrap items-center justify-center gap-1 px-1">
                                {c.byDesign.map((k, gi) => k > 0 && <span key={gi} className="num grid place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: DESIGN_GROUPS[gi].color, width: 14 + k * 4, height: 14 + k * 4 }} title={`${DESIGN_GROUPS[gi].label}: ${k}`}>{k}</span>)}
                              </span>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Notice tone="info" className="mt-3">Empty cells mean no <em>verified</em> record in this collection — not that no evidence exists anywhere. Records still in review are excluded until validated.</Notice>
        </Panel>
        {cell && desktop && (
          <aside className="w-[330px] shrink-0">
            <Panel className="sticky top-3 max-h-[calc(100vh-24px)] overflow-y-auto scroll-thin">
              <div className="flex items-start gap-2 border-b border-line-soft p-5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-3">Cell</p>
                  <h2 className="text-lg font-medium leading-snug">{cell.row} × {cell.col}</h2>
                </div>
                <Button size="icon-sm" aria-label="Close" onClick={() => setSel(null)}><X /></Button>
              </div>
              <PanelBody className="pt-4">{studies}</PanelBody>
            </Panel>
          </aside>
        )}
      </div>
      {!desktop && <Dialog open={!!cell} onOpenChange={(o) => !o && setSel(null)} side title={cell ? `${cell.row} × ${cell.col}` : ''}>{studies}</Dialog>}
    </Page>
  );
}
