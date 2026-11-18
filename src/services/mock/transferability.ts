import type { TargetContext, TransferDimensionResult, TransferabilityResult } from '@/types';
import type { TransferabilityService } from '../contracts';
import { displayValues } from '@/domain/workflow';

export const REGION: Record<string, string> = {
  Ghana: 'West Africa', Nigeria: 'West Africa', Senegal: 'West Africa', Cameroon: 'Central Africa',
  Kenya: 'East Africa', Uganda: 'East Africa', Rwanda: 'East Africa', Tanzania: 'East Africa', Ethiopia: 'East Africa',
};

export const TARGETS: TargetContext[] = [
  ...['Ghana', 'Nigeria', 'Senegal', 'Kenya', 'Uganda', 'Rwanda', 'Tanzania', 'Ethiopia', 'Cameroon'].map((c) => ({ id: `c-${c}`, name: c, country: c, kind: 'country' as const })),
  ...([
    ['Accra', 'Ghana'], ['Kumasi', 'Ghana'], ['Tamale', 'Ghana'], ['Lagos', 'Nigeria'], ['Kano', 'Nigeria'], ['Dakar', 'Senegal'],
    ['Nairobi', 'Kenya'], ['Kisumu', 'Kenya'], ['Kampala', 'Uganda'], ['Gulu', 'Uganda'], ['Kigali', 'Rwanda'], ['Dar es Salaam', 'Tanzania'],
    ['Addis Ababa', 'Ethiopia'], ['Bamenda', 'Cameroon'],
  ] as const).map(([n, c]) => ({ id: `t-${n}`, name: n, country: c, kind: 'city' as const })),
];

/** Typical delivery complexity by intervention (prototype assumption, editable by the user). */
export const DEFAULT_COMPLEXITY: Record<string, 1 | 2 | 3> = {
  'Cash transfers': 2, 'School feeding': 3, 'Teacher training': 2, 'Digital learning': 3, 'Community health workers': 2,
  'Mobile health (mHealth)': 1, 'Agricultural extension': 2, 'Microfinance & savings groups': 1, 'WASH infrastructure': 3,
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const LVL = ['', 'low', 'medium', 'high'];

/**
 * Illustrative rule-based assessment. Produces a structured, explainable output in the same
 * shape a future transferability model API would return. It is not a validated model.
 */
export const mockTransferability: TransferabilityService = {
  engine: 'Illustrative rules (demo) — no transferability model connected',
  async assess({ records, target, assumptions, intervention }) {
    await wait(650);
    const vals = records.map(displayValues);
    const countries = Array.from(new Set(vals.map((v) => v.country)));
    const sameCountry = countries.includes(target.country);
    const sameRegion = countries.some((c) => REGION[c] === REGION[target.country]);
    const experimental = vals.filter((v) => v.studyDesign === 'RCT' || v.studyDesign === 'Quasi-experimental').length;
    const A = assumptions;
    const dims: TransferDimensionResult[] = [];

    dims.push({
      dimension: 'relevance', label: 'Relevance', basis: 'both',
      rating: A.populationSimilarity === 1 ? 'unfavourable' : sameCountry || (sameRegion && A.populationSimilarity === 3) ? 'favourable' : 'mixed',
      rationale: `Source evidence comes from ${countries.join(', ') || 'no country'}${sameCountry ? ` — the same country as the target` : sameRegion ? ` — the same region as ${target.country}` : ` — outside ${target.country}’s region`}. You judged population similarity as ${LVL[A.populationSimilarity]}.`,
    });
    dims.push({
      dimension: 'complexity', label: 'Complexity', basis: 'target assumption',
      rating: A.deliveryCapacity >= A.implementationComplexity ? 'favourable' : A.deliveryCapacity + 1 === A.implementationComplexity ? 'mixed' : 'unfavourable',
      rationale: `${intervention} is assumed to be ${LVL[A.implementationComplexity]}-complexity to deliver; assumed local delivery capacity is ${LVL[A.deliveryCapacity]}.`,
    });
    dims.push({
      dimension: 'cost', label: 'Cost', basis: 'target assumption',
      rating: A.costLevel === 1 ? 'favourable' : A.costLevel === 2 ? 'mixed' : 'unfavourable',
      rationale: `Expected cost relative to the available budget was set to ${LVL[A.costLevel]}. No cost data are extracted from studies in the Alpha.`,
    });
    dims.push({
      dimension: 'importance', label: 'Importance / impact', basis: 'target assumption',
      rating: A.policyPriority === 3 ? 'favourable' : A.policyPriority === 2 ? 'mixed' : 'unfavourable',
      rationale: `Policy priority in ${target.name} was set to ${LVL[A.policyPriority]}.`,
    });
    dims.push({
      dimension: 'effect_size', label: 'Effect size', basis: 'source evidence', rating: 'unknown',
      rationale: `Effect sizes are not yet extracted in the Alpha. ${experimental} of ${records.length} supporting record${records.length === 1 ? '' : 's'} use an experimental or quasi-experimental design.`,
    });
    dims.push({
      dimension: 'context', label: 'Local contextual conditions', basis: 'both',
      rating: target.country === 'Cameroon' || (!sameRegion && A.deliveryCapacity < 3) ? 'unfavourable' : sameCountry && A.deliveryCapacity >= 2 ? 'favourable' : 'mixed',
      rationale: `${target.kind === 'city' ? `${target.name} is a city context; most source studies are not city-specific.` : `Country-level target.`} Contextual factors (infrastructure, governance, language, seasonality) are not modelled in the Alpha.`,
    });

    const fav = dims.filter((d) => d.rating === 'favourable').length;
    const unfav = dims.filter((d) => d.rating === 'unfavourable').length;
    const overall: TransferabilityResult['overall'] = records.length === 0 ? 'insufficient' : unfav >= 2 ? 'lower' : fav >= 4 && unfav === 0 ? 'higher' : 'moderate';

    const limitations = [
      'Illustrative rules, not a validated transferability model. Do not use as a policy recommendation.',
      'Target-context ratings come entirely from the assumptions you entered — replace them with local data and expert judgement.',
      'Based only on verified records in the demonstration dataset, which is illustrative.',
    ];
    if (!sameCountry) limitations.push(`No verified source study was conducted in ${target.country}.`);
    if (records.length < 3) limitations.push(`Only ${records.length} supporting record${records.length === 1 ? '' : 's'}; conclusions about consistency are not possible.`);

    return { engine: this.engine, recordIds: records.map((r) => r.id), target, overall, dimensions: dims, limitations, generatedAt: new Date().toISOString() };
  },
};
