import { cn } from '@/utils';

/** Simple accessible horizontal bar list (values also shown as text). */
export function BarList({ items, max, color = 'bg-brand', onSelect }: { items: { label: string; value: number; sub?: string }[]; max?: number; color?: string; onSelect?: (label: string) => void }) {
  const m = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((i) => {
        const Inner = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-ink-2">{i.label}</span>
              <span className="num shrink-0 font-medium">{i.value}{i.sub && <span className="ml-1 text-xs text-ink-3">{i.sub}</span>}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-sunken"><div className={cn('h-full rounded-full', color)} style={{ width: `${(i.value / m) * 100}%` }} /></div>
          </>
        );
        return (
          <li key={i.label}>
            {onSelect ? <button className="w-full rounded-lg text-left hover:bg-sunken/60" onClick={() => onSelect(i.label)}>{Inner}</button> : Inner}
          </li>
        );
      })}
    </ul>
  );
}

/** Stacked bar with a legend that repeats the numbers (no colour-only encoding). */
export function StackedBar({ parts, label }: { parts: { label: string; value: number; color: string; pattern?: boolean }[]; label: string }) {
  const total = parts.reduce((a, b) => a + b.value, 0) || 1;
  return (
    <div>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-sunken" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value}`).join(', ')}`}>
        {parts.map((p) => p.value > 0 && (
          <div key={p.label} className={cn('h-full border-r-2 border-white last:border-r-0', p.pattern && 'gap-hatch')} style={{ width: `${(p.value / total) * 100}%`, backgroundColor: p.pattern ? undefined : p.color }} title={`${p.label}: ${p.value}`} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-2">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-1.5">
            <span className={cn('size-2.5 rounded-sm', p.pattern && 'gap-hatch border border-line')} style={{ backgroundColor: p.pattern ? undefined : p.color }} aria-hidden />
            {p.label} <span className="num font-semibold text-ink">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Small vertical column chart for time series. */
export function Columns({ items, label }: { items: { label: string; value: number }[]; label: string }) {
  const m = Math.max(1, ...items.map((i) => i.value));
  return (
    <div role="img" aria-label={`${label}: ${items.map((i) => `${i.label} ${i.value}`).join(', ')}`}>
      <div className="flex h-28 items-end gap-2">
        {items.map((i) => (
          <div key={i.label} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className="num text-xs text-ink-2">{i.value || ''}</span>
            <div className="w-full max-w-[34px] rounded-t-md bg-brand" style={{ height: `${Math.max(i.value ? 6 : 2, (i.value / m) * 88)}px`, opacity: i.value ? 1 : 0.25 }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2">
        {items.map((i) => <span key={i.label} className="flex-1 truncate text-center text-[11px] text-ink-3">{i.label}</span>)}
      </div>
    </div>
  );
}
