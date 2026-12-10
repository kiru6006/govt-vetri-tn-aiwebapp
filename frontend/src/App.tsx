import React from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from './components/common/AppShell';
import { HomePortal } from './pages/public/HomePortal';
import { VetriDirectory } from './pages/public/VetriDirectory';
import { ProjectDetail } from './pages/public/ProjectDetail';
import { MakkalForum } from './pages/public/MakkalForum';
import { PetitionDetail } from './pages/public/PetitionDetail';
import { DepartmentsKYG } from './pages/public/DepartmentsKYG';
import { PrivacyRightsPage } from './pages/public/PrivacyRightsPage';
import { CitizenDashboardPage } from './pages/public/CitizenDashboardPage';
import { PublicDirectoriesPage } from './pages/public/PublicDirectoriesPage';
import { ActionCockpit } from './pages/official/ActionCockpit';
import { GapDossierPage } from './pages/official/GapDossierPage';
import { NodalWorkspace } from './pages/official/NodalWorkspace';
import { ModerationDesk } from './pages/official/ModerationDesk';
import { DPMUCmsPage } from './pages/official/DPMUCmsPage';
import { AssemblyQueue } from './pages/official/AssemblyQueue';
import { ExecutiveAnalyticsPage } from './pages/official/ExecutiveAnalyticsPage';
import { AdminConsolePage } from './pages/official/AdminConsolePage';
import { AccountabilityHubPage } from './pages/official/AccountabilityHubPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 15_000, retry: 1 },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <AppShell>
          <Routes>
            {/* Public Citizen Workspace */}
            <Route path="/" element={<HomePortal />} />
            <Route path="/vetri" element={<VetriDirectory />} />
            <Route path="/vetri/:id" element={<ProjectDetail />} />
            <Route path="/makkal" element={<MakkalForum />} />
            <Route path="/makkal/:id" element={<PetitionDetail />} />
            <Route path="/departments" element={<DepartmentsKYG />} />
            <Route path="/directories" element={<PublicDirectoriesPage />} />
            <Route path="/citizen/dashboard" element={<CitizenDashboardPage />} />
            <Route path="/privacy-rights" element={<PrivacyRightsPage />} />

            {/* Official Action Cockpit Workspace */}
            <Route path="/official/cockpit" element={<ActionCockpit />} />
            <Route path="/official/executive" element={<ExecutiveAnalyticsPage />} />
            <Route path="/official/dossier/:entityType/:entityId" element={<GapDossierPage />} />
            <Route path="/official/nodal" element={<NodalWorkspace />} />
            <Route path="/official/moderation" element={<ModerationDesk />} />
            <Route path="/official/cms" element={<DPMUCmsPage />} />
            <Route path="/official/assembly" element={<AssemblyQueue />} />
            <Route path="/official/admin" element={<AdminConsolePage />} />
            <Route path="/official/accountability" element={<AccountabilityHubPage />} />
          </Routes>
        </AppShell>
      </HashRouter>
    </QueryClientProvider>
  );
}

export default App;
