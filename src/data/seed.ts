/**
 * Seeded demonstration dataset.
 *
 * IMPORTANT: every record below is ILLUSTRATIVE. Titles, authors and DOIs are invented for the
 * prototype (carried over from the MVP design export) and do not describe real, verified research.
 * The same records power ingestion, screening, the library, the gap map, transferability and reports.
 */
import type {
  AIClassification, AuditEvent, EvidenceCollection, EvidenceRecord, FieldDecision, FieldKey, FieldValues,
  RecordStatus, ReviewAssignment, ReviewDecision, ReviewSlot, ValidationPolicy,
} from '@/types';
import { FIELD_KEYS } from './fields';
import { daysFromNow } from '@/utils';

const INT: Record<string, string> = {
  CT: 'Cash transfers', SF: 'School feeding', CHW: 'Community health workers', MF: 'Microfinance & savings groups',
  AE: 'Agricultural extension', TT: 'Teacher training', WASH: 'WASH infrastructure', MH: 'Mobile health (mHealth)', DL: 'Digital learning',
};
const INT_SECTOR: Record<string, string> = {
  CT: 'Social protection', SF: 'Education', CHW: 'Health', MF: 'Livelihoods & finance', AE: 'Agriculture', TT: 'Education', WASH: 'WASH', MH: 'Health', DL: 'Education',
};
const OUT: Record<string, string> = {
  LO: 'Learning outcomes', EN: 'School enrolment & attendance', CN: 'Child nutrition', MCH: 'Maternal & child health', HI: 'Household income', FS: 'Food security',
};

// status codes: V verified · R in review · J awaiting adjudication · E extracted (awaiting assignment) · N needs info · X excluded · P processing
type Row = [number, string, string, number, string, string, string, string, string, string, 'OpenAlex' | 'Upload', string];

