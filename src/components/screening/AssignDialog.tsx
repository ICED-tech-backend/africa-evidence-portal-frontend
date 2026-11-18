import { useMemo, useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { useStore } from '@/app/store';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, Notice, useToast } from '@/components/ui/feedback';
import { Field, Select } from '@/components/ui/form';
import { displayValues, suggestedReviewers } from '@/domain/workflow';
import { reviewerWorkload } from '@/domain/selectors';
import { cn } from '@/utils';
import type { EvidenceRecord } from '@/types';

export function AssignDialog({ record, open, onOpenChange }: { record: EvidenceRecord; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { state, actions } = useStore();
  const toast = useToast();
  const v = displayValues(record);
  const required = suggestedReviewers(record, state.policy);
  const existing = state.assignments.filter((a) => a.recordId === record.id);
  const wl = useMemo(() => reviewerWorkload(state.users, state.assignments).filter((w) => w.user.status === 'active'), [state.users, state.assignments]);
  const ranked = [...wl].sort((a, b) => Number(b.user.domains.includes(v.sector)) - Number(a.user.domains.includes(v.sector)) || a.open - b.open);
  const [sel, setSel] = useState<string[]>(() => ranked.filter((w) => w.user.id !== record.createdBy).slice(0, Math.max(0, required - existing.length)).map((w) => w.user.id));
  const [due, setDue] = useState('7');
  const need = Math.max(0, required - existing.length);

  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      wide
      title={`Assign reviewers · ${record.id}`}
      description={v.title}
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            variant="primary"
            disabled={sel.length < need || sel.length === 0}
            onClick={() => {
              actions.assignReviewers(record.id, sel, due === 'none' ? null : Number(due));
              onOpenChange(false);
              toast(<>{sel.length} reviewer{sel.length > 1 ? 's' : ''} assigned to {record.id}. Reviews are independent and blind.</>);
            }}
          >
            <Check /> Assign {sel.length || ''}
          </Button>
        </>
      }
    >
      <Notice tone="info" className="mb-4">
        Policy (demonstration setting) requires <strong>{required} independent review{required > 1 ? 's' : ''}</strong> for this record
        {state.policy.reviewCoveragePct < 100 && required === 1 ? ' — it falls in the single-review route under the current coverage setting.' : '.'}
        {existing.length > 0 && ` ${existing.length} already assigned.`}
      </Notice>
      <ul className="flex flex-col gap-2">
        {ranked.map((w) => {
          const on = sel.includes(w.user.id);
          const already = existing.some((a) => a.reviewerId === w.user.id);
          const conflict = w.user.id === record.createdBy;
          const match = w.user.domains.includes(v.sector);
          return (
            <li key={w.user.id}>
              <button
                type="button"
                disabled={already || conflict}
                aria-pressed={on}
                onClick={() => toggle(w.user.id)}
                className={cn('flex w-full items-center gap-3 rounded-2xl border p-3 text-left disabled:cursor-not-allowed disabled:opacity-55', on ? 'border-brand bg-brand-soft/50' : 'border-line-soft hover:border-brand-line')}
              >
                <span className={cn('grid size-5 shrink-0 place-items-center rounded-md border', on ? 'border-brand bg-brand text-white' : 'border-line')}>{on && <Check className="size-3.5" />}</span>
                <Avatar initials={w.user.initials} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{w.user.name}</span>
                  <span className="block text-xs text-ink-3">{w.user.domains.join(', ') || 'No domains'} · {w.open} open · {w.done} done</span>
                </span>
                {match && <Badge tone="ok">Domain match</Badge>}
                {already && <Badge tone="outline">Assigned</Badge>}
                {conflict && <Badge tone="alert"><AlertTriangle />Uploaded this</Badge>}
              </button>
            </li>
          );
        })}
      </ul>
      <Field label="Review deadline" htmlFor="due" className="mt-4 max-w-xs">
        <Select id="due" value={due} onChange={(e) => setDue(e.target.value)}>
          <option value="none">No deadline</option>
          <option value="7">7 days</option>
          <option value="14">14 days</option>
        </Select>
      </Field>
    </Dialog>
  );
}
