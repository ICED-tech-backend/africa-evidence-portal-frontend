import { useStore } from '@/app/store';
import type { AuditEvent } from '@/types';
import { fmtDateTime } from '@/utils';
import { cn } from '@/utils';

const ACTION_LABEL: Record<AuditEvent['action'], string> = {
  upload: 'Upload', import: 'Import', ai_extraction: 'AI extraction', metadata_edit: 'Metadata edit', reviewer_assigned: 'Reviewer assigned',
  review_saved: 'Draft saved', review_submitted: 'Review submitted', agreement: 'Agreement', disagreement: 'Disagreement', adjudication: 'Adjudication',
  verified: 'Verified', excluded: 'Excluded', info_requested: 'Info requested', info_provided: 'Info provided', policy_changed: 'Policy changed',
  role_changed: 'Roles changed', taxonomy_changed: 'Taxonomy changed', qc_sampled: 'QC sample',
};
const DOT: Partial<Record<AuditEvent['action'], string>> = {
  verified: 'bg-ok', agreement: 'bg-ok', disagreement: 'bg-alert', adjudication: 'bg-alert', excluded: 'bg-bad', ai_extraction: 'bg-ai', review_submitted: 'bg-warn',
};

export function actionLabel(a: AuditEvent['action']) {
  return ACTION_LABEL[a];
}

export function AuditTimeline({ events, showRecord }: { events: AuditEvent[]; showRecord?: boolean }) {
  const { user } = useStore();
  if (!events.length) return <p className="text-sm text-ink-3">No events recorded.</p>;
  return (
    <ol className="relative flex flex-col gap-3 pl-5 before:absolute before:bottom-1 before:left-[5px] before:top-1 before:w-px before:bg-line">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className={cn('absolute -left-5 top-1.5 size-[11px] rounded-full border-2 border-white', DOT[e.action] ?? 'bg-ink-3')} aria-hidden />
          <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="font-semibold">{ACTION_LABEL[e.action]}</span>
            {showRecord && e.recordId && <span className="num text-xs text-ink-3">{e.recordId}</span>}
            <span className="text-xs text-ink-3">{fmtDateTime(e.at)} · {e.actorId === 'system' ? 'System' : user(e.actorId)?.name ?? e.actorId}</span>
          </div>
          <p className="text-sm text-ink-2">{e.detail}</p>
        </li>
      ))}
    </ol>
  );
}