const ROWS: Row[] = [
  [1, 'Effects of unconditional cash transfers on secondary school enrolment in western Kenya', 'Otieno J; Wafula P; Kamau L', 2019, 'Kenya', 'CT', 'EN', 'Adolescent girls', 'RCT', 'V', 'OpenAlex', '2026-08-04'],
  [2, 'Unconditional cash transfers and household consumption in northern Ghana', 'Abubakari S; Owusu E', 2018, 'Ghana', 'CT', 'HI', 'Low-income households', 'Quasi-experimental', 'V', 'OpenAlex', '2026-08-04'],
  [3, 'Safety-net transfers and household food security in rural Ethiopia', 'Tadesse B; Alemu H; Girma T', 2017, 'Ethiopia', 'CT', 'FS', 'Low-income households', 'Quasi-experimental', 'V', 'OpenAlex', '2026-08-04'],
  [4, 'Cash transfers and child stunting: a cluster randomised trial in northern Nigeria', 'Bello A; Musa Y; Okafor C', 2021, 'Nigeria', 'CT', 'CN', 'Children under 5', 'RCT', 'V', 'OpenAlex', '2026-08-05'],
  [5, 'School feeding and primary enrolment in rural Ghana: a difference-in-differences analysis', 'Mensah K; Boateng A', 2016, 'Ghana', 'SF', 'EN', 'School-age children', 'Quasi-experimental', 'V', 'Upload', '2026-08-05'],
  [6, 'Locally sourced school meals and literacy among lower-primary pupils in Kenya', 'Njoroge M; Achieng R', 2020, 'Kenya', 'SF', 'LO', 'School-age children', 'RCT', 'V', 'OpenAlex', '2026-08-05'],
  [7, 'Fortified school meals and anaemia among Ugandan schoolchildren', 'Nakato S; Okello D', 2015, 'Uganda', 'SF', 'CN', 'School-age children', 'RCT', 'V', 'OpenAlex', '2026-08-06'],
  [8, 'Community health worker home visits and facility delivery in Rwanda', 'Uwase C; Habimana J', 2018, 'Rwanda', 'CHW', 'MCH', 'Women', 'Quasi-experimental', 'V', 'OpenAlex', '2026-08-06'],
  [9, 'Health extension workers and antenatal care uptake in Amhara, Ethiopia', 'Bekele M; Worku A', 2019, 'Ethiopia', 'CHW', 'MCH', 'Women', 'Mixed methods', 'V', 'Upload', '2026-08-06'],
  [10, 'Community-based management of acute malnutrition by lay health workers in Tanzania', 'Mushi E; Kweka P', 2017, 'Tanzania', 'CHW', 'CN', 'Children under 5', 'Cohort', 'V', 'OpenAlex', '2026-08-07'],
  [11, 'Group microcredit and enterprise profits among women traders in Kampala', 'Namuli J; Ssempijja R', 2016, 'Uganda', 'MF', 'HI', 'Women', 'RCT', 'V', 'OpenAlex', '2026-08-07'],
  [12, 'Village savings and loan associations and household income in rural Senegal', 'Diop A; Ndiaye F', 2020, 'Senegal', 'MF', 'HI', 'Low-income households', 'RCT', 'V', 'OpenAlex', '2026-08-07'],
  [13, 'Savings groups and seasonal food insecurity in central Tanzania', 'Mrema G; Swai N', 2019, 'Tanzania', 'MF', 'FS', 'Low-income households', 'Quasi-experimental', 'V', 'Upload', '2026-08-10'],
  [14, 'Farmer field schools and smallholder maize income in Kenya', 'Kiprono D; Mutua S', 2015, 'Kenya', 'AE', 'HI', 'Smallholder farmers', 'Quasi-experimental', 'V', 'OpenAlex', '2026-08-10'],
  [15, 'Agricultural extension contact and household dietary diversity in Ethiopia', 'Gebre Y; Hailu D', 2020, 'Ethiopia', 'AE', 'FS', 'Smallholder farmers', 'Quasi-experimental', 'V', 'OpenAlex', '2026-08-10'],
  [16, 'Mobile advisory services and crop income among smallholder farmers in Nigeria', 'Adeyemi T; Eze N', 2022, 'Nigeria', 'AE', 'HI', 'Smallholder farmers', 'RCT', 'V', 'OpenAlex', '2026-08-11'],
  [17, 'Extension services and food security among cocoa-farming households in Ghana', 'Asante F; Darko R', 2018, 'Ghana', 'AE', 'FS', 'Smallholder farmers', 'Mixed methods', 'V', 'Upload', '2026-08-11'],
  [18, 'Structured pedagogy and early grade reading outcomes in Kenya', 'Wambui E; Omondi K', 2017, 'Kenya', 'TT', 'LO', 'School-age children', 'RCT', 'V', 'OpenAlex', '2026-08-11'],
  [19, 'Teacher coaching and mother-tongue literacy in northern Uganda', 'Akello G; Opio T', 2019, 'Uganda', 'TT', 'LO', 'School-age children', 'RCT', 'V', 'OpenAlex', '2026-08-12'],
  [20, 'In-service teacher training and numeracy in Ghanaian public primary schools', 'Addo P; Quaye E', 2021, 'Ghana', 'TT', 'LO', 'School-age children', 'Quasi-experimental', 'V', 'OpenAlex', '2026-08-12'],
  [21, 'Teacher professional development and pupil retention in Senegalese primary schools', 'Sarr M; Fall I', 2020, 'Senegal', 'TT', 'EN', 'School-age children', 'Qualitative', 'V', 'Upload', '2026-08-12'],
  [22, 'Household water treatment and child growth in rural Kenya', 'Chebet L; Were F', 2018, 'Kenya', 'WASH', 'CN', 'Children under 5', 'RCT', 'V', 'OpenAlex', '2026-08-13'],
  [23, 'Improved household sanitation and diarrhoeal disease among under-fives in Nigeria', 'Olawale B; Ibrahim H', 2019, 'Nigeria', 'WASH', 'MCH', 'Children under 5', 'Cohort', 'V', 'OpenAlex', '2026-08-13'],
  [24, 'School latrine construction and girls’ attendance in Ethiopia', 'Assefa T; Mekonnen L', 2016, 'Ethiopia', 'WASH', 'EN', 'Adolescent girls', 'Quasi-experimental', 'V', 'OpenAlex', '2026-08-13'],
  [25, 'SMS reminders and antenatal care attendance in Ghana', 'Ofori A; Tetteh J', 2017, 'Ghana', 'MH', 'MCH', 'Women', 'RCT', 'V', 'OpenAlex', '2026-08-14'],
  [26, 'Text-message reminders and childhood immunisation completion in Kenya', 'Mwangi P; Adhiambo S', 2020, 'Kenya', 'MH', 'MCH', 'Women', 'RCT', 'V', 'OpenAlex', '2026-08-14'],
  [27, 'mHealth decision support and maternal referrals by community health workers in Tanzania', 'Lyimo R; Massawe J', 2021, 'Tanzania', 'MH', 'MCH', 'Women', 'Mixed methods', 'V', 'Upload', '2026-08-14'],
  [28, 'Conditional cash transfers and test scores among primary pupils in Rwanda', 'Mugisha E; Ingabire A', 2022, 'Rwanda', 'CT', 'LO', 'School-age children', 'Quasi-experimental', 'V', 'OpenAlex', '2026-08-17'],
  [51, 'Tablet-based literacy software and early-grade reading in Kenya', 'Kamau N; Odhiambo L', 2021, 'Kenya', 'DL', 'LO', 'School-age children', 'RCT', 'V', 'OpenAlex', '2026-08-18'],
  [29, 'School meals and household food security during the lean season in Tanzania', 'Kimaro H; Nyerere B', 2023, 'Tanzania', 'SF', 'FS', 'Low-income households', 'Quasi-experimental', 'R', 'OpenAlex', '2026-09-24'],
  [30, 'Mobile nutrition counselling and infant feeding practices in Uganda', 'Nansubuga R; Mugabi K', 2022, 'Uganda', 'MH', 'CN', 'Children under 5', 'RCT', 'R', 'Upload', '2026-09-24'],
  [31, 'Cash transfers and facility-based delivery in Senegal', 'Ba K; Sow M', 2021, 'Senegal', 'CT', 'MCH', 'Women', 'Quasi-experimental', 'R', 'OpenAlex', '2026-09-25'],
  [32, 'Structured pedagogy and early-grade reading outcomes in Kenya: a cluster randomised trial', 'Wambui E; Omondi K', 2017, 'Kenya', 'TT', 'LO', 'School-age children', 'RCT', 'R', 'Upload', '2026-09-25'],
  [33, 'Piped water access, women’s time use and earnings in Ghana', 'Amoah D; Sarpong L', 2022, 'Ghana', 'WASH', 'HI', 'Women', 'Mixed methods', 'R', 'OpenAlex', '2026-09-26'],
  [52, 'Interactive radio instruction and early numeracy in northern Ghana', 'Iddrisu A; Owusu-Ansah P', 2023, 'Ghana', 'DL', 'LO', 'School-age children', 'Quasi-experimental', 'R', 'OpenAlex', '2026-09-26'],
  [34, 'Nutrition-sensitive agricultural extension and child diets in Rwanda', 'Niyonsaba J; Mukamana D', 2021, 'Rwanda', 'AE', 'CN', 'Children under 5', 'RCT', 'J', 'OpenAlex', '2026-09-26'],
  [35, 'Microfinance access and children’s schooling in Kenya', 'Kariuki B; Nyambura W', 2018, 'Kenya', 'MF', 'EN', 'School-age children', 'Quasi-experimental', 'R', 'Upload', '2026-09-26'],
  [36, 'Teacher attendance incentives and pupil attendance in Tanzania', 'Mollel A; Shayo C', 2019, 'Tanzania', 'TT', 'EN', 'School-age children', 'RCT', 'J', 'OpenAlex', '2026-09-27'],
  [37, 'Community volunteers and infant and young child feeding in northern Nigeria', 'Usman F; Garba S', 2020, 'Nigeria', 'CHW', 'CN', 'Children under 5', 'Cohort', 'J', 'OpenAlex', '2026-09-27'],
  [38, 'Cash plus livelihoods support and food consumption in refugee-hosting districts of Uganda', 'Okot P; Achan M', 2022, 'Uganda', 'CT', 'FS', 'Low-income households', 'RCT', 'R', 'Upload', '2026-09-27'],
  [39, 'Handwashing promotion and diarrhoea among schoolchildren in Tanzania', 'Mbwambo J; Lema F', 2019, 'Tanzania', 'WASH', 'MCH', 'School-age children', 'RCT', 'E', 'OpenAlex', '2026-09-28'],
  [40, 'Input subsidies with extension and coffee farm income in Uganda', 'Byaruhanga S; Tumusiime E', 2020, 'Uganda', 'AE', 'HI', 'Smallholder farmers', 'Quasi-experimental', 'E', 'OpenAlex', '2026-09-28'],
  [41, 'Teacher training for English-medium instruction and reading in Rwanda', 'Nshimiyimana P; Umutoni G', 2021, 'Rwanda', 'TT', 'LO', 'School-age children', 'Mixed methods', 'N', 'Upload', '2026-09-29'],
  [42, 'Conditional cash transfers and transition to junior high school in Ghana', 'Agyeman K; Frimpong N', 2023, 'Ghana', 'CT', 'EN', 'Adolescent girls', 'Quasi-experimental', 'E', 'OpenAlex', '2026-09-29'],
  [43, 'Voice-message health information for pregnant women in Senegal', 'Gueye A; Diallo O', 2022, 'Senegal', 'MH', 'MCH', 'Women', 'RCT', 'E', 'OpenAlex', '2026-09-29'],
  [44, 'Home-grown school feeding and nutritional status of primary pupils in Nigeria', 'Okonkwo I; Adebayo O', 2021, 'Nigeria', 'SF', 'CN', 'School-age children', 'Cross-sectional', 'E', 'Upload', '2026-09-29'],
  [45, 'Microfinance loans and livestock assets in northern Ethiopia', 'Berhe G; Kidane S', 2014, 'Ethiopia', 'MF', 'HI', 'Low-income households', 'Quasi-experimental', 'P', 'OpenAlex', '2026-09-29'],
  [46, 'Village health teams and postnatal care in eastern Uganda', 'Wamala J; Kisakye A', 2020, 'Uganda', 'CHW', 'MCH', 'Women', 'Mixed methods', 'P', 'Upload', '2026-09-29'],
  [47, 'Remittance flows and consumer spending in Lagos', 'Chukwu E; Balogun K', 2015, 'Nigeria', 'CT', 'HI', 'Low-income households', 'Cross-sectional', 'X', 'OpenAlex', '2026-08-18'],
  [48, 'Commentary: the future of school feeding in West Africa', 'Faye S', 2019, 'Senegal', 'SF', 'EN', 'School-age children', 'Qualitative', 'X', 'Upload', '2026-08-18'],
  [49, 'Water kiosks and school attendance (conference abstract)', 'Kerubo N', 2021, 'Kenya', 'WASH', 'EN', 'School-age children', 'Cross-sectional', 'X', 'OpenAlex', '2026-08-19'],
  [50, 'Fertiliser prices and maize market integration in Ghana, 2010–2014', 'Osei-Bonsu K', 2016, 'Ghana', 'AE', 'FS', 'Smallholder farmers', 'Cross-sectional', 'X', 'OpenAlex', '2026-08-19'],
];

