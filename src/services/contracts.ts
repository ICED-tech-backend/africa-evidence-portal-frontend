/**
 * Service contracts. The Alpha ships mock implementations (src/services/mock/*).
 * A Django integration implements the same interfaces with HTTP calls, e.g.
 *   GET  /api/openalex/search?q=…        -> OpenAlexWork[]
 *   POST /api/transferability/assess     -> TransferabilityResult
 *   POST /api/assistant/ask              -> AssistantAnswer
 */
import type { ContextAssumptions, EvidenceRecord, FieldValues, TargetContext, TransferabilityResult } from '@/types';

export interface OpenAlexWork {
  openAlexId: string;
  doi: string | null;
  venue: string;
  citedBy: number;
  fields: FieldValues;
}

export interface OpenAlexService {
  readonly live: boolean;
  search(query: string): Promise<OpenAlexWork[]>;
}

export interface TransferabilityService {
  readonly engine: string;
  assess(input: { records: EvidenceRecord[]; target: TargetContext; assumptions: ContextAssumptions; intervention: string }): Promise<TransferabilityResult>;
}

export interface AssistantCitation {
  recordId: string;
  title: string;
  country: string;
  year: string;
  design: string;
}

export interface AssistantAnswer {
  engine: string;
  matched: { label: string; value: string }[];
  answer: string[];
  citations: AssistantCitation[];
  related: AssistantCitation[];
  limitations: string[];
}

export interface AssistantService {
  readonly engine: string;
  ask(question: string, verified: EvidenceRecord[]): Promise<AssistantAnswer>;
}
