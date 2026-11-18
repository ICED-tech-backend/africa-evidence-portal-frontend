import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, FlaskConical, Info, X } from 'lucide-react';
import { cn } from '@/utils';

export function EmptyState({ icon, title, children, action, className }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-6 py-10 text-center', className)}>
      {icon && <div className="grid size-11 place-items-center rounded-full bg-sunken text-ink-3 [&_svg]:size-5">{icon}</div>}
      <p className="font-semibold">{title}</p>
      {children && <div className="max-w-md text-sm text-ink-3">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

type Tone = 'info' | 'prototype' | 'warn' | 'ok';
const NOTICE: Record<Tone, { cls: string; icon: ReactNode }> = {
  info: { cls: 'bg-brand-soft text-brand-ink border-brand-line', icon: <Info aria-hidden /> },
  prototype: { cls: 'bg-warn-soft text-warn-ink border-warn-line', icon: <FlaskConical aria-hidden /> },
  warn: { cls: 'bg-alert-soft text-alert-ink border-alert-line', icon: <AlertTriangle aria-hidden /> },
  ok: { cls: 'bg-ok-soft text-ok-ink border-ok-line', icon: <CheckCircle2 aria-hidden /> },
};

export function Notice({ tone = 'info', title, children, className }: { tone?: Tone; title?: ReactNode; children?: ReactNode; className?: string }) {
  const n = NOTICE[tone];
  return (
    <div className={cn('flex gap-3 rounded-2xl border px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0', n.cls, className)} role="note">
      {n.icon}
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'mt-0.5', 'leading-relaxed')}>{children}</div>}
      </div>
    </div>
  );
}

export function Progress({ value, max = 100, className, tone = 'brand', label }: { value: number; max?: number; className?: string; tone?: 'brand' | 'ok' | 'warn'; label: string }) {
  const w = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className={cn('h-2 w-full overflow-hidden rounded-full bg-sunken', className)}>
      <div className={cn('h-full rounded-full transition-all', { brand: 'bg-brand', ok: 'bg-ok', warn: 'bg-warn' }[tone])} style={{ width: `${w}%` }} />
    </div>
  );
}

/** AI confidence: number + 3-segment meter + text level, never colour alone. */
export function Confidence({ value, flagBelow = 0.7, compact }: { value: number; flagBelow?: number; compact?: boolean }) {
  const level = value >= 0.85 ? 'High' : value >= flagBelow ? 'Medium' : 'Low';
  const segs = value >= 0.85 ? 3 : value >= flagBelow ? 2 : 1;
  const color = segs === 3 ? 'bg-ai' : segs === 2 ? 'bg-ai/60' : 'bg-alert';
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-3" title={`AI confidence ${Math.round(value * 100)}% (${level})`}>
      <span className="inline-flex gap-0.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn('h-2.5 w-1.5 rounded-sm', i < segs ? color : 'bg-line')} />
        ))}
      </span>
      <span className={cn('num', segs === 1 && 'font-semibold text-alert-ink')}>{Math.round(value * 100)}%</span>
      {!compact && <span className={cn(segs === 1 && 'font-semibold text-alert-ink')}>{level}</span>}
    </span>
  );
}

export function Avatar({ initials, className, tone = 'brand' }: { initials: string; className?: string; tone?: 'brand' | 'ok' | 'ai' | 'warn' | 'neutral' }) {
  const t = { brand: 'bg-brand-soft text-brand-ink', ok: 'bg-ok-soft text-ok-ink', ai: 'bg-ai-soft text-ai-ink', warn: 'bg-warn-soft text-warn-ink', neutral: 'bg-sunken text-ink-2' }[tone];
  return <span className={cn('inline-grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold', t, className)} aria-hidden>{initials}</span>;
}

// ---------- Toasts ----------
interface ToastItem { id: number; text: ReactNode; tone: 'ok' | 'info' | 'warn' }
const ToastCtx = createContext<(text: ReactNode, tone?: ToastItem['tone']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((text: ReactNode, tone: ToastItem['tone'] = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((xs) => [...xs.slice(-2), { id, text, tone }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 5200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:items-end" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={cn('pointer-events-auto flex max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-sm text-white shadow-pop', t.tone === 'warn' ? 'bg-alert-ink' : t.tone === 'info' ? 'bg-ink' : 'bg-ok-ink')}>
            <div className="min-w-0 flex-1">{t.text}</div>
            <button aria-label="Dismiss" onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))} className="opacity-80 hover:opacity-100"><X className="size-4" /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