const STATUS: Record<string, RecordStatus> = {
  V: 'verified', R: 'in_review', J: 'awaiting_adjudication', E: 'extracted', N: 'needs_info', X: 'excluded', P: 'processing',
};

export const SEED_COLLECTIONS: EvidenceCollection[] = [
  { id: 'col-pilot', name: 'AEP pilot collection', description: 'Demonstration collection used for the Alpha (illustrative records).', owner: 'u-manager', status: 'active' },
  { id: 'col-fl-gh', name: 'Policy request: foundational learning (Ghana)', description: 'Planned rapid evidence collection — not yet populated.', owner: 'u-manager', status: 'planned' },
];

export const DESIGN_PHRASE: Record<string, string> = {
  RCT: 'a randomised controlled trial',
  'Quasi-experimental': 'a quasi-experimental study',
  Cohort: 'a prospective cohort study',
  'Cross-sectional': 'a cross-sectional survey',
  'Mixed methods': 'a mixed-methods evaluation',
  Qualitative: 'a qualitative study',
  'Systematic review': 'a systematic review',
};

export function mockAbstract(v: FieldValues): string {
  return `This study examines whether ${v.intervention.toLowerCase()} affect ${v.outcome.toLowerCase()} among ${v.population.toLowerCase()} in ${v.country}, using ${DESIGN_PHRASE[v.studyDesign] || 'an evaluation design'}. [Results and conclusions as reported in the source document would appear here — not reproduced in the demonstration dataset.]`;
}

