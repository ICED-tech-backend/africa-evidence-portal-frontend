/**
 * Validation workflow rules — pure functions, no React.
 * These encode the two-reviewer independent validation model and are the place a Django
 * backend would mirror (the server must be the real authority in production).
 */
import type {
  AdjudicationDecision, Disagreement, EvidenceRecord, FieldKey, FieldValues, ReviewAssignment, ReviewDecision, ValidationPolicy,
} from '@/types';
import { FIELD_KEYS } from '@/data/fields';

export function norm(v: string | undefined | null) {
  return (v ?? '').trim().toLowerCase();
}

/** The value a record currently shows before human validation (AI suggestion, overridden by curator corrections). */
export function workingValues(rec: EvidenceRecord): FieldValues {
  const o = {} as FieldValues;
  FIELD_KEYS.forEach((k) => {
    o[k] = rec.curatorEdits[k] ?? rec.ai.fields[k].value;
  });
  return o;
}

/** Values shown to evidence users: final if validated, otherwise working values. */
export function displayValues(rec: EvidenceRecord): FieldValues {
  return rec.final ?? workingValues(rec);
}

export interface CompletenessResult {
  complete: boolean;
  missing: string[];
}

export function decisionCompleteness(d: Pick<ReviewDecision, 'fields' | 'eligibility' | 'exclusionReason'>): CompletenessResult {
  const missing: string[] = [];
  if (!d.eligibility) missing.push('Eligibility decision');
  if (d.eligibility === 'exclude') {
    if (!d.exclusionReason || !d.exclusionReason.trim()) missing.push('Exclusion reason');
    return { complete: missing.length === 0, missing };
  }
  FIELD_KEYS.forEach((k) => {
    const f = d.fields[k];
    if (!f) missing.push(k);
    else if (f.action === 'reject' && !f.value.trim()) missing.push(`${k} (rejected without a replacement value)`);
  });
  return { complete: missing.length === 0, missing };
}

export function submittedFor(recordId: string, assignments: ReviewAssignment[], decisions: ReviewDecision[]) {
  const subs = assignments.filter((a) => a.recordId === recordId && a.status === 'submitted');
  return subs
    .map((a) => ({ assignment: a, decision: decisions.find((d) => d.assignmentId === a.id && d.submittedAt) }))
    .filter((x): x is { assignment: ReviewAssignment; decision: ReviewDecision } => !!x.decision);
}

export function compareDecisions(entries: { assignment: ReviewAssignment; decision: ReviewDecision }[], policy: ValidationPolicy) {
  const blocking: Disagreement[] = [];
  const nonBlocking: Disagreement[] = [];
  const elig = entries.map((e) => ({ slot: e.assignment.slot, value: e.decision.eligibility ?? '' }));
  const eligAgree = new Set(elig.map((e) => e.value)).size === 1;
  if (!eligAgree) blocking.push({ field: 'eligibility', values: elig });
  const allExclude = eligAgree && elig[0]?.value === 'exclude';
  if (!allExclude) {
    FIELD_KEYS.forEach((k) => {
      const vals = entries.map((e) => ({ slot: e.assignment.slot, value: e.decision.fields[k]?.value ?? '' }));
      if (new Set(vals.map((v) => norm(v.value))).size > 1) {
        (policy.mandatoryFields.includes(k) ? blocking : nonBlocking).push({ field: k, values: vals });
      }
    });
  }
  return { blocking, nonBlocking, allExclude };
}

export type Evaluation =
  | { outcome: 'pending'; submitted: number; required: number }
  | { outcome: 'verified'; final: FieldValues; nonBlocking: FieldKey[] }
  | { outcome: 'excluded'; reason: string }
  | { outcome: 'adjudication'; disagreements: Disagreement[] };

/**
 * Decide what happens to a record after a review is submitted.
 * Never verifies a record until the required number of independent reviews is in.
 */
