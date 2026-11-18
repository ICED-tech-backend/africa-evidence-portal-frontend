import type { HTMLAttributes, ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { CheckCircle2, CircleDashed, Clock3, FileSearch, GitMerge, HelpCircle, Loader2, Sparkles, XCircle } from 'lucide-react';
import { cn } from '@/utils';
import type { RecordStatus } from '@/types';
import { STATUS_META } from '@/domain/workflow';

export const badgeVariants = cva('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-3.5', {
  variants: {
    tone: {
      neutral: 'bg-sunken text-ink-2',
      brand: 'bg-brand-soft text-brand-ink',
      ok: 'bg-ok-soft text-ok-ink',
      warn: 'bg-warn-soft text-warn-ink',
      alert: 'bg-alert-soft text-alert-ink',
      bad: 'bg-bad-soft text-bad-ink',
      ai: 'bg-ai-soft text-ai-ink',
      outline: 'border border-line bg-white text-ink-2',
      demo: 'border border-dashed border-warn bg-warn-soft text-warn-ink uppercase tracking-wide text-[10px]',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export function Badge({ className, tone, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

const STATUS_ICON: Record<RecordStatus, ReactNode> = {
  processing: <Loader2 className="animate-spin" aria-hidden />,
  extracted: <Sparkles aria-hidden />,
  needs_info: <HelpCircle aria-hidden />,
  in_review: <Clock3 aria-hidden />,
  awaiting_adjudication: <GitMerge aria-hidden />,
  verified: <CheckCircle2 aria-hidden />,
  excluded: <XCircle aria-hidden />,
};

export function StatusBadge({ status, className }: { status: RecordStatus; className?: string }) {
  const m = STATUS_META[status];
  return (
    <Badge tone={m.tone} className={className} title={m.help}>
      {STATUS_ICON[status]}
      {m.label}
    </Badge>
  );
}

export function AiTag({ className }: { className?: string }) {
  return (
    <Badge tone="ai" className={cn('px-2', className)} title="AI suggestion (mock extractor) — not yet verified by a person">
      <Sparkles aria-hidden />AI
    </Badge>
  );
}

export function HumanTag({ className }: { className?: string }) {
  return (
    <Badge tone="ok" className={cn('px-2', className)} title="Value verified by human review">
      <CheckCircle2 aria-hidden />Verified
    </Badge>
  );
}

export function DraftTag({ children = 'Draft', className }: { children?: ReactNode; className?: string }) {
  return (
    <Badge tone="outline" className={className}>
      <CircleDashed aria-hidden />
      {children}
    </Badge>
  );
}

export function SourceTag({ source }: { source: string }) {
  return (
    <Badge tone="outline" className="px-2">
      <FileSearch aria-hidden />
      {source}
    </Badge>
  );
}