export function recordId(n: number) {
  return `AEP-${String(n).padStart(4, '0')}`;
}

/** Deterministic pseudo-confidence, as in the MVP. */
export function mockConfidence(seed: number, i: number) {
  return Math.round((0.58 + ((seed * 37 + i * 53) % 40) / 100) * 100) / 100;
}

const ALT: Partial<Record<FieldKey, string[]>> = {
  studyDesign: ['Quasi-experimental', 'RCT', 'Cohort', 'Mixed methods'],
  population: ['Women', 'Children under 5', 'Low-income households', 'School-age children'],
  outcome: ['Food security', 'Maternal & child health', 'Household income', 'Learning outcomes'],
};

/** Mock AI output: mostly correct, with occasional low-confidence mistakes so correction metrics are non-trivial. */
export function mockAI(seed: number, truth: FieldValues, taxonomyVersion: string, at: string, source: 'OpenAlex' | 'Upload'): AIClassification {
  const fields = {} as AIClassification['fields'];
  FIELD_KEYS.forEach((k, i) => {
    let confidence = mockConfidence(seed, i);
    let value = truth[k];
    if (source === 'Upload' && (k === 'authors' || k === 'year')) confidence = Math.min(confidence, 0.52);
    const alts = ALT[k];
    if (alts && confidence < 0.64) {
      const alt = alts.find((a) => a !== truth[k]);
      if (alt) value = alt;
    }
    fields[k] = { value, confidence };
  });
  return { extractor: 'Mock extractor (demo — no model connected)', taxonomyVersion, extractedAt: at, fields };
}

