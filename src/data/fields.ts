import type { FieldKey, TaxonomyCategoryId } from '@/types';

export interface FieldDef {
  key: FieldKey;
  label: string;
  group: 'Bibliographic' | 'Classification';
  taxonomy?: TaxonomyCategoryId;
  input: 'text' | 'number' | 'taxonomy';
}

export const FIELD_DEFS: FieldDef[] = [
  { key: 'title', label: 'Title', group: 'Bibliographic', input: 'text' },
  { key: 'authors', label: 'Authors', group: 'Bibliographic', input: 'text' },
  { key: 'year', label: 'Publication year', group: 'Bibliographic', input: 'number' },
  { key: 'country', label: 'Country / geography', group: 'Classification', taxonomy: 'geography', input: 'taxonomy' },
  { key: 'sector', label: 'Sector', group: 'Classification', taxonomy: 'sector', input: 'taxonomy' },
  { key: 'intervention', label: 'Intervention', group: 'Classification', taxonomy: 'intervention', input: 'taxonomy' },
  { key: 'outcome', label: 'Outcome', group: 'Classification', taxonomy: 'outcome', input: 'taxonomy' },
  { key: 'population', label: 'Population', group: 'Classification', taxonomy: 'population', input: 'taxonomy' },
  { key: 'studyDesign', label: 'Study design', group: 'Classification', taxonomy: 'study_design', input: 'taxonomy' },
];

export const FIELD_KEYS: FieldKey[] = FIELD_DEFS.map((f) => f.key);
export const FIELD_LABEL: Record<FieldKey, string> = Object.fromEntries(FIELD_DEFS.map((f) => [f.key, f.label])) as Record<FieldKey, string>;
export const CLASSIFICATION_KEYS: FieldKey[] = FIELD_DEFS.filter((f) => f.group === 'Classification').map((f) => f.key);
