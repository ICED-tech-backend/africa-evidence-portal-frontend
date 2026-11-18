import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils';

export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <section className={cn('rounded-panel bg-surface', className)} {...props} />;
}

export function PanelHeader({ title, description, actions, className, as: H = 'h2' }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string; as?: 'h2' | 'h3' }) {
  return (
    <div className={cn('flex flex-wrap items-start gap-3 px-5 pt-5 pb-3', className)}>
      <div className="min-w-0 flex-1">
        <H className="text-lg font-medium leading-snug">{title}</H>
        {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function PanelBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 pb-5', className)} {...props} />;
}

export function Stat({ label, value, hint, tone = 'ink', icon }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'ink' | 'brand' | 'warn' | 'alert' | 'ok' | 'bad'; icon?: ReactNode }) {
  const toneCls = { ink: 'text-ink', brand: 'text-brand-ink', warn: 'text-warn-ink', alert: 'text-alert-ink', ok: 'text-ok-ink', bad: 'text-bad-ink' }[tone];
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-2xl border border-line-soft bg-white p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-ink-3 [&_svg]:size-4">{icon}{label}</div>
      <div className={cn('num text-3xl font-medium leading-none', toneCls)}>{value}</div>
      {hint && <div className="text-xs text-ink-3">{hint}</div>}
    </div>
  );
}