function iso(date: string, hour = 9) {
  return `${date}T${String(hour).padStart(2, '0')}:00:00.000Z`;
}
function addDaysISO(isoStr: string, d: number) {
  const x = new Date(isoStr);
  x.setDate(x.getDate() + d);
  return x.toISOString();
}

export interface SeedState {
  records: EvidenceRecord[];
  assignments: ReviewAssignment[];
  decisions: ReviewDecision[];
  audit: AuditEvent[];
}

function decisionFrom(ai: AIClassification, target: FieldValues): Partial<Record<FieldKey, FieldDecision>> {
  const out: Partial<Record<FieldKey, FieldDecision>> = {};
  FIELD_KEYS.forEach((k) => {
    out[k] = ai.fields[k].value === target[k] ? { action: 'approve', value: target[k] } : { action: 'edit', value: target[k] };
  });
  return out;
}

// reviewer routing for historic (verified/excluded) records
function historicReviewers(sector: string): [string, string] {
  const a = ['Education', 'Social protection'].includes(sector) ? 'u-rev-a' : 'u-rev-c';
  const b = ['Agriculture', 'Livelihoods & finance', 'Social protection'].includes(sector) ? 'u-rev-b' : 'u-adj';
  return [a, b];
}

/** Explicit in-review / disagreement scenarios: [A reviewer, A submitted?, B reviewer, B submitted?, A overrides, B overrides, eligibility A, eligibility B] */
const LIVE: Record<number, { a: string; aDone: boolean | 'draft'; b: string; bDone: boolean | 'draft'; aOv?: Partial<FieldValues>; bOv?: Partial<FieldValues>; aEl?: 'include' | 'exclude'; bEl?: 'include' | 'exclude'; bReason?: string; aNotes?: string; bNotes?: string }> = {
  29: { a: 'u-rev-a', aDone: true, b: 'u-rev-b', bDone: false },
  30: { a: 'u-rev-c', aDone: true, b: 'u-rev-b', bDone: false },
  31: { a: 'u-rev-a', aDone: false, b: 'u-rev-b', bDone: false },
  32: { a: 'u-rev-c', aDone: false, b: 'u-rev-b', bDone: false },
  33: { a: 'u-rev-a', aDone: false, b: 'u-rev-c', bDone: true },
  52: { a: 'u-rev-a', aDone: false, b: 'u-adj', bDone: false },
  35: { a: 'u-rev-a', aDone: 'draft', b: 'u-rev-c', bDone: false },
  38: { a: 'u-rev-a', aDone: false, b: 'u-rev-b', bDone: false },
  34: { a: 'u-rev-c', aDone: true, b: 'u-rev-b', bDone: true, bOv: { studyDesign: 'Quasi-experimental' }, bNotes: 'Randomisation was at district level with only 6 clusters; I would code as quasi-experimental.', aNotes: 'Cluster randomised per methods section.' },
  36: { a: 'u-rev-a', aDone: true, b: 'u-rev-b', bDone: true, bEl: 'exclude', bReason: 'Intervention is a financial incentive, not teacher training — outside current intervention scope.', aNotes: 'Coded under teacher training (attendance incentive is a teacher professional intervention).' },
  37: { a: 'u-rev-c', aDone: true, b: 'u-rev-b', bDone: true, bOv: { population: 'Women', outcome: 'Maternal & child health' }, bNotes: 'Primary respondents are mothers; outcome is feeding practice.', aNotes: 'Outcomes measured on children 6–23 months.' },
};

