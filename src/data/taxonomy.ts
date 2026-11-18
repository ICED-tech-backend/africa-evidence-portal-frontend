import type { TaxonomyCategoryId, TaxonomyTerm, TaxonomyVersion } from '@/types';

/**
 * DRAFT taxonomy for demonstration only.
 * This is NOT the agreed AEP taxonomy. Terms are illustrative examples from health,
 * education, agriculture and development evaluation, structured so they can later be
 * loaded from a Django taxonomy endpoint and used by AI classification.
 */

export const TAXONOMY_CATEGORIES: { id: TaxonomyCategoryId; label: string; description: string; field: string }[] = [
  { id: 'geography', label: 'Geography', description: 'Region and country where the study was conducted.', field: 'country' },
  { id: 'sector', label: 'Sector', description: 'Broad policy sector.', field: 'sector' },
  { id: 'intervention', label: 'Intervention', description: 'What was implemented, grouped under its sector.', field: 'intervention' },
  { id: 'outcome', label: 'Outcome', description: 'What was measured, grouped by outcome domain.', field: 'outcome' },
  { id: 'population', label: 'Population', description: 'Who the intervention targeted.', field: 'population' },
  { id: 'study_design', label: 'Study design', description: 'Methodological design (methods fields).', field: 'studyDesign' },
];

export const TAXONOMY_VERSIONS: TaxonomyVersion[] = [
  { id: 'v0.1', label: 'v0.1 — initial working list', status: 'superseded', date: '2026-06-15', notes: 'First working list used for the MVP seed records.' },
  { id: 'v0.2', label: 'v0.2 — sector-grouped interventions', status: 'in_use', date: '2026-09-01', notes: 'Interventions grouped under sectors; outcome domains and digital learning added. Used for current classification.' },
  { id: 'v0.3', label: 'v0.3 — proposed changes', status: 'draft', date: '2026-10-20', notes: 'Proposes early childhood development, disability and refugee populations, systematic reviews; renames Water & sanitation to WASH.' },
];

export const CURRENT_TAXONOMY_VERSION = 'v0.2';

let n = 0;
const t = (
  category: TaxonomyCategoryId,
  label: string,
  parent: string | null = null,
  status: TaxonomyTerm['status'] = 'active',
  since = 'v0.1',
  extra: Partial<TaxonomyTerm> = {},
): TaxonomyTerm => ({ id: `${category}-${++n}`, category, label, parentId: parent, status, since, ...extra });

const geo: TaxonomyTerm[] = [];
const westAfrica = t('geography', 'West Africa', null, 'active', 'v0.1', { definition: 'ECOWAS member states (grouping provisional).' });
const eastAfrica = t('geography', 'East Africa', null, 'active', 'v0.1', { definition: 'EAC member states and Ethiopia (grouping provisional).' });
const central = t('geography', 'Central Africa', null, 'draft', 'v0.3');
geo.push(westAfrica, eastAfrica, central);
['Ghana', 'Nigeria', 'Senegal'].forEach((c) => geo.push(t('geography', c, westAfrica.id)));
['Kenya', 'Uganda', 'Rwanda', 'Tanzania', 'Ethiopia'].forEach((c) => geo.push(t('geography', c, eastAfrica.id)));
geo.push(t('geography', 'Cameroon', central.id, 'draft', 'v0.3'));

const sectors: Record<string, TaxonomyTerm> = {};
['Education', 'Health', 'Agriculture', 'Social protection', 'WASH', 'Livelihoods & finance'].forEach((s) => {
  sectors[s] = t('sector', s, null, 'active', s === 'WASH' ? 'v0.2' : 'v0.1');
});
const deprecatedWater = t('sector', 'Water & sanitation', null, 'deprecated', 'v0.1', { replacedBy: 'WASH' });

