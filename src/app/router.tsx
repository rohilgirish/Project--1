import { createBrowserRouter } from 'react-router-dom';
import { Shell } from '../components/layout/Shell';
import { LandingPage } from '../pages/LandingPage';
import { SetupPage } from '../pages/SetupPage';
import { OverviewPage } from '../pages/OverviewPage';
import { ProtocolsPage } from '../pages/ProtocolsPage';
import { ProtocolEditorPage } from '../pages/ProtocolEditorPage';
import { ExperimentsPage } from '../pages/ExperimentsPage';
import { ExperimentWorkspacePage } from '../pages/ExperimentWorkspacePage';
import { EvidenceLibraryPage } from '../pages/EvidenceLibraryPage';
import { ReviewQueuePage } from '../pages/ReviewQueuePage';
import { CompareRunsPage } from '../pages/CompareRunsPage';
import { ReportsPage } from '../pages/ReportsPage';
import { SettingsPage } from '../pages/SettingsPage';
import { LabCatalogPage, LabCasePage } from '../pages/LabCatalogPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Shell />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'setup', element: <SetupPage /> },
      { path: 'overview', element: <OverviewPage /> },
      { path: 'protocols', element: <ProtocolsPage /> },
      { path: 'protocols/:id', element: <ProtocolEditorPage /> },
      { path: 'experiments', element: <ExperimentsPage /> },
      { path: 'experiments/:id', element: <LabCasePage /> },
      { path: 'lab-catalog', element: <LabCatalogPage /> },
      { path: 'lab-catalog/:id', element: <LabCasePage /> },
      { path: 'runs/:id', element: <ExperimentWorkspacePage /> },
      { path: 'evidence', element: <EvidenceLibraryPage /> },
      { path: 'review', element: <ReviewQueuePage /> },
      { path: 'compare', element: <CompareRunsPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