export function buildSeed(): SeedState {
  const records: EvidenceRecord[] = [];
  const assignments: ReviewAssignment[] = [];
  const decisions: ReviewDecision[] = [];
  const audit: AuditEvent[] = [];
  let ev = 0;
  const log = (at: string, actorId: string, action: AuditEvent['action'], detail: string, recordId?: string) =>
    audit.push({ id: `ev-${++ev}`, at, actorId, action, detail, recordId });

  ROWS.forEach((r) => {
    const [n, title, authors, year, country, intKey, outKey, population, design, st, source, retrieved] = r;
    const id = recordId(n);
    const truth: FieldValues = {
      title, authors, year: String(year), country, sector: INT_SECTOR[intKey], intervention: INT[intKey], outcome: OUT[outKey], population, studyDesign: design,
    };
    const status = STATUS[st];
    const live = LIVE[n];
    const created = live || status === 'extracted' || status === 'processing' || status === 'needs_info'
      ? daysFromNow(-(9 + (n % 5)), 9)
      : iso(retrieved);
    const taxonomyVersion = created < '2026-09-01' ? 'v0.1' : 'v0.2';
    const ai = mockAI(n, truth, taxonomyVersion, addDaysISO(created, 0), source);
    const creator = source === 'Upload' ? 'u-curator' : n % 2 ? 'u-curator' : 'u-manager';

    const rec: EvidenceRecord = {
      id, source,
      sourceRef: source === 'OpenAlex' ? `W${4100000000 + n * 7919}` : `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32)}.pdf`,
      fileType: 'pdf',
      doi: source === 'Upload' && n % 2 === 0 ? null : `10.0000/aep.demo.${year}.${String(n).padStart(3, '0')}`,
      abstract: mockAbstract(truth),
      collectionId: 'col-pilot',
      pubType: n % 9 === 0 ? 'Report' : design === 'Qualitative' || design === 'Mixed methods' ? 'Working paper' : 'Journal article',
      language: 'English',
      createdBy: creator,
      createdAt: created,
      status,
      final: null,
      curatorEdits: {},
      ai,
      taxonomyVersion,
      infoRequests: [],
      domainNotes: [],
    };
    if (n === 32) rec.duplicateOf = recordId(18);
    if (n === 37) rec.domainNotes.push({ userId: 'u-manager', at: daysFromNow(-1, 12), text: 'Health SME note: IYCF studies typically code the population as children 6–23 months, with mothers as respondents. Suggest Children under 5.' });
    records.push(rec);

    log(created, creator, source === 'Upload' ? 'upload' : 'import', source === 'Upload' ? `Uploaded ${rec.sourceRef}` : `Imported ${rec.sourceRef} from OpenAlex (mock)`, id);
    if (status !== 'processing') log(addDaysISO(created, 0), 'system', 'ai_extraction', `Mock extraction completed with taxonomy ${taxonomyVersion}`, id);

    if (status === 'needs_info') {
      rec.infoRequests.push({ id: `ir-${n}`, fromId: 'u-manager', message: 'The uploaded file appears to be the abstract only. Can you attach the full text or confirm where it can be obtained?', at: daysFromNow(-3, 11) });
      log(daysFromNow(-3, 11), 'u-manager', 'info_requested', 'Requested full text from curator', id);
    }

    if (status === 'verified' || status === 'excluded') {
      const [ra, rb] = historicReviewers(truth.sector);
      const assignedAt = addDaysISO(created, 1);
      const excl = status === 'excluded';
      (['A', 'B'] as ReviewSlot[]).forEach((slot, i) => {
        const reviewerId = i === 0 ? ra : rb;
        const aid = `as-${n}-${slot}`;
        assignments.push({ id: aid, recordId: id, reviewerId, slot, assignedBy: 'u-manager', assignedAt, dueDate: addDaysISO(assignedAt, 7), status: 'submitted' });
        const submittedAt = addDaysISO(created, 2 + i * 2);
        decisions.push({
          assignmentId: aid, recordId: id, reviewerId, fields: decisionFrom(ai, truth), eligibility: excl ? 'exclude' : 'include',
          exclusionReason: excl ? (n === 47 ? 'Not an intervention evaluation.' : n === 48 ? 'Commentary — no primary data.' : n === 49 ? 'Conference abstract only.' : 'Market analysis, no intervention.') : undefined,
          notes: '', savedAt: submittedAt, submittedAt, secondsSpent: 420 + ((n * 97 + i * 131) % 900),
        });
        log(assignedAt, 'u-manager', 'reviewer_assigned', `Reviewer ${slot} assigned`, id);
        log(submittedAt, reviewerId, 'review_submitted', `Reviewer ${slot} submitted (${excl ? 'exclude' : 'include'})`, id);
      });
      const doneAt = addDaysISO(created, 4);
      log(doneAt, 'system', 'agreement', 'Independent reviews agree on all mandatory fields', id);
      log(doneAt, 'system', excl ? 'excluded' : 'verified', excl ? 'Excluded — both reviewers judged ineligible' : 'Verified under demonstration policy (2 independent reviews)', id);
      rec.final = excl ? null : truth;
      rec.requiredReviews = 2;
      if (excl) rec.exclusionReason = decisions[decisions.length - 1].exclusionReason;
      rec.verifiedAt = doneAt;
      if (n % 10 === 3) rec.qcSampled = true;
    }

    if (live) {
      rec.requiredReviews = 2;
      const assignedAt = daysFromNow(-(5 + (n % 3)), 10);
      const due = daysFromNow(2 + (n % 6), 17);
      ([['A', live.a, live.aDone, live.aOv, live.aEl, undefined, live.aNotes], ['B', live.b, live.bDone, live.bOv, live.bEl, live.bReason, live.bNotes]] as const).forEach(([slot, reviewerId, done, ov, el, reason, notes]) => {
        const aid = `as-${n}-${slot}`;
        assignments.push({ id: aid, recordId: id, reviewerId, slot, assignedBy: 'u-manager', assignedAt, dueDate: due, status: done === true ? 'submitted' : done === 'draft' ? 'draft' : 'pending' });
        log(assignedAt, 'u-manager', 'reviewer_assigned', `Reviewer ${slot} assigned`, id);
        if (done) {
          const target = { ...truth, ...(ov || {}) };
          const at = daysFromNow(slot === 'A' ? -2 : -1, 15);
          const fields = decisionFrom(ai, target);
          if (done === 'draft') {
            // partial draft: only bibliographic fields done
            (['country', 'sector', 'intervention', 'outcome', 'population', 'studyDesign'] as FieldKey[]).forEach((k) => delete fields[k]);
          }
          decisions.push({
            assignmentId: aid, recordId: id, reviewerId, fields, eligibility: done === 'draft' ? null : el || 'include', exclusionReason: reason,
            notes: notes || '', savedAt: at, submittedAt: done === true ? at : undefined, secondsSpent: 380 + ((n * 61) % 700),
          });
          log(at, reviewerId, done === true ? 'review_submitted' : 'review_saved', done === true ? `Reviewer ${slot} submitted` : `Reviewer ${slot} saved a draft`, id);
        }
      });
      if (status === 'awaiting_adjudication') log(daysFromNow(-1, 16), 'system', 'disagreement', 'Reviewers disagree — escalated to adjudication', id);
    }
  });

  audit.sort((a, b) => a.at.localeCompare(b.at));
  return { records, assignments, decisions, audit: audit.reverse() };
}

