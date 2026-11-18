import type { ReactNode } from 'react';
import { cn } from '@/utils';

export function PageHeader({ title, description, actions, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end gap-4 px-1 pb-5 pt-1">
      <div className="min-w-[min(100%,18rem)] flex-1">
        {eyebrow && <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-3">{eyebrow}</div>}
        <h1 className="text-[26px] font-medium leading-tight tracking-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-3xl text-sm text-ink-3">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-[1400px]', className)}>{children}</div>;
}
