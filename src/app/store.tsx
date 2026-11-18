/**
 * Demo application store.
 * Local state + localStorage persistence only. Mutations go through `actions`, which call the
 * pure workflow rules in src/domain. In a Django build, each action becomes a service call and the
 * server's response replaces local state.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import type {
  AdjudicationDecision, AuditEvent, EvidenceCollection, EvidenceRecord, FieldKey, FieldValues, Permission, PermissionMatrix,
  ReviewAssignment, ReviewDecision, RoleId, TaxonomyTerm, User, ValidationPolicy,
} from '@/types';
import { DEFAULT_MATRIX, DEFAULT_USER_ID, SEED_USERS, permissionsFor } from '@/data/people';
import { SEED_TAXONOMY, CURRENT_TAXONOMY_VERSION } from '@/data/taxonomy';
import { DEFAULT_POLICY, SEED_COLLECTIONS, buildSeed, mockAI, mockAbstract } from '@/data/seed';
import { evaluateRecord, adjudicationFinal, isQcSampled } from '@/domain/workflow';
import { FIELD_LABEL } from '@/data/fields';
import { nowISO, uid, daysFromNow } from '@/utils';

const STORAGE_KEY = 'aep-alpha-demo-v1';

export interface AppState {
  version: 1;
  currentUserId: string;
  users: User[];
  matrix: PermissionMatrix;
  records: EvidenceRecord[];
  assignments: ReviewAssignment[];
  decisions: ReviewDecision[];
  adjudications: AdjudicationDecision[];
  audit: AuditEvent[];
  policy: ValidationPolicy;
  taxonomy: TaxonomyTerm[];
  collections: EvidenceCollection[];
  nextRecordNo: number;
}

function initialState(): AppState {
  const seed = buildSeed();
  return {
    version: 1,
    currentUserId: DEFAULT_USER_ID,
    users: SEED_USERS,
    matrix: DEFAULT_MATRIX,
    records: seed.records,
    assignments: seed.assignments,
    decisions: seed.decisions,
    adjudications: [],
    audit: seed.audit,
    policy: DEFAULT_POLICY,
    taxonomy: SEED_TAXONOMY,
    collections: SEED_COLLECTIONS,
    nextRecordNo: 101,
  };
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as AppState;
      if (s && s.version === 1 && Array.isArray(s.records)) return s;
    }
  } catch {
    /* storage unavailable */
  }
  return initialState();
}

type Updater = (s: AppState) => AppState;
function reducer(s: AppState, fn: Updater | { reset: true }): AppState {
  if ('reset' in fn) return initialState();
  return fn(s);
}

function addAudit(s: AppState, e: Omit<AuditEvent, 'id' | 'at'> & { at?: string }): AppState {
  return { ...s, audit: [{ id: uid('ev'), at: e.at ?? nowISO(), ...e }, ...s.audit] };
}

function patchRecord(s: AppState, id: string, fn: (r: EvidenceRecord) => EvidenceRecord): AppState {
  return { ...s, records: s.records.map((r) => (r.id === id ? fn({ ...r }) : r)) };
}

export interface NewEvidenceInput {
  source: 'OpenAlex' | 'Upload';
  sourceRef: string;
  fileType: string;
  doi: string | null;
  truth: FieldValues; // what the mock extractor will (mostly) suggest
  collectionId: string;
  abstract?: string;
}

interface Ctx {
  state: AppState;
  me: User;
  perms: Set<Permission>;
  can: (p: Permission) => boolean;
  user: (id: string) => User | undefined;
  actions: ReturnType<typeof makeActions>;
}

const StoreContext = createContext<Ctx | null>(null);

