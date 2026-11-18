import { BarChart3, ClipboardCheck, FileInput, Globe2, Grid3x3, LayoutDashboard, Library, Settings2, type LucideIcon } from 'lucide-react';
import type { Permission } from '@/types';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  any: Permission[]; // shown if the user holds any of these
  group: 'Overview' | 'Workflow' | 'Explore' | 'System';
}

export const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, any: ['dashboard.view'], group: 'Overview' },
  { to: '/ingestion', label: 'Evidence Ingestion', icon: FileInput, any: ['ingest.upload', 'ingest.import', 'ingest.view_all'], group: 'Workflow' },
  { to: '/screening', label: 'Screening & Validation', icon: ClipboardCheck, any: ['review.perform', 'review.monitor', 'adjudicate.perform', 'sme.domain_input'], group: 'Workflow' },
  { to: '/library', label: 'Evidence Library', icon: Library, any: ['library.view_published'], group: 'Explore' },
  { to: '/gap-maps', label: 'Evidence Gap Maps', icon: Grid3x3, any: ['gapmap.view'], group: 'Explore' },
  { to: '/transferability', label: 'Transferability', icon: Globe2, any: ['transfer.use'], group: 'Explore' },
  { to: '/reports', label: 'Reports & Insights', icon: BarChart3, any: ['reports.view'], group: 'Explore' },
  { to: '/admin', label: 'Administration', icon: Settings2, any: ['admin.users', 'admin.validation', 'admin.taxonomy.view', 'admin.audit', 'admin.settings', 'admin.collections', 'admin.legal'], group: 'System' },
];
