import React from 'react';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { PublicDataProvider } from './context/PublicDataContext';
import PublicLayout from './components/public/PublicLayout';
import HomePage from './pages/public/HomePage';
import DistrictsDirectoryPage from './pages/public/DistrictsDirectoryPage';
import DistrictDetailPage from './pages/public/DistrictDetailPage';
import CompareDistrictsPage from './pages/public/CompareDistrictsPage';
import PublicAnalyticsPage from './pages/public/PublicAnalyticsPage';
import RoadExplorerPage from './pages/public/RoadExplorerPage';
import {
  PublicAccidentDetailPage,
  PublicAccidentsListPage,
} from './pages/public/PublicRecordsPages';
import {
  AboutPage,
  NotFoundPage,
  PrivacyPage,
  PublicReportsPage,
  RoadSafetyPage,
  UnauthorizedPage,
} from './pages/public/PublicExtraPages';
import PoliceLoginPage from './pages/police/PoliceLoginPage';
import PoliceLayout, { ProtectedPoliceRoute } from './components/police/PoliceLayout';
import PoliceDashboardPage from './pages/police/PoliceDashboardPage';
import PoliceMultiStepFormPage from './pages/police/PoliceMultiStepFormPage';
import PoliceRoadDatabasePage from './pages/police/PoliceRoadDatabasePage';
import {
  PoliceAccidentsListPage,
  PoliceAnalyticsPage,
  PoliceAuditPage,
  PoliceRecordDetailPage,
  PoliceReportsPage,
  PoliceSettingsPage,
  PoliceStationsPage,
  PoliceUsersPage,
} from './pages/police/PoliceManagementPages';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected application error.' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-red-200 p-8 max-w-md text-center space-y-4 shadow-sm">
            <h1 className="text-xl font-bold text-[#071B36]">Something went wrong</h1>
            <p className="text-sm text-[#64748B]">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-4 py-2 rounded-lg bg-[#071B36] text-white text-sm font-semibold"
            >
              Reload Portal
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PublicShell() {
  return (
    <PublicLayout>
      <Outlet />
    </PublicLayout>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <PublicDataProvider>
            <BrowserRouter>
              <Routes>
                {/* PUBLIC PORTAL ROUTES (No Login Required) */}
                <Route element={<PublicShell />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/areas" element={<DistrictsDirectoryPage />} />
                  <Route path="/area/:slug" element={<DistrictDetailPage />} />
                  <Route path="/districts" element={<DistrictsDirectoryPage />} />
                  <Route path="/district/:slug" element={<DistrictDetailPage />} />
                  <Route path="/roads" element={<RoadExplorerPage />} />
                  <Route path="/accidents" element={<PublicAccidentsListPage />} />
                  <Route path="/accidents/:publicId" element={<PublicAccidentDetailPage />} />
                  <Route path="/analytics" element={<PublicAnalyticsPage />} />
                  <Route path="/compare" element={<CompareDistrictsPage />} />
                  <Route path="/reports" element={<PublicReportsPage />} />
                  <Route path="/road-safety" element={<RoadSafetyPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/unauthorized" element={<UnauthorizedPage />} />
                </Route>

                {/* SEPARATE POLICE LOGIN */}
                <Route path="/police/login" element={<PoliceLoginPage />} />

                {/* PROTECTED POLICE MANAGEMENT PORTAL */}
                <Route element={<ProtectedPoliceRoute />}>
                  <Route element={<PoliceLayout />}>
                    <Route path="/police/dashboard" element={<PoliceDashboardPage />} />
                    <Route path="/police/accidents" element={<PoliceAccidentsListPage filterMode="all" title="All Authorized Accident Records" />} />
                    <Route path="/police/accidents/new" element={<PoliceMultiStepFormPage />} />
                    <Route path="/police/accidents/:id" element={<PoliceRecordDetailPage />} />
                    <Route path="/police/accidents/:id/edit" element={<PoliceMultiStepFormPage />} />
                    <Route path="/police/drafts" element={<PoliceAccidentsListPage filterMode="drafts" title="Draft Accident Reports" />} />
                    <Route path="/police/submissions" element={<PoliceAccidentsListPage filterMode="submissions" title="Submitted & Returned Reports" />} />
                    <Route path="/police/approvals" element={<PoliceAccidentsListPage filterMode="approvals" title="Pending Approvals & Publication Queue" />} />
                    <Route path="/police/stations" element={<PoliceStationsPage />} />
                    <Route path="/police/roads" element={<PoliceRoadDatabasePage />} />
                    <Route path="/police/analytics" element={<PoliceAnalyticsPage />} />
                    <Route path="/police/reports" element={<PoliceReportsPage />} />
                    <Route path="/police/audit" element={<PoliceAuditPage />} />
                    <Route path="/police/settings" element={<PoliceSettingsPage />} />

                    <Route element={<ProtectedPoliceRoute allowedRoles={['state_admin']} />}>
                      <Route path="/police/users" element={<PoliceUsersPage />} />
                    </Route>
                  </Route>
                </Route>

                {/* 404 */}
                <Route
                  path="*"
                  element={
                    <PublicLayout>
                      <NotFoundPage />
                    </PublicLayout>
                  }
                />
              </Routes>
            </BrowserRouter>
          </PublicDataProvider>
        </AuthProvider>
      </LanguageProvider>
    </AppErrorBoundary>
  );
}
