import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils';

export function Dialog({ open, onOpenChange, title, description, children, footer, wide, side }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean; side?: boolean;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink/30" />
        <D.Content
          className={cn(
            'fixed z-50 flex max-h-[92vh] flex-col bg-white shadow-pop focus:outline-none',
            side
              ? 'inset-y-0 right-0 max-h-none w-full max-w-[540px] sm:rounded-l-panel'
              : 'left-1/2 top-1/2 w-[calc(100vw-24px)] -translate-x-1/2 -translate-y-1/2 rounded-panel ' + (wide ? 'max-w-3xl' : 'max-w-lg'),
          )}
        >
          <div className="flex items-start gap-3 border-b border-line-soft px-5 py-4">
            <div className="min-w-0 flex-1">
              <D.Title className="font-display text-lg font-medium leading-snug">{title}</D.Title>
              {description ? <D.Description className="mt-0.5 text-sm text-ink-3">{description}</D.Description> : <D.Description className="sr-only">Dialog</D.Description>}
            </div>
            <D.Close className="grid size-9 shrink-0 place-items-center rounded-full border border-line hover:bg-sunken" aria-label="Close">
              <X className="size-4" />
            </D.Close>
          </div>
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line-soft px-5 py-3">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