function makeActions(dispatch: (u: Updater | { reset: true }) => void, getState: () => AppState) {
  const actions = {
    reset: () => dispatch({ reset: true }),
    switchUser: (id: string) => dispatch((s) => ({ ...s, currentUserId: id })),

    /** Ingest new records (OpenAlex import or upload). Returns the new ids. Extraction completes after a short mock delay. */
    ingest: (items: NewEvidenceInput[]): string[] => {
      const start = getState().nextRecordNo;
      const ids = items.map((_, i) => `AEP-${String(start + i).padStart(4, '0')}`);
      dispatch((s0) => {
        let s = s0;
        const at = nowISO();
        const made: EvidenceRecord[] = items.map((it, i) => {
          const n = start + i;
          const id = ids[i];
          const ai = mockAI(n + 17, it.truth, CURRENT_TAXONOMY_VERSION, at, it.source);
          if (it.source === 'Upload' && it.truth.authors === '') {
            ai.fields.authors = { value: 'Not detected', confidence: 0.31 };
            ai.fields.year = { value: '', confidence: 0.22 };
          }
          return {
            id, source: it.source, sourceRef: it.sourceRef, fileType: it.fileType, doi: it.doi,
            abstract: it.abstract ?? mockAbstract(it.truth), collectionId: it.collectionId, pubType: it.source === 'Upload' ? 'Report' : 'Journal article',
            language: 'English', createdBy: s.currentUserId, createdAt: at, status: 'processing', final: null, curatorEdits: {}, ai,
            taxonomyVersion: CURRENT_TAXONOMY_VERSION, infoRequests: [], domainNotes: [],
          };
        });
        s = { ...s, records: [...made, ...s.records.filter((r) => !ids.includes(r.id))], nextRecordNo: Math.max(s.nextRecordNo, start + items.length) };
        made.forEach((r) => {
          s = addAudit(s, { actorId: s.currentUserId, action: r.source === 'Upload' ? 'upload' : 'import', recordId: r.id, detail: r.source === 'Upload' ? `Uploaded ${r.sourceRef}` : `Imported ${r.sourceRef} from OpenAlex (mock result)` });
        });
        return s;
      });
      ids.forEach((id, i) => {
        setTimeout(() => actions.completeExtraction(id), 1800 + i * 600);
      });
      return ids;
    },

    completeExtraction: (id: string) =>
      dispatch((s) => {
        const r = s.records.find((x) => x.id === id);
        if (!r || r.status !== 'processing') return s;
        let n = patchRecord(s, id, (x) => ({ ...x, status: 'extracted', ai: { ...x.ai, extractedAt: nowISO() } }));
        n = addAudit(n, { actorId: 'system', action: 'ai_extraction', recordId: id, detail: `Mock extraction completed with taxonomy ${r.taxonomyVersion}` });
        return n;
      }),

    curatorEdit: (id: string, field: FieldKey, value: string) =>
      dispatch((s) => {
        const r = s.records.find((x) => x.id === id);
        if (!r) return s;
        const before = r.curatorEdits[field] ?? r.ai.fields[field].value;
        if (before === value) return s;
        let n = patchRecord(s, id, (x) => ({ ...x, curatorEdits: { ...x.curatorEdits, [field]: value } }));
        n = addAudit(n, { actorId: s.currentUserId, action: 'metadata_edit', recordId: id, detail: `${FIELD_LABEL[field]}: “${before || '—'}” → “${value || '—'}” (pre-review correction)` });
        return n;
      }),

    resolveDuplicate: (id: string, how: 'confirmed' | 'kept') =>
      dispatch((s) => {
        let n = patchRecord(s, id, (x) => ({
          ...x, duplicateResolved: how,
          ...(how === 'confirmed' ? { status: 'excluded' as const, exclusionReason: `Duplicate of ${x.duplicateOf}` } : {}),
        }));
        if (how === 'confirmed') {
          n = { ...n, assignments: n.assignments.filter((a) => !(a.recordId === id && a.status !== 'submitted')) };
        }
        n = addAudit(n, { actorId: s.currentUserId, action: how === 'confirmed' ? 'excluded' : 'metadata_edit', recordId: id, detail: how === 'confirmed' ? 'Confirmed as duplicate and excluded; open assignments withdrawn' : 'Possible duplicate reviewed — kept as a separate record' });
        return n;
      }),

    assignReviewers: (recordId: string, reviewerIds: string[], dueInDays: number | null) =>
      dispatch((s) => {
        const r = s.records.find((x) => x.id === recordId);
        if (!r) return s;
        const existing = s.assignments.filter((a) => a.recordId === recordId);
        const slots = ['A', 'B', 'C'] as const;
        const at = nowISO();
        const fresh: ReviewAssignment[] = reviewerIds
          .filter((rid) => !existing.some((a) => a.reviewerId === rid))
          .map((reviewerId, i) => ({
            id: uid('as'), recordId, reviewerId, slot: slots[existing.length + i] ?? 'C', assignedBy: s.currentUserId, assignedAt: at,
            dueDate: dueInDays ? daysFromNow(dueInDays, 17) : undefined, status: 'pending',
          }));
        let n: AppState = { ...s, assignments: [...s.assignments, ...fresh] };
        n = patchRecord(n, recordId, (x) => ({ ...x, status: 'in_review', requiredReviews: existing.length + fresh.length }));
        fresh.forEach((a) => {
          const u = s.users.find((x) => x.id === a.reviewerId);
          n = addAudit(n, { actorId: s.currentUserId, action: 'reviewer_assigned', recordId, detail: `Reviewer ${a.slot} assigned: ${u?.name ?? a.reviewerId}` });
        });
        return n;
      }),

    saveDecision: (d: ReviewDecision, submit: boolean) =>
      dispatch((s) => {
        const a = s.assignments.find((x) => x.id === d.assignmentId);
        if (!a || a.status === 'submitted') return s;
        const at = nowISO();
        const dec: ReviewDecision = { ...d, savedAt: at, submittedAt: submit ? at : undefined };
        let n: AppState = {
          ...s,
          decisions: [...s.decisions.filter((x) => x.assignmentId !== d.assignmentId), dec],
          assignments: s.assignments.map((x) => (x.id === a.id ? { ...x, status: submit ? 'submitted' : 'draft' } : x)),
        };
        // log field edits/rejections made by the reviewer
        n = addAudit(n, { actorId: a.reviewerId, action: submit ? 'review_submitted' : 'review_saved', recordId: a.recordId, detail: submit ? `Reviewer ${a.slot} submitted independent review (${dec.eligibility})` : `Reviewer ${a.slot} saved a draft` });
        if (!submit) return n;
        const rec = n.records.find((x) => x.id === a.recordId)!;
        const ev = evaluateRecord(rec, n.assignments, n.decisions, n.policy);
        if (ev.outcome === 'pending') {
          return addAudit(n, { actorId: 'system', action: 'review_submitted', recordId: rec.id, detail: `${ev.submitted} of ${ev.required} required independent reviews received — record stays in review` });
        }
        if (ev.outcome === 'adjudication') {
          n = patchRecord(n, rec.id, (x) => ({ ...x, status: 'awaiting_adjudication' }));
          return addAudit(n, { actorId: 'system', action: 'disagreement', recordId: rec.id, detail: `Disagreement on ${ev.disagreements.map((d) => (d.field === 'eligibility' ? 'eligibility' : FIELD_LABEL[d.field])).join(', ')} — escalated to adjudication` });
        }
        if (ev.outcome === 'excluded') {
          n = patchRecord(n, rec.id, (x) => ({ ...x, status: 'excluded', exclusionReason: ev.reason, verifiedAt: at }));
          n = addAudit(n, { actorId: 'system', action: 'agreement', recordId: rec.id, detail: 'Independent reviews agree: exclude' });
          return addAudit(n, { actorId: 'system', action: 'excluded', recordId: rec.id, detail: `Excluded — ${ev.reason}` });
        }
        const qc = isQcSampled(rec, n.policy);
        n = patchRecord(n, rec.id, (x) => ({ ...x, status: 'verified', final: ev.final, verifiedAt: at, nonBlockingDiffs: ev.nonBlocking, qcSampled: qc }));
        n = addAudit(n, { actorId: 'system', action: 'agreement', recordId: rec.id, detail: `Independent reviews agree on all mandatory fields${ev.nonBlocking.length ? ` (non-blocking differences: ${ev.nonBlocking.map((k) => FIELD_LABEL[k]).join(', ')})` : ''}` });
        n = addAudit(n, { actorId: 'system', action: 'verified', recordId: rec.id, detail: `Verified under demonstration policy (${rec.requiredReviews ?? n.policy.requiredReviewers} independent review${(rec.requiredReviews ?? 2) > 1 ? 's' : ''})` });
        if (qc) n = addAudit(n, { actorId: 'system', action: 'qc_sampled', recordId: rec.id, detail: `Selected for quality-control sample (${n.policy.qcSamplingPct}%)` });
        return n;
      }),

    adjudicate: (a: Omit<AdjudicationDecision, 'decidedAt' | 'adjudicatorId'>) =>
      dispatch((s) => {
        const rec = s.records.find((x) => x.id === a.recordId);
        if (!rec || rec.status !== 'awaiting_adjudication') return s;
        const at = nowISO();
        const full: AdjudicationDecision = { ...a, adjudicatorId: s.currentUserId, decidedAt: at };
        let n: AppState = { ...s, adjudications: [...s.adjudications.filter((x) => x.recordId !== a.recordId), full] };
        if (a.eligibility === 'exclude') {
          n = patchRecord(n, rec.id, (x) => ({ ...x, status: 'excluded', exclusionReason: a.rationale, verifiedAt: at }));
          n = addAudit(n, { actorId: s.currentUserId, action: 'adjudication', recordId: rec.id, detail: `Adjudicated: exclude — ${a.rationale}` });
          return addAudit(n, { actorId: s.currentUserId, action: 'excluded', recordId: rec.id, detail: 'Excluded by adjudication' });
        }
        n = patchRecord(n, rec.id, (x) => ({ ...x, status: 'verified', final: adjudicationFinal(full), verifiedAt: at }));
        n = addAudit(n, { actorId: s.currentUserId, action: 'adjudication', recordId: rec.id, detail: `Adjudicated: include — ${a.rationale}` });
        return addAudit(n, { actorId: s.currentUserId, action: 'verified', recordId: rec.id, detail: 'Verified after adjudication' });
      }),

    requestInfo: (recordId: string, message: string) =>
      dispatch((s) => {
        let n = patchRecord(s, recordId, (x) => ({ ...x, status: x.status === 'extracted' ? 'needs_info' : x.status, infoRequests: [...x.infoRequests, { id: uid('ir'), fromId: s.currentUserId, message, at: nowISO() }] }));
        n = addAudit(n, { actorId: s.currentUserId, action: 'info_requested', recordId, detail: message });
        return n;
      }),

    respondInfo: (recordId: string, requestId: string, response: string) =>
      dispatch((s) => {
        let n = patchRecord(s, recordId, (x) => ({
          ...x,
          status: x.status === 'needs_info' ? 'extracted' : x.status,
          infoRequests: x.infoRequests.map((r) => (r.id === requestId ? { ...r, response, respondedAt: nowISO() } : r)),
        }));
        n = addAudit(n, { actorId: s.currentUserId, action: 'info_provided', recordId, detail: response });
        return n;
      }),

    addDomainNote: (recordId: string, text: string) =>
      dispatch((s) => patchRecord(s, recordId, (x) => ({ ...x, domainNotes: [...x.domainNotes, { userId: s.currentUserId, at: nowISO(), text }] }))),

    updatePolicy: (patch: Partial<ValidationPolicy>, summary: string) =>
      dispatch((s) => addAudit({ ...s, policy: { ...s.policy, ...patch, updatedAt: nowISO(), updatedBy: s.currentUserId } }, { actorId: s.currentUserId, action: 'policy_changed', detail: summary })),

    setUserRoles: (userId: string, roles: RoleId[]) =>
      dispatch((s) => {
        const u = s.users.find((x) => x.id === userId);
        const n = { ...s, users: s.users.map((x) => (x.id === userId ? { ...x, roles } : x)) };
        return addAudit(n, { actorId: s.currentUserId, action: 'role_changed', detail: `${u?.name}: roles set to ${roles.join(', ') || 'none'}` });
      }),

    setUserStatus: (userId: string, status: User['status']) =>
      dispatch((s) => ({ ...s, users: s.users.map((x) => (x.id === userId ? { ...x, status } : x)) })),

    setUserDomains: (userId: string, domains: string[]) =>
      dispatch((s) => ({ ...s, users: s.users.map((x) => (x.id === userId ? { ...x, domains } : x)) })),

    togglePermission: (role: RoleId, perm: Permission) =>
      dispatch((s) => {
        const has = s.matrix[role].includes(perm);
        const n = { ...s, matrix: { ...s.matrix, [role]: has ? s.matrix[role].filter((p) => p !== perm) : [...s.matrix[role], perm] } };
        return addAudit(n, { actorId: s.currentUserId, action: 'role_changed', detail: `Permission matrix: ${has ? 'removed' : 'granted'} ${perm} for ${role}` });
      }),

    addTerm: (term: Omit<TaxonomyTerm, 'id'>) =>
      dispatch((s) => addAudit({ ...s, taxonomy: [...s.taxonomy, { ...term, id: uid(term.category) }] }, { actorId: s.currentUserId, action: 'taxonomy_changed', detail: `Draft term added: ${term.label}` })),

    updateTerm: (id: string, patch: Partial<TaxonomyTerm>) =>
      dispatch((s) => {
        const t = s.taxonomy.find((x) => x.id === id);
        return addAudit({ ...s, taxonomy: s.taxonomy.map((x) => (x.id === id ? { ...x, ...patch } : x)) }, { actorId: s.currentUserId, action: 'taxonomy_changed', detail: `Term “${t?.label}” updated${patch.status ? ` (status: ${patch.status})` : ''}` });
      }),
  };
  return actions;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable: demo still works in memory */
    }
  }, [state]);

  const actions = useMemo(() => makeActions(dispatch, () => ref.current), []);

  const me = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const perms = useMemo(() => permissionsFor(me.roles, state.matrix), [me.roles, state.matrix]);
  const can = useCallback((p: Permission) => perms.has(p), [perms]);
  const user = useCallback((id: string) => state.users.find((u) => u.id === id), [state.users]);

  const value = useMemo(() => ({ state, me, perms, can, user, actions }), [state, me, perms, can, user, actions]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const c = useContext(StoreContext);
  if (!c) throw new Error('useStore outside provider');
  return c;
}