export function evaluateRecord(
  rec: EvidenceRecord,
  assignments: ReviewAssignment[],
  decisions: ReviewDecision[],
  policy: ValidationPolicy,
): Evaluation {
  const required = rec.requiredReviews ?? policy.requiredReviewers;
  const entries = submittedFor(rec.id, assignments, decisions);
  if (entries.length < required) return { outcome: 'pending', submitted: entries.length, required };
  const { blocking, nonBlocking, allExclude } = compareDecisions(entries, policy);
  if (blocking.length) return { outcome: 'adjudication', disagreements: blocking };
  if (allExclude) {
    return { outcome: 'excluded', reason: entries.map((e) => e.decision.exclusionReason).filter(Boolean).join(' / ') || 'Excluded by reviewers' };
  }
  // all mandatory fields agree; non-blocking differences keep Reviewer A's value (open product decision)
  const first = [...entries].sort((a, b) => a.assignment.slot.localeCompare(b.assignment.slot))[0];
  const final = {} as FieldValues;
  FIELD_KEYS.forEach((k) => {
    final[k] = first.decision.fields[k]?.value ?? '';
  });
  return { outcome: 'verified', final, nonBlocking: nonBlocking.map((d) => d.field as FieldKey) };
}

/** Current disagreements for a record in adjudication (computed, not stored). */
export function disagreementsFor(rec: EvidenceRecord, assignments: ReviewAssignment[], decisions: ReviewDecision[], policy: ValidationPolicy) {
  return compareDecisions(submittedFor(rec.id, assignments, decisions), policy);
}

export function canAdjudicate(userId: string, recordId: string, assignments: ReviewAssignment[], policy: ValidationPolicy): { ok: boolean; reason?: string } {
  if (policy.allowAdjudicatorWhoReviewed) return { ok: true };
  const reviewed = assignments.some((a) => a.recordId === recordId && a.reviewerId === userId);
  return reviewed ? { ok: false, reason: 'You reviewed this record, so policy requires a different adjudicator.' } : { ok: true };
}

export function adjudicationFinal(a: AdjudicationDecision): FieldValues {
  const o = {} as FieldValues;
  FIELD_KEYS.forEach((k) => {
    o[k] = a.fields[k].value;
  });
  return o;
}

/** Records route: under <100% coverage, some records take a single-review route (one interpretation; not agreed). */
export function suggestedReviewers(rec: EvidenceRecord, policy: ValidationPolicy): number {
  if (policy.reviewCoveragePct >= 100) return policy.requiredReviewers;
  const bucket = (parseInt(rec.id.replace(/\D/g, ''), 10) * 37) % 100;
  return bucket < policy.reviewCoveragePct ? policy.requiredReviewers : 1;
}

export function isQcSampled(rec: EvidenceRecord, policy: ValidationPolicy): boolean {
  const bucket = (parseInt(rec.id.replace(/\D/g, ''), 10) * 53 + 11) % 100;
  return bucket < policy.qcSamplingPct;
}

export const STATUS_META: Record<EvidenceRecord['status'], { label: string; tone: 'neutral' | 'brand' | 'warn' | 'alert' | 'ok' | 'bad' | 'ai'; stage: number; help: string }> = {
  processing: { label: 'Processing', tone: 'neutral', stage: 1, help: 'File received; mock extraction running.' },
  extracted: { label: 'Awaiting assignment', tone: 'ai', stage: 2, help: 'AI suggestions ready; reviewers not yet assigned.' },
  needs_info: { label: 'Info requested', tone: 'alert', stage: 2, help: 'Returned to the curator with a question.' },
  in_review: { label: 'In independent review', tone: 'warn', stage: 3, help: 'Reviewers are working independently.' },
  awaiting_adjudication: { label: 'Needs adjudication', tone: 'alert', stage: 4, help: 'Reviewers disagree on a mandatory field or eligibility.' },
  verified: { label: 'Verified', tone: 'ok', stage: 5, help: 'Passed validation under the current policy.' },
  excluded: { label: 'Excluded', tone: 'bad', stage: 5, help: 'Judged ineligible by reviewers or adjudicator.' },
};
