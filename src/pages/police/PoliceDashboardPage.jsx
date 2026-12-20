import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  FileCheck2,
  FileClock,
  FilePlus2,
  HeartPulse,
  MapPin,
  Send,
  Skull,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePoliceData } from '../../components/police/PoliceLayout';
import DistrictLeafletMap from '../../components/maps/DistrictLeafletMap';
import { POLICE_STATIONS, getDistrictById, getDistrictName, getStationById } from '../../data/tamilNaduHierarchy';
import { transitionWorkflowStatus } from '../../services/dataService';

export default function PoliceDashboardPage() {
  const { user, authMode } = useAuth();
  const { records, auditLogs, loading, syncAllData } = usePoliceData();
  const navigate = useNavigate();
  const [actionBusy, setActionBusy] = useState(null);
  const [toast, setToast] = useState('');

  const todayStr = '2026-12-13';
  const monthPrefix = '2026-12';

  const metrics = useMemo(() => {
    const todayCount = records.filter((r) => r.accidentDate === todayStr).length;
    const monthCount = records.filter((r) => r.accidentDate.startsWith(monthPrefix)).length;
    const fatalities = records.reduce((s, r) => s + (r.fatalityCount || 0), 0);
    const injured = records.reduce((s, r) => s + (r.injuredCount || 0), 0);
    const pendingCount = records.filter((r) =>
      ['Draft', 'Submitted', 'Under Review'].includes(r.workflowStatus)
    ).length;
    const approvedCount = records.filter((r) =>
      ['Approved', 'Published'].includes(r.workflowStatus)
    ).length;
    const correctionCount = records.filter(
      (r) => r.workflowStatus === 'Returned for Correction'
    ).length;
    return {
      todayCount,
      monthCount,
      fatalities,
      injured,
      pendingCount,
      approvedCount,
      correctionCount,
    };
  }, [records]);

  const pendingApprovals = useMemo(
    () =>
      records
        .filter((r) => ['Submitted', 'Under Review', 'Approved'].includes(r.workflowStatus))
        .slice(0, 6),
    [records]
  );

  const stationSummary = useMemo(() => {
    const scopedStations =
      user.role === 'state_admin' || user.role === 'zone_officer'
        ? POLICE_STATIONS.slice(0, 10)
        : user.role === 'district_admin'
        ? POLICE_STATIONS.filter((s) => s.adminDistrictId === user.adminDistrictId)
        : POLICE_STATIONS.filter((s) => s.id === user.policeStationId);

    return scopedStations.map((st) => {
      const list = records.filter((r) => r.policeStationId === st.id);
      return {
        ...st,
        total: list.length,
        pending: list.filter((r) => ['Draft', 'Submitted', 'Under Review'].includes(r.workflowStatus)).length,
        published: list.filter((r) => r.isPublished).length,
      };
    });
  }, [user, records]);

  const canReview = user.role === 'district_admin' || user.role === 'state_admin' || user.role === 'zone_officer';

  async function handleQuickTransition(rec, nextStatus) {
    setActionBusy(rec.id);
    setToast('');
    try {
      await transitionWorkflowStatus(rec.id, nextStatus, `Quick ${nextStatus} from dashboard`, user, authMode);
      await syncAllData();
      setToast(`${rec.accidentId} updated to "${nextStatus}". Public statistics synchronized.`);
    } catch (err) {
      setToast(err.message);
    } finally {
      setActionBusy(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-2xl bg-[#101C18] border border-[#263D34] animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-2xl bg-[#101C18] border border-[#263D34] animate-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner & Quick Actions */}
      <div className="bg-gradient-to-br from-[#0B1713] via-[#101C18] to-[#081F18] text-[#F5F7F6] rounded-2xl border border-[#263D34] p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#00C99A]">
            {user.adminDistrictId
              ? `${getDistrictName(user.adminDistrictId)} Jurisdiction Command`
              : 'Tamil Nadu State Command'}
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-display font-extrabold text-[#F5F7F6]">
            Welcome back, <span className="text-[#A6FFE0]">{user.fullName}</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#A5B5AE] mt-1">
            {user.designation} &bull; {records.length.toLocaleString('en-IN')} authorized records in your jurisdiction
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {(user.role === 'station_officer' || user.permissions?.canCreate) && (
            <Link
              to="/police/accidents/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs sm:text-sm font-bold transition"
            >
              <FilePlus2 className="w-4 h-4" />
              Add Accident Report
            </Link>
          )}
          {canReview && (
            <Link
              to="/police/approvals"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1713] border border-[#00C99A]/45 hover:border-[#00C99A] text-[#A6FFE0] text-xs sm:text-sm font-semibold transition"
            >
              <FileCheck2 className="w-4 h-4 text-[#00C99A]" />
              Review Pending Approvals
            </Link>
          )}
          <Link
            to="/police/areas"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#050B09]/70 hover:border-[#00C99A] border border-[#263D34] text-[#F5F7F6] text-xs sm:text-sm font-semibold transition"
          >
            <MapPin className="w-4 h-4 text-[#00C99A]" />
            Chennai Area View
          </Link>
          <Link
            to="/police/reports"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#050B09]/70 hover:border-[#00C99A] border border-[#263D34] text-[#F5F7F6] text-xs sm:text-sm font-semibold transition"
          >
            Export Reports
          </Link>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-[#00C99A]/15 border border-[#00C99A]/40 px-4 py-3 text-xs sm:text-sm text-[#A6FFE0] font-medium">
          {toast}
        </div>
      )}

      {/* 7 Required Dashboard Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {[
          { label: "Today's Accidents", val: metrics.todayCount, icon: Activity, color: 'text-[#00C99A] bg-[#0B1713] border border-[#263D34]' },
          { label: "This Month's", val: metrics.monthCount, icon: CalendarDays, color: 'text-[#A6FFE0] bg-[#0B1713] border border-[#263D34]' },
          { label: 'Total Fatalities', val: metrics.fatalities, icon: Skull, color: 'text-[#F87171] bg-red-500/15 border border-red-500/30' },
          { label: 'Total Injured', val: metrics.injured, icon: HeartPulse, color: 'text-[#FBBF24] bg-amber-500/15 border border-amber-500/30' },
          { label: 'Pending Reports', val: metrics.pendingCount, icon: FileClock, color: 'text-[#A6FFE0] bg-[#0B1713] border border-[#263D34]' },
          { label: 'Approved / Published', val: metrics.approvedCount, icon: CheckCircle2, color: 'text-[#00C99A] bg-[#00C99A]/15 border border-[#00C99A]/30' },
          { label: 'Needs Correction', val: metrics.correctionCount, icon: AlertCircle, color: 'text-[#F87171] bg-red-500/15 border border-red-500/30' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-[#101C18] rounded-2xl border border-[#263D34] hover:border-[#00C99A]/45 p-4 shadow-md transition">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${c.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="mt-2.5 text-xl sm:text-2xl font-display font-extrabold text-[#F5F7F6]">
                {c.val.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] font-semibold text-[#A5B5AE] mt-0.5">{c.label}</p>
            </div>
          );
        })}
      </div>

      {/* Pending Approvals + Recent Audit Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#F5F7F6] flex items-center gap-2">
              <Send className="w-4 h-4 text-[#00C99A]" />
              Recent Submissions &amp; Pending Approvals
            </h3>
            <Link to="/police/approvals" className="text-xs font-semibold text-[#00C99A] hover:text-[#A6FFE0] hover:underline">
              Open Queue &rarr;
            </Link>
          </div>

          <div className="space-y-2.5">
            {pendingApprovals.length === 0 ? (
              <p className="text-xs text-[#A5B5AE] py-6 text-center">No pending submissions in queue.</p>
            ) : (
              pendingApprovals.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#263D34] bg-[#0B1713] p-3.5 flex flex-wrap items-center justify-between gap-3 hover:border-[#00C99A]/45 transition">
                  <div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/police/accidents/${r.id}`)}
                        className="font-mono font-bold text-xs text-[#A6FFE0] hover:text-[#00C99A]"
                      >
                        {r.accidentId}
                      </button>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30 text-[10px] font-bold">
                        {r.workflowStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#F5F7F6] font-medium mt-0.5">
                      {r.generalLocation} &bull; {getStationById(r.policeStationId)?.name}
                    </p>
                    <p className="text-[11px] text-[#A5B5AE]">
                      {r.accidentDate} &bull; {r.severity} ({r.fatalityCount} Fatal, {r.injuredCount} Injured)
                    </p>
                  </div>

                  {canReview && (
                    <div className="flex flex-wrap gap-1.5">
                      {r.workflowStatus !== 'Approved' && (
                        <button
                          type="button"
                          disabled={actionBusy === r.id}
                          onClick={() => handleQuickTransition(r, 'Approved')}
                          className="px-2.5 py-1 rounded-lg bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-[11px] font-bold transition"
                        >
                          Approve
                        </button>
                      )}
                      {(user.role === 'district_admin' || user.role === 'state_admin') && (
                        <button
                          type="button"
                          disabled={actionBusy === r.id}
                          onClick={() => handleQuickTransition(r, 'Published')}
                          className="px-2.5 py-1 rounded-lg bg-[#059669] hover:bg-[#00C99A] text-white hover:text-[#050B09] text-[11px] font-bold transition"
                        >
                          Publish
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={actionBusy === r.id}
                        onClick={() => handleQuickTransition(r, 'Returned for Correction')}
                        className="px-2.5 py-1 rounded-lg border border-amber-400/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 text-[11px] font-semibold transition"
                      >
                        Return
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy === r.id}
                        onClick={() => handleQuickTransition(r, 'Rejected')}
                        className="px-2.5 py-1 rounded-lg border border-red-400/40 bg-red-500/15 text-red-300 hover:bg-[#DC2626] hover:text-white text-[11px] font-semibold transition"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Station Reporting Status + Recent Audit */}
        <div className="xl:col-span-5 space-y-6">
          <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-md space-y-3">
            <h3 className="font-display font-bold text-base text-[#F5F7F6] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#00C99A]" />
              Station Reporting Status
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {stationSummary.map((st) => (
                <div key={st.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[#0B1713] border border-[#263D34]">
                  <div className="min-w-0 pr-2">
                    <p className="font-semibold text-[#F5F7F6] truncate">{st.name}</p>
                    <p className="text-[11px] text-[#A5B5AE]">{st.stationCode}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-[#F5F7F6]">{st.total} Total</span>
                    <span className="block text-[10px] text-[#00C99A] font-semibold">
                      {st.published} Pub &bull; {st.pending} Pend
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#F5F7F6]">Recent Authorized Activities</h3>
              <Link to="/police/audit" className="text-xs font-semibold text-[#00C99A] hover:text-[#A6FFE0] hover:underline">
                Full Audit &rarr;
              </Link>
            </div>
            <div className="space-y-2">
              {auditLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="text-xs border-l-2 border-[#00C99A] pl-3 py-1">
                  <p className="font-semibold text-[#F5F7F6]">{log.action} &bull; <span className="text-[#A6FFE0]">{log.accidentId}</span></p>
                  <p className="text-[11px] text-[#A5B5AE] truncate">{log.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Chennai High-Traffic & Area View Map */}
      <DistrictLeafletMap
        district={getDistrictById('dist-chennai')}
        records={records}
        showHighTrafficDefault={false}
      />
    </div>
  );
}
