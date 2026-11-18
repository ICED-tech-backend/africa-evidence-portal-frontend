/**
 * Shared domain types for the AEP Alpha UI.
 * These mirror the shapes a future Django REST API is expected to return,
 * so services can swap the mock implementation for HTTP calls without UI changes.
 */

// ---------- People, roles, permissions ----------

export type RoleId =
  | 'system_admin'
  | 'evidence_manager'
  | 'curator'
  | 'expert_reviewer'
  | 'adjudicator'
  | 'sme'
  | 'evidence_user';

export type Permission =
  | 'dashboard.view'
  | 'ingest.upload'
  | 'ingest.import'
  | 'ingest.view_own'
  | 'ingest.view_all'
  | 'extraction.edit'
  | 'review.perform'
  | 'review.assign'
  | 'review.monitor'
  | 'review.view_comparison'
  | 'adjudicate.perform'
  | 'sme.domain_input'
  | 'library.view_published'
  | 'library.view_internal'
  | 'gapmap.view'
  | 'transfer.use'
  | 'reports.view'
  | 'reports.generate'
  | 'reports.internal'
  | 'assistant.use'
  | 'admin.users'
  | 'admin.validation'
  | 'admin.taxonomy.view'
  | 'admin.taxonomy.edit'
  | 'admin.collections'
  | 'admin.audit'
  | 'admin.legal'
  | 'admin.settings'
  | 'metrics.view';

export interface Role {
  id: RoleId;
  name: string;
  short: string;
  description: string;
}

/** role -> permissions. Editable in Administration (demo only). */
export type PermissionMatrix = Record<RoleId, Permission[]>;

export type AccountStatus = 'active' | 'invited' | 'suspended';

export interface User {
  id: string;
  name: string;
  title: string;
  organisation: string;
  email: string;
  roles: RoleId[];
  /** Sector domains for reviewers / SMEs. */
  domains: string[];
  status: AccountStatus;
  initials: string;
  /** Short line used in the demo switcher. */
  persona: string;
}

// ---------- Taxonomy ----------

export type TaxonomyCategoryId =
  | 'geography'
  | 'sector'
  | 'intervention'
  | 'outcome'
  | 'population'
  | 'study_design';

export type TermStatus = 'active' | 'draft' | 'deprecated';

export interface TaxonomyTerm {
  id: string;
  category: TaxonomyCategoryId;
  label: string;
  parentId: string | null;
  status: TermStatus;
  definition?: string;
  /** Version in which the term was introduced. */
  since: string;
  /** For deprecated terms, the replacement. */
  replacedBy?: string;
}

export interface TaxonomyVersion {
  id: string; // e.g. 'v0.2'
  label: string;
  status: 'superseded' | 'in_use' | 'draft';
  date: string;
  notes: string;
}

// ---------- Evidence ----------

export type FieldKey =
  | 'title'
  | 'authors'
  | 'year'
  | 'country'
  | 'sector'
  | 'intervention'
  | 'outcome'
  | 'population'
  | 'studyDesign';

export type FieldValues = Record<FieldKey, string>;

export type EvidenceSource = 'OpenAlex' | 'Upload';

export type RecordStatus =
  | 'processing' // file received, extraction running (mock)
  | 'extracted' // AI extraction complete, awaiting reviewer assignment
  | 'needs_info' // returned to curator with a question
  | 'in_review' // reviewers assigned, independent review in progress
  | 'awaiting_adjudication' // reviewers disagree
  | 'verified' // passed validation per policy
  | 'excluded'; // judged ineligible per policy

export interface AIFieldSuggestion {
  value: string;
  confidence: number; // 0..1
}

export interface AIClassification {
  extractor: string; // always labelled as mock in the Alpha
  taxonomyVersion: string;
  extractedAt: string;
  fields: Record<FieldKey, AIFieldSuggestion>;
}

export interface EvidenceCollection {
  id: string;
  name: string;
  description: string;
  owner: string;
  status: 'active' | 'planned';
}

export interface InfoRequest {
  id: string;
  fromId: string;
  message: string;
  at: string;
  response?: string;
  respondedAt?: string;
}

export interface EvidenceRecord {
  id: string;
  source: EvidenceSource;
  sourceRef: string; // OpenAlex id or filename
  fileType: string; // pdf, docx, ...
  doi: string | null;
  abstract: string;
  collectionId: string;
  pubType: string;
  language: string;
  createdBy: string;
  createdAt: string;
  status: RecordStatus;
  /** Final, human-validated values (set on verification or adjudication). */
  final: FieldValues | null;
  /** Curator corrections made before review (pre-screen QA). */
  curatorEdits: Partial<FieldValues>;
  ai: AIClassification;
  taxonomyVersion: string;
  verifiedAt?: string;
  qcSampled?: boolean;
  duplicateOf?: string;
  duplicateResolved?: 'confirmed' | 'kept';
  infoRequests: InfoRequest[];
  /** Number of independent reviews required, fixed when reviewers are assigned. */
  requiredReviews?: number;
  /** Mandatory-field differences resolved without adjudication are never allowed; this lists non-blocking differences. */
  nonBlockingDiffs?: FieldKey[];
  exclusionReason?: string;
  domainNotes: { userId: string; at: string; text: string }[];
}

