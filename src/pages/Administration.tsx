import { useSearchParams } from 'react-router-dom';
import { useStore } from '@/app/store';
import { Page, PageHeader } from '@/components/ui/page';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UsersTab } from './admin/UsersTab';
import { ValidationTab } from './admin/ValidationTab';
import { TaxonomyTab } from './admin/TaxonomyTab';
import { AuditTab, CollectionsTab, EvaluationTab, LegalTab, ReviewersTab, SettingsTab } from './admin/OtherTabs';
import type { Permission } from '@/types';
import type { ReactNode } from 'react';

const TABS: { id: string; label: string; any: Permission[]; el: ReactNode }[] = [
  { id: 'users', label: 'Users & roles', any: ['admin.users'], el: <UsersTab /> },
  { id: 'reviewers', label: 'Reviewers', any: ['admin.users', 'review.assign'], el: <ReviewersTab /> },
  { id: 'validation', label: 'Validation rules', any: ['admin.validation', 'review.monitor'], el: <ValidationTab /> },
  { id: 'taxonomy', label: 'Taxonomy', any: ['admin.taxonomy.view'], el: <TaxonomyTab /> },
  { id: 'collections', label: 'Collections', any: ['admin.collections'], el: <CollectionsTab /> },
  { id: 'audit', label: 'Audit log', any: ['admin.audit'], el: <AuditTab /> },
  { id: 'legal', label: 'Legal & uploads', any: ['admin.legal'], el: <LegalTab /> },
  { id: 'settings', label: 'Settings', any: ['admin.settings'], el: <SettingsTab /> },
  { id: 'evaluation', label: 'Evaluation', any: ['metrics.view'], el: <EvaluationTab /> },
];

export function Administration() {
  const { can } = useStore();
  const [sp, setSp] = useSearchParams();
  const tabs = TABS.filter((t) => t.any.some((p) => can(p)));
  const tab = tabs.some((t) => t.id === sp.get('tab')) ? sp.get('tab')! : tabs[0]?.id;
  return (
    <Page>
      <PageHeader title="Administration" description="Permissions, validation policy, taxonomy, collections, audit and platform configuration. Tabs shown depend on your permissions." />
      <Tabs value={tab} onValueChange={(v) => setSp({ tab: v })}>
        <TabsList label="Administration" className="mb-3.5 rounded-t-panel bg-white px-3">
          {tabs.map((t) => <TabsTrigger key={t.id} value={t.id}>{t.label}</TabsTrigger>)}
        </TabsList>
        {tabs.map((t) => <TabsContent key={t.id} value={t.id}>{t.el}</TabsContent>)}
      </Tabs>
    </Page>
  );
}
