import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DatasetsPage } from '../../pages/datasets/DatasetsPage';
import { PlanComparePage } from '../../pages/plans/PlanComparePage';
import { PlansPage } from '../../pages/plans/PlansPage';
import { SettingsPage } from '../../pages/settings/SettingsPage';
import { WorkspacePage } from '../../pages/workspace/WorkspacePage';
import { AppLayout } from '../layouts/AppLayout';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<WorkspacePage />} />
          <Route path="/datasets" element={<DatasetsPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/plans/compare" element={<PlanComparePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