// ---------- Review ----------

export type ReviewSlot = 'A' | 'B' | 'C';
export type AssignmentStatus = 'pending' | 'draft' | 'submitted';
export type FieldAction = 'approve' | 'edit' | 'reject';
export type Eligibility = 'include' | 'exclude';

export interface FieldDecision {
  action: FieldAction;
  /** value after the reviewer's decision ('' when rejected with no replacement) */
  value: string;
}

export interface ReviewAssignment {
  id: string;
  recordId: string;
  reviewerId: string;
  slot: ReviewSlot;
  assignedBy: string;
  assignedAt: string;
  dueDate?: string;
  status: AssignmentStatus;
}

export interface ReviewDecision {
  assignmentId: string;
  recordId: string;
  reviewerId: string;
  fields: Partial<Record<FieldKey, FieldDecision>>;
  eligibility: Eligibility | null;
  exclusionReason?: string;
  notes: string;
  savedAt: string;
  submittedAt?: string;
  /** Mock timing for future evaluation of validation effort. */
  secondsSpent?: number;
}

export type ResolutionSource = 'A' | 'B' | 'AI' | 'custom';

export interface AdjudicationDecision {
  recordId: string;
  adjudicatorId: string;
  fields: Record<FieldKey, { value: string; source: ResolutionSource }>;
  eligibility: Eligibility;
  rationale: string;
  decidedAt: string;
}

export interface Disagreement {
  field: FieldKey | 'eligibility';
  values: { slot: ReviewSlot; value: string }[];
}

// ---------- Audit ----------

export type AuditAction =
  | 'upload'
  | 'import'
  | 'ai_extraction'
  | 'metadata_edit'
  | 'reviewer_assigned'
  | 'review_saved'
  | 'review_submitted'
  | 'agreement'
  | 'disagreement'
  | 'adjudication'
  | 'verified'
  | 'excluded'
  | 'info_requested'
  | 'info_provided'
  | 'policy_changed'
  | 'role_changed'
  | 'taxonomy_changed'
  | 'qc_sampled';

export interface AuditEvent {
  id: string;
  at: string;
  actorId: string; // user id or 'system'
  action: AuditAction;
  recordId?: string;
  detail: string;
}

// ---------- Validation policy ----------

export interface ValidationPolicy {
  requiredReviewers: 1 | 2 | 3;
  /** Share of records that receive the full independent-review route. Meaning still to be agreed. */
  reviewCoveragePct: number;
  /** How disagreements on mandatory fields are resolved. Only 'adjudicator' is implemented in the Alpha. */
  escalation: 'adjudicator' | 'third_reviewer';
  aiConfidenceFlag: number; // flag fields below this confidence
  mandatoryFields: FieldKey[];
  qcSamplingPct: number;
  blindReview: true;
  allowAdjudicatorWhoReviewed: boolean;
  autoPublishVerified: boolean;
  /** Labelling: none of these values are approved production rules. */
  status: 'demonstration';
  updatedAt: string;
  updatedBy: string;
}

// ---------- Transferability ----------

export type TransferDimension =
  | 'relevance'
  | 'complexity'
  | 'cost'
  | 'importance'
  | 'effect_size'
  | 'context';

export interface TargetContext {
  id: string;
  name: string;
  country: string;
  kind: 'country' | 'city';
}

/** User-entered assumptions about the target context (never presented as data). */
export interface ContextAssumptions {
  populationSimilarity: 1 | 2 | 3;
  deliveryCapacity: 1 | 2 | 3;
  costLevel: 1 | 2 | 3;
  policyPriority: 1 | 2 | 3;
  implementationComplexity: 1 | 2 | 3;
}

export interface TransferDimensionResult {
  dimension: TransferDimension;
  label: string;
  rating: 'favourable' | 'mixed' | 'unfavourable' | 'unknown';
  basis: 'source evidence' | 'target assumption' | 'both';
  rationale: string;
}

export interface TransferabilityResult {
  engine: string;
  recordIds: string[];
  target: TargetContext;
  overall: 'higher' | 'moderate' | 'lower' | 'insufficient';
  dimensions: TransferDimensionResult[];
  limitations: string[];
  generatedAt: string;
}

// ---------- Reports ----------

export type ReportType =
  | 'evidence_summary'
  | 'gap_report'
  | 'inventory'
  | 'policy_brief'
  | 'screening_progress'
  | 'validation_quality';

export interface EvidenceFilters {
  q: string;
  country: string[];
  sector: string[];
  intervention: string[];
  outcome: string[];
  population: string[];
  studyDesign: string[];
  source: string[];
  status: RecordStatus[];
  yearFrom: number;
  yearTo: number;
}
