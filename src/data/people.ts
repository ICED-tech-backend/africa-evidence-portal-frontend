import type { Permission, PermissionMatrix, Role, RoleId, User } from '@/types';

export const ROLES: Role[] = [
  { id: 'system_admin', name: 'System Administrator', short: 'Admin', description: 'Manages users, roles, validation rules, taxonomy access and system settings.' },
  { id: 'evidence_manager', name: 'Evidence Manager / Methods Lead', short: 'Manager', description: 'Oversees ingestion and validation, assigns reviewers, monitors quality.' },
  { id: 'curator', name: 'Evidence Curator', short: 'Curator', description: 'Uploads and imports evidence, checks AI-extracted metadata, answers information requests.' },
  { id: 'expert_reviewer', name: 'Expert Reviewer', short: 'Reviewer', description: 'Independently reviews assigned records and completes the coding form.' },
  { id: 'adjudicator', name: 'Adjudicator / Senior Reviewer', short: 'Adjudicator', description: 'Resolves reviewer disagreements and records the final decision.' },
  { id: 'sme', name: 'Subject Matter Expert', short: 'SME', description: 'Advises on classification and interpretation within assigned domains.' },
  { id: 'evidence_user', name: 'Evidence User', short: 'User', description: 'Searches and explores validated evidence, maps and reports.' },
];

export const ALL_PERMISSIONS: { id: Permission; group: string; label: string }[] = [
  { id: 'dashboard.view', group: 'General', label: 'View dashboard' },
  { id: 'ingest.upload', group: 'Ingestion', label: 'Upload documents' },
  { id: 'ingest.import', group: 'Ingestion', label: 'Import from OpenAlex' },
  { id: 'ingest.view_own', group: 'Ingestion', label: 'Track own submissions' },
  { id: 'ingest.view_all', group: 'Ingestion', label: 'View all ingestion activity' },
  { id: 'extraction.edit', group: 'Ingestion', label: 'Correct AI-extracted metadata (pre-review)' },
  { id: 'review.perform', group: 'Screening', label: 'Review assigned records' },
  { id: 'review.assign', group: 'Screening', label: 'Assign reviewers' },
  { id: 'review.monitor', group: 'Screening', label: 'Monitor screening progress & QC' },
  { id: 'review.view_comparison', group: 'Screening', label: 'View reviewer comparisons (after both submit)' },
  { id: 'adjudicate.perform', group: 'Screening', label: 'Adjudicate disagreements' },
  { id: 'sme.domain_input', group: 'Screening', label: 'Provide domain input on records' },
  { id: 'library.view_published', group: 'Exploration', label: 'Search verified, published evidence' },
  { id: 'library.view_internal', group: 'Exploration', label: 'See draft & under-review records' },
  { id: 'gapmap.view', group: 'Exploration', label: 'Explore evidence gap maps' },
  { id: 'transfer.use', group: 'Exploration', label: 'Run transferability checks' },
  { id: 'reports.view', group: 'Reporting', label: 'View reports & briefs' },
  { id: 'reports.generate', group: 'Reporting', label: 'Generate reports' },
  { id: 'reports.internal', group: 'Reporting', label: 'Screening & quality reports' },
  { id: 'assistant.use', group: 'Reporting', label: 'Use evidence assistant (concept)' },
  { id: 'admin.users', group: 'Administration', label: 'Manage users & roles' },
  { id: 'admin.validation', group: 'Administration', label: 'Configure validation rules' },
  { id: 'admin.taxonomy.view', group: 'Administration', label: 'View taxonomy' },
  { id: 'admin.taxonomy.edit', group: 'Administration', label: 'Edit draft taxonomy terms' },
  { id: 'admin.collections', group: 'Administration', label: 'Manage evidence collections' },
  { id: 'admin.audit', group: 'Administration', label: 'View audit log' },
  { id: 'admin.legal', group: 'Administration', label: 'Manage terms & upload conditions' },
  { id: 'admin.settings', group: 'Administration', label: 'General platform settings' },
  { id: 'metrics.view', group: 'Administration', label: 'View evaluation metrics (planned)' },
];

const EXPLORE: Permission[] = ['dashboard.view', 'library.view_published', 'gapmap.view', 'transfer.use', 'reports.view', 'assistant.use'];

