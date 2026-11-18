import * as T from '@radix-ui/react-tabs';
import type { ReactNode } from 'react';
import { cn } from '@/utils';

export const Tabs = T.Root;
export const TabsContent = T.Content;

export function TabsList({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <T.List aria-label={label} className={cn('scroll-thin flex gap-1 overflow-x-auto border-b border-line', className)}>
      {children}
    </T.List>
  );
}

export function TabsTrigger({ value, children, count }: { value: string; children: ReactNode; count?: number }) {
  return (
    <T.Trigger
      value={value}
      className="-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-semibold text-ink-3 hover:text-ink data-[state=active]:border-brand data-[state=active]:text-ink [&_svg]:size-4"
    >
      {children}
      {count !== undefined && <span className="num rounded-full bg-sunken px-2 text-xs text-ink-2">{count}</span>}
    </T.Trigger>
  );
}