const interventions: TaxonomyTerm[] = [
  t('intervention', 'Cash transfers', sectors['Social protection'].id),
  t('intervention', 'School feeding', sectors['Education'].id),
  t('intervention', 'Teacher training', sectors['Education'].id, 'active', 'v0.1', { definition: 'In-service or pre-service teacher professional development, including coaching and structured pedagogy.' }),
  t('intervention', 'Digital learning', sectors['Education'].id, 'active', 'v0.2', { definition: 'Technology-supported teaching and learning (devices, radio, mobile, platforms).' }),
  t('intervention', 'Early childhood development', sectors['Education'].id, 'draft', 'v0.3', { definition: 'Pre-primary care and learning programmes. Proposed.' }),
  t('intervention', 'Community health workers', sectors['Health'].id),
  t('intervention', 'Mobile health (mHealth)', sectors['Health'].id),
  t('intervention', 'Agricultural extension', sectors['Agriculture'].id),
  t('intervention', 'Microfinance & savings groups', sectors['Livelihoods & finance'].id, 'active', 'v0.2'),
  t('intervention', 'Microcredit', sectors['Livelihoods & finance'].id, 'deprecated', 'v0.1', { replacedBy: 'Microfinance & savings groups' }),
  t('intervention', 'WASH infrastructure', sectors['WASH'].id),
];
// children of Cash transfers (proposed)
interventions.push(
  t('intervention', 'Conditional cash transfers', interventions[0].id, 'draft', 'v0.3'),
  t('intervention', 'Unconditional cash transfers', interventions[0].id, 'draft', 'v0.3'),
);

const eduOut = t('outcome', 'Education outcomes', null, 'active', 'v0.2');
const healthOut = t('outcome', 'Health & nutrition outcomes', null, 'active', 'v0.2');
const econOut = t('outcome', 'Economic & welfare outcomes', null, 'active', 'v0.2');
const outcomes: TaxonomyTerm[] = [
  eduOut, healthOut, econOut,
  t('outcome', 'Learning outcomes', eduOut.id),
  t('outcome', 'School enrolment & attendance', eduOut.id),
  t('outcome', 'Maternal & child health', healthOut.id),
  t('outcome', 'Child nutrition', healthOut.id),
  t('outcome', 'Household income', econOut.id),
  t('outcome', 'Food security', econOut.id),
];

const populations: TaxonomyTerm[] = [
  t('population', 'Children under 5'),
  t('population', 'School-age children'),
  t('population', 'Adolescent girls'),
  t('population', 'Women'),
  t('population', 'Smallholder farmers'),
  t('population', 'Low-income households'),
  t('population', 'Persons with disabilities', null, 'draft', 'v0.3'),
  t('population', 'Refugees & host communities', null, 'draft', 'v0.3'),
];

const experimental = t('study_design', 'Experimental', null);
const observational = t('study_design', 'Observational', null);
const designs: TaxonomyTerm[] = [
  experimental, observational,
  t('study_design', 'RCT', experimental.id, 'active', 'v0.1', { definition: 'Randomised controlled trial, individual or cluster.' }),
  t('study_design', 'Quasi-experimental', experimental.id, 'active', 'v0.1', { definition: 'Non-random comparison design, e.g. DiD, RDD, matching.' }),
  t('study_design', 'Cohort', observational.id),
  t('study_design', 'Cross-sectional', observational.id),
  t('study_design', 'Qualitative', null),
  t('study_design', 'Mixed methods', null),
  t('study_design', 'Systematic review', null, 'draft', 'v0.3'),
];

export const SEED_TAXONOMY: TaxonomyTerm[] = [
  ...geo,
  ...Object.values(sectors),
  deprecatedWater,
  ...interventions,
  ...outcomes,
  ...populations,
  ...designs,
];

/** Selectable leaf labels for a coding field (active terms only; parents that group are excluded). */
export function selectableTerms(terms: TaxonomyTerm[], category: TaxonomyCategoryId, includeDraft = false): string[] {
  const inCat = terms.filter((x) => x.category === category);
  const parentIds = new Set(inCat.map((x) => x.parentId).filter(Boolean));
  return inCat
    .filter((x) => x.status === 'active' || (includeDraft && x.status === 'draft'))
    .filter((x) => {
      // grouping nodes are not selectable for geography / outcome / design; interventions keep parents (e.g. Cash transfers)
      if (category === 'intervention' || category === 'sector' || category === 'population') return true;
      return !parentIds.has(x.id);
    })
    .map((x) => x.label);
}

/** Sector for a given intervention label, following the hierarchy. */
export function sectorOfIntervention(terms: TaxonomyTerm[], intervention: string): string {
  const term = terms.find((x) => x.category === 'intervention' && x.label === intervention);
  let cur = term;
  while (cur && cur.parentId) {
    const p = terms.find((x) => x.id === cur!.parentId);
    if (!p) break;
    if (p.category === 'sector') return p.label;
    cur = p;
  }
  return '';
}
