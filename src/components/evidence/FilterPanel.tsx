import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { EvidenceFilters, EvidenceRecord } from '@/types';
import { facetCounts, type FacetKey } from '@/domain/selectors';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/form';
import { cn } from '@/utils';

const FACETS: { key: FacetKey; label: string }[] = [
  { key: 'country', label: 'Country' },
  { key: 'sector', label: 'Sector' },
  { key: 'intervention', label: 'Intervention' },
  { key: 'outcome', label: 'Outcome' },
  { key: 'population', label: 'Population' },
  { key: 'studyDesign', label: 'Study design' },
  { key: 'source', label: 'Evidence source' },
];

const YEARS = Array.from({ length: 17 }, (_, i) => 2010 + i);

export function FilterPanel({ records, filters, onChange }: { records: EvidenceRecord[]; filters: EvidenceFilters; onChange: (f: EvidenceFilters) => void }) {
  const [open, setOpen] = useState<Record<string, boolean>>({ country: true, sector: true, studyDesign: true });
  const toggle = (k: FacetKey, v: string) => {
    const cur = filters[k];
    onChange({ ...filters, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };
  return (
    <div className="flex flex-col gap-1">
      <fieldset className="border-b border-line-soft pb-4">
        <legend className="mb-2 text-sm font-semibold">Publication year</legend>
        <div className="flex items-center gap-2">
          <Select aria-label="From year" value={filters.yearFrom} onChange={(e) => onChange({ ...filters, yearFrom: +e.target.value })}>{YEARS.map((y) => <option key={y}>{y}</option>)}</Select>
          <span className="text-ink-3">–</span>
          <Select aria-label="To year" value={filters.yearTo} onChange={(e) => onChange({ ...filters, yearTo: +e.target.value })}>{YEARS.map((y) => <option key={y}>{y}</option>)}</Select>
        </div>
      </fieldset>
      {FACETS.map((f) => {
        const counts = facetCounts(records, filters, f.key);
        const all = Array.from(new Set([...Object.keys(counts), ...filters[f.key]])).sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0) || a.localeCompare(b));
        const isOpen = open[f.key] || filters[f.key].length > 0;
        return (
          <fieldset key={f.key} className="border-b border-line-soft py-2">
            <legend className="w-full">
              <button type="button" className="flex w-full items-center justify-between py-1.5 text-sm font-semibold" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [f.key]: !isOpen }))}>
                <span>{f.label}{filters[f.key].length > 0 && <span className="num ml-1.5 rounded-full bg-brand-soft px-1.5 text-xs text-brand-ink">{filters[f.key].length}</span>}</span>
                <ChevronDown className={cn('size-4 text-ink-3 transition-transform', isOpen && 'rotate-180')} />
              </button>
            </legend>
            {isOpen && (
              <ul className="mt-1 flex flex-col gap-0.5 pb-2">
                {all.map((v) => (
                  <li key={v}>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm hover:bg-sunken">
                      <input type="checkbox" className="size-4 accent-brand" checked={filters[f.key].includes(v)} onChange={() => toggle(f.key, v)} />
                      <span className="flex-1 truncate">{v}</span>
                      <span className="num text-xs text-ink-3">{counts[v] ?? 0}</span>
                    </label>
                  </li>
                ))}
                {!all.length && <li className="text-xs text-ink-3">No values</li>}
              </ul>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}

export function activeFilterCount(f: EvidenceFilters) {
  return FACETS.reduce((a, x) => a + f[x.key].length, 0) + (f.yearFrom !== 2010 || f.yearTo !== 2026 ? 1 : 0);
}

export function ClearFilters({ onClick }: { onClick: () => void }) {
  return <Button size="sm" variant="ghost" onClick={onClick}>Clear all</Button>;
}
