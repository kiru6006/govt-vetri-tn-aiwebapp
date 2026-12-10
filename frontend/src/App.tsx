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
import { ForbiddenPage } from './pages/public/ForbiddenPage';
import { AskVetriAIPage } from './pages/public/AskVetriAIPage';
import { RouteGuard } from './components/common/RoleGuardsAndBanners';
import { ActionCockpit } from './pages/official/ActionCockpit';
import { GapDossierPage } from './pages/official/GapDossierPage';
import { NodalWorkspace } from './pages/official/NodalWorkspace';
import { ModerationDesk } from './pages/official/ModerationDesk';
import { DPMUCmsPage } from './pages/official/DPMUCmsPage';
import { AssemblyQueue } from './pages/official/AssemblyQueue';
import { ExecutiveAnalyticsPage } from './pages/official/ExecutiveAnalyticsPage';
import { AdminConsolePage } from './pages/official/AdminConsolePage';
import { AccountabilityHubPage } from './pages/official/AccountabilityHubPage';
import { ExpandedCategoryPage } from './pages/official/ExpandedCategoryPage';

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
            <Route path="/ask-ai" element={<AskVetriAIPage />} />
            <Route path="/forbidden" element={<ForbiddenPage />} />
            <Route path="/privacy-rights" element={<PrivacyRightsPage />} />
            <Route path="/citizen/dashboard" element={<RouteGuard capability="citizen:dashboard"><CitizenDashboardPage /></RouteGuard>} />
            <Route path="/me" element={<RouteGuard capability="citizen:dashboard"><CitizenDashboardPage /></RouteGuard>} />

            {/* Official Action Cockpit Workspace (Capability Route-Guarded) */}
            <Route path="/official/cockpit" element={<RouteGuard capability="cockpit:read"><ActionCockpit /></RouteGuard>} />
            <Route path="/official/category/:slug" element={<RouteGuard capability="cockpit:read"><ExpandedCategoryPage /></RouteGuard>} />
            <Route path="/official/executive" element={<RouteGuard capability="analytics:read"><ExecutiveAnalyticsPage /></RouteGuard>} />
            <Route path="/official/dossier/:entityType/:entityId" element={<RouteGuard capability="dossier:read"><GapDossierPage /></RouteGuard>} />
            <Route path="/official/nodal" element={<RouteGuard capability="nodal:inbox"><NodalWorkspace /></RouteGuard>} />
            <Route path="/official/moderation" element={<RouteGuard capability="moderation:read"><ModerationDesk /></RouteGuard>} />
            <Route path="/official/cms" element={<RouteGuard capability="cms:read"><DPMUCmsPage /></RouteGuard>} />
            <Route path="/official/assembly" element={<RouteGuard capability="assembly:read"><AssemblyQueue /></RouteGuard>} />
            <Route path="/official/admin" element={<RouteGuard capability="audit:read"><AdminConsolePage /></RouteGuard>} />
            <Route path="/official/accountability" element={<RouteGuard capability="field:verify"><AccountabilityHubPage /></RouteGuard>} />
          </Routes>
        </AppShell>
      </HashRouter>
    </QueryClientProvider>
  );
}

export default App;
