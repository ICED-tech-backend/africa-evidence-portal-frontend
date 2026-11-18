import { HashRouter, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './store';
import { ToastProvider } from '@/components/ui/feedback';
import { AppShell } from '@/components/layout/AppShell';
import { RequirePermission } from './RequirePermission';
import { Dashboard } from '@/pages/Dashboard';
import { Ingestion } from '@/pages/Ingestion';
import { RecordInspector } from '@/pages/RecordInspector';
import { Screening } from '@/pages/Screening';
import { ReviewWorkspace } from '@/pages/ReviewWorkspace';
import { AdjudicationWorkspace } from '@/pages/AdjudicationWorkspace';
import { EvidenceLibrary } from '@/pages/EvidenceLibrary';
import { EvidenceDetail } from '@/pages/EvidenceDetail';
import { EvidenceGapMap } from '@/pages/EvidenceGapMap';
import { Transferability } from '@/pages/Transferability';
import { Reports } from '@/pages/Reports';
import { Administration } from '@/pages/Administration';
import { NotFound } from '@/pages/NotFound';

// HashRouter keeps the demo working as a single static file (no server rewrites needed).
export function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <HashRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<Dashboard />} />
              <Route path="ingestion" element={<RequirePermission any={['ingest.upload', 'ingest.import', 'ingest.view_all']}><Ingestion /></RequirePermission>} />
              <Route path="ingestion/:id" element={<RequirePermission any={['ingest.upload', 'ingest.import', 'ingest.view_all', 'review.monitor']}><RecordInspector /></RequirePermission>} />
              <Route path="screening" element={<RequirePermission any={['review.perform', 'review.monitor', 'adjudicate.perform', 'sme.domain_input']}><Screening /></RequirePermission>} />
              <Route path="screening/review/:assignmentId" element={<RequirePermission any={['review.perform']}><ReviewWorkspace /></RequirePermission>} />
              <Route path="screening/adjudicate/:id" element={<RequirePermission any={['adjudicate.perform']}><AdjudicationWorkspace /></RequirePermission>} />
              <Route path="library" element={<RequirePermission any={['library.view_published']}><EvidenceLibrary /></RequirePermission>} />
              <Route path="library/:id" element={<RequirePermission any={['library.view_published']}><EvidenceDetail /></RequirePermission>} />
              <Route path="gap-maps" element={<RequirePermission any={['gapmap.view']}><EvidenceGapMap /></RequirePermission>} />
              <Route path="transferability" element={<RequirePermission any={['transfer.use']}><Transferability /></RequirePermission>} />
              <Route path="reports" element={<RequirePermission any={['reports.view']}><Reports /></RequirePermission>} />
              <Route path="admin" element={<RequirePermission any={['admin.users', 'admin.validation', 'admin.taxonomy.view', 'admin.audit', 'admin.settings', 'admin.collections', 'admin.legal']}><Administration /></RequirePermission>} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </HashRouter>
      </ToastProvider>
    </StoreProvider>
  );
}
