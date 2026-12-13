import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './components/LoginPage';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import TopBar from './components/TopBar';
import FilterBar, { DEFAULT_FILTERS, applyFilters } from './components/FilterBar';
import OverviewDashboard from './components/OverviewDashboard';
import AccidentRecordsTable from './components/AccidentRecordsTable';
import AccidentForm from './components/AccidentForm';
import ChartsPanel from './components/ChartsPanel';
import { DistrictAnalysisView, PoliceStationsView } from './components/DistrictAndStationsView';
import { AuditHistoryView, ReportsView } from './components/ReportsAndAuditView';
import { SettingsView, UserManagementView } from './components/UserManagementAndSettings';
import {
  createAccidentRecord,
  fetchScopedData,
  updateAccidentRecord,
} from './services/dataService';

function DashboardShell() {
  const { user, loading: authLoading, authMode, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [records, setRecords] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [globalSearch, setGlobalSearch] = useState('');
  const [editingRecord, setEditingRecord] = useState(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    setDataError('');
    try {
      const res = await fetchScopedData(user);
      setRecords(res.accidents);
      setAuditLogs(res.auditLogs);
    } catch (err) {
      setDataError(err.message || 'Unable to load monitoring data.');
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      setActiveTab('overview');
      setFilters(DEFAULT_FILTERS);
      setGlobalSearch('');
      setEditingRecord(null);
      loadData();
    }
  }, [user, loadData]);

  // Guard against accessing a tab not allowed for current role
  const allowedTabIds = useMemo(
    () => (user ? NAV_ITEMS.filter((n) => n.roles.includes(user.role)).map((n) => n.id) : []),
    [user]
  );

  useEffect(() => {
    if (user && !allowedTabIds.includes(activeTab)) {
      setActiveTab('overview');
    }
  }, [user, activeTab, allowedTabIds]);

  const filteredRecords = useMemo(
    () => applyFilters(records, filters, globalSearch),
    [records, filters, globalSearch]
  );

  const notifications = useMemo(() => {
    const alerts = [];
    const pending = records.filter((r) => r.reportStatus === 'Submitted' || r.reportStatus === 'Draft');
    if (pending.length > 0) {
      alerts.push({
        id: 'notif-pending',
        title: `${pending.length} Report(s) Awaiting Review/Submission`,
        detail: `Latest: ${pending[0].accidentId} at ${pending[0].accidentLocation}`,
      });
    }
    const fatalRecent = records.filter((r) => r.fatalityCount > 0).slice(0, 2);
    fatalRecent.forEach((f) => {
      alerts.push({
        id: `notif-fatal-${f.id}`,
        title: `Fatal Incident Alert: ${f.accidentId}`,
        detail: `${f.fatalityCount} fatality(s) reported at ${f.accidentLocation}`,
      });
    });
    return alerts;
  }, [records]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-navy-950 flex items-center justify-center text-white text-sm">
        Initializing Tamil Nadu Road Accident Monitoring Portal...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  async function handleSaveNew(payload) {
    await createAccidentRecord(payload, user);
    await loadData();
  }

  async function handleUpdateExisting(recordId, updates) {
    await updateAccidentRecord(recordId, updates, user);
    setEditingRecord(null);
    await loadData();
  }

  async function handleQuickStatusUpdate(rec, newStatus) {
    await updateAccidentRecord(rec.id, { reportStatus: newStatus }, user);
    await loadData();
  }

  function handleStartEdit(rec) {
    setEditingRecord(rec);
    setActiveTab('add-accident');
  }

  function handleGlobalSearch(val) {
    setGlobalSearch(val);
    if (val.trim() && activeTab !== 'records' && activeTab !== 'analytics' && activeTab !== 'overview') {
      setActiveTab('records');
    }
  }

  const showFilterBar = ['overview', 'records', 'analytics', 'reports'].includes(activeTab);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        user={user}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab !== 'add-accident') setEditingRecord(null);
          setActiveTab(tab);
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          user={user}
          authMode={authMode}
          globalSearch={globalSearch}
          onGlobalSearchChange={handleGlobalSearch}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={logout}
          notifications={notifications}
          onSelectTab={setActiveTab}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {dataError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {dataError}
            </div>
          )}

          {showFilterBar && (
            <FilterBar
              user={user}
              filters={filters}
              onChange={setFilters}
              onReset={() => {
                setFilters(DEFAULT_FILTERS);
                setGlobalSearch('');
              }}
            />
          )}

          {dataLoading ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
              Loading authorized records...
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewDashboard
                  user={user}
                  records={filteredRecords}
                  onNavigate={setActiveTab}
                  onEditRecord={handleStartEdit}
                />
              )}

              {activeTab === 'records' && (
                <AccidentRecordsTable
                  records={filteredRecords}
                  user={user}
                  onEditRecord={handleStartEdit}
                  onQuickStatusUpdate={handleQuickStatusUpdate}
                />
              )}

              {activeTab === 'add-accident' && (
                <AccidentForm
                  user={user}
                  existingRecords={records}
                  editingRecord={editingRecord}
                  onSaveNew={handleSaveNew}
                  onUpdateExisting={handleUpdateExisting}
                  onCancelEdit={() => setEditingRecord(null)}
                />
              )}

              {activeTab === 'district-analysis' && (
                <DistrictAnalysisView
                  user={user}
                  records={records}
                  onFilterByDistrict={(districtId) => {
                    setFilters((f) => ({ ...f, districtId, stationId: 'ALL' }));
                    setActiveTab('records');
                  }}
                />
              )}

              {activeTab === 'stations' && (
                <PoliceStationsView user={user} records={records} />
              )}

              {activeTab === 'analytics' && (
                <ChartsPanel records={filteredRecords} userRole={user.role} compact={false} />
              )}

              {activeTab === 'reports' && (
                <ReportsView user={user} records={filteredRecords} />
              )}

              {activeTab === 'audit' && <AuditHistoryView auditLogs={auditLogs} />}

              {activeTab === 'users' && user.role === 'state_admin' && (
                <UserManagementView user={user} />
              )}

              {activeTab === 'settings' && (
                <SettingsView user={user} authMode={authMode} onDataReset={loadData} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DashboardShell />
    </AuthProvider>
  );
}