export const DEFAULT_POLICY: ValidationPolicy = {
  requiredReviewers: 2,
  reviewCoveragePct: 100,
  escalation: 'adjudicator',
  aiConfidenceFlag: 0.7,
  mandatoryFields: ['country', 'sector', 'intervention', 'outcome', 'population', 'studyDesign'],
  qcSamplingPct: 10,
  blindReview: true,
  allowAdjudicatorWhoReviewed: false,
  autoPublishVerified: true,
  status: 'demonstration',
  updatedAt: '2026-10-30T09:00:00.000Z',
  updatedBy: 'u-admin',
};

/** OpenAlex-style mock search pool (not a live connection). */
export const OPENALEX_POOL: { title: string; authors: string; year: number; country: string; int: string; out: string; pop: string; design: string; venue: string; cited: number }[] = [
  { title: 'Cash transfers and skilled birth attendance in rural Kenya: a cluster randomised trial', authors: 'Ouma G; Nekesa J', year: 2024, country: 'Kenya', int: 'CT', out: 'MCH', pop: 'Women', design: 'RCT', venue: 'Illustrative Journal of Development Studies', cited: 4 },
  { title: 'Nutrition-sensitive extension and child dietary diversity in northern Ghana', authors: 'Alhassan I; Yeboah M', year: 2023, country: 'Ghana', int: 'AE', out: 'CN', pop: 'Children under 5', design: 'Quasi-experimental', venue: 'Illustrative Food Policy Review', cited: 11 },
  { title: 'Inclusive-pedagogy teacher training and enrolment of children with disabilities in Ethiopia', authors: 'Tesfaye A; Abebe R', year: 2024, country: 'Ethiopia', int: 'TT', out: 'EN', pop: 'School-age children', design: 'Mixed methods', venue: 'Illustrative Comparative Education Notes', cited: 2 },
  { title: 'Community-led total sanitation and child diarrhoea in Rwanda', authors: 'Hakizimana E; Mukeshimana C', year: 2023, country: 'Rwanda', int: 'WASH', out: 'MCH', pop: 'Children under 5', design: 'Quasi-experimental', venue: 'Illustrative Tropical Health Letters', cited: 7 },
  { title: 'Savings groups and household food consumption in north-central Nigeria', authors: 'Danjuma S; Ogbu C', year: 2024, country: 'Nigeria', int: 'MF', out: 'FS', pop: 'Low-income households', design: 'RCT', venue: 'Illustrative Journal of African Economies Notes', cited: 3 },
  { title: 'Mobile phone-delivered tutoring and primary numeracy during school closures in Ghana', authors: 'Boakye-Yiadom E; Nartey A', year: 2023, country: 'Ghana', int: 'DL', out: 'LO', pop: 'School-age children', design: 'RCT', venue: 'Illustrative Education Evaluation Review', cited: 9 },
  { title: 'School feeding procurement from smallholders and farm income in Senegal', authors: 'Ndour M; Cisse A', year: 2022, country: 'Senegal', int: 'SF', out: 'HI', pop: 'Smallholder farmers', design: 'Quasi-experimental', venue: 'Illustrative Agricultural Policy Notes', cited: 5 },
  { title: 'Community health worker incentives and child immunisation in Uganda', authors: 'Kato R; Nambi L', year: 2024, country: 'Uganda', int: 'CHW', out: 'MCH', pop: 'Children under 5', design: 'RCT', venue: 'Illustrative Global Health Notes', cited: 1 },
];

export const CODES = { INT, INT_SECTOR, OUT };