export const DEFAULT_MATRIX: PermissionMatrix = {
  system_admin: [
    ...EXPLORE, 'ingest.view_all', 'library.view_internal', 'review.monitor', 'review.view_comparison', 'reports.generate', 'reports.internal',
    'admin.users', 'admin.validation', 'admin.taxonomy.view', 'admin.taxonomy.edit', 'admin.collections', 'admin.audit', 'admin.legal', 'admin.settings', 'metrics.view',
  ],
  evidence_manager: [
    ...EXPLORE, 'ingest.upload', 'ingest.import', 'ingest.view_own', 'ingest.view_all', 'extraction.edit', 'review.assign', 'review.monitor', 'review.view_comparison',
    'library.view_internal', 'reports.generate', 'reports.internal', 'admin.taxonomy.view', 'admin.collections', 'admin.audit', 'metrics.view',
  ],
  curator: [...EXPLORE, 'ingest.upload', 'ingest.import', 'ingest.view_own', 'extraction.edit', 'library.view_internal'],
  expert_reviewer: [...EXPLORE, 'review.perform', 'admin.taxonomy.view'],
  adjudicator: [...EXPLORE, 'adjudicate.perform', 'review.view_comparison', 'library.view_internal', 'admin.taxonomy.view', 'admin.audit'],
  sme: [...EXPLORE, 'sme.domain_input', 'library.view_internal', 'admin.taxonomy.view'],
  evidence_user: [...EXPLORE],
};

export function permissionsFor(roles: RoleId[], matrix: PermissionMatrix): Set<Permission> {
  const s = new Set<Permission>();
  roles.forEach((r) => (matrix[r] || []).forEach((p) => s.add(p)));
  return s;
}

export const SEED_USERS: User[] = [
  { id: 'u-admin', name: 'Ama Owusu', title: 'Platform administrator', organisation: 'AEP Secretariat', email: 'ama.owusu@example.org', roles: ['system_admin'], domains: [], status: 'active', initials: 'AO', persona: 'Configures users, rules and taxonomy' },
  { id: 'u-manager', name: 'Dr. Halima Bello', title: 'Methods lead', organisation: 'AEP Secretariat', email: 'h.bello@example.org', roles: ['evidence_manager', 'sme', 'adjudicator'], domains: ['Health'], status: 'active', initials: 'HB', persona: 'Multi-role: manager + health SME + adjudicator' },
  { id: 'u-curator', name: 'Joseph Mensah', title: 'Evidence curator', organisation: 'Partner university', email: 'j.mensah@example.org', roles: ['curator'], domains: [], status: 'active', initials: 'JM', persona: 'Uploads and imports evidence' },
  { id: 'u-rev-a', name: 'Dr. Grace Wanjiru', title: 'Education researcher', organisation: 'Partner institute', email: 'g.wanjiru@example.org', roles: ['expert_reviewer'], domains: ['Education', 'Social protection'], status: 'active', initials: 'GW', persona: 'Expert reviewer (education)' },
  { id: 'u-rev-b', name: 'Dr. Tunde Adeyemi', title: 'Evaluation specialist', organisation: 'Partner institute', email: 't.adeyemi@example.org', roles: ['expert_reviewer'], domains: ['Agriculture', 'Livelihoods & finance', 'Social protection'], status: 'active', initials: 'TA', persona: 'Expert reviewer (agriculture, livelihoods)' },
  { id: 'u-rev-c', name: 'Achieng Otieno', title: 'Research associate', organisation: 'Partner university', email: 'a.otieno@example.org', roles: ['expert_reviewer'], domains: ['Health', 'WASH'], status: 'active', initials: 'AT', persona: 'Expert reviewer (health, WASH)' },
  { id: 'u-adj', name: 'Prof. Fatou Diop', title: 'Senior reviewer', organisation: 'Partner university', email: 'f.diop@example.org', roles: ['adjudicator', 'expert_reviewer'], domains: ['Education', 'Health'], status: 'active', initials: 'FD', persona: 'Adjudicator / senior reviewer' },
  { id: 'u-sme', name: 'Dr. Samuel Okello', title: 'Agricultural economist', organisation: 'Ministry partner', email: 's.okello@example.org', roles: ['sme'], domains: ['Agriculture'], status: 'active', initials: 'SO', persona: 'Subject matter expert (agriculture)' },
  { id: 'u-user', name: 'Mariam Nakato', title: 'Policy analyst', organisation: 'Ministry partner', email: 'm.nakato@example.org', roles: ['evidence_user'], domains: [], status: 'active', initials: 'MN', persona: 'Evidence user / policymaker' },
  { id: 'u-rev-d', name: 'Peter Kimaro', title: 'Research associate', organisation: 'Partner university', email: 'p.kimaro@example.org', roles: ['expert_reviewer'], domains: ['Education'], status: 'invited', initials: 'PK', persona: 'Invited reviewer' },
];

export const DEFAULT_USER_ID = 'u-manager';
