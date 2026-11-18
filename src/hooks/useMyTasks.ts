import { useMemo } from 'react';
import { useStore } from '@/app/store';
import { canAdjudicate } from '@/domain/workflow';

/** Counts of things waiting for the current user (drives nav badges and dashboards). */
export function useMyTasks() {
  const { state, me, can } = useStore();
  return useMemo(() => {
    const myOpen = can('review.perform') ? state.assignments.filter((a) => a.reviewerId === me.id && a.status !== 'submitted' && state.records.find((r) => r.id === a.recordId)?.status === 'in_review') : [];
    const adj = can('adjudicate.perform')
      ? state.records.filter((r) => r.status === 'awaiting_adjudication' && canAdjudicate(me.id, r.id, state.assignments, state.policy).ok)
      : [];
    const toAssign = can('review.assign') ? state.records.filter((r) => r.status === 'extracted') : [];
    const infoForMe = can('ingest.upload') ? state.records.filter((r) => r.createdBy === me.id && r.infoRequests.some((q) => !q.response)) : [];
    return {
      myOpen,
      adj,
      toAssign,
      infoForMe,
      screening: myOpen.length + adj.length + toAssign.length,
      ingestion: infoForMe.length,
    };
  }, [state, me.id, can]);
}
