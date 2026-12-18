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
        <div className="h-28 rounded-2xl bg-white border animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-2xl bg-white border animate-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner & Quick Actions */}
      <div className="bg-[#071B36] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
            {user.adminDistrictId
              ? `${getDistrictName(user.adminDistrictId)} Jurisdiction Command`
              : 'Tamil Nadu State Command'}
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-display font-extrabold">
            Welcome back, {user.fullName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {user.designation} &bull; {records.length.toLocaleString('en-IN')} authorized records in your jurisdiction
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {(user.role === 'station_officer' || user.permissions?.canCreate) && (
            <Link
              to="/police/accidents/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold"
            >
              <FilePlus2 className="w-4 h-4" />
              Add Accident Report
            </Link>
          )}
          {canReview && (
            <Link
              to="/police/approvals"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold"
            >
              <FileCheck2 className="w-4 h-4" />
              Review Pending Approvals
            </Link>
          )}
          <Link
            to="/police/areas"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold"
          >
            <MapPin className="w-4 h-4" />
            Chennai Area View
          </Link>
          <Link
            to="/police/reports"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold"
          >
            Export Reports
          </Link>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm text-emerald-900 font-medium">
          {toast}
        </div>
      )}

      {/* 7 Required Dashboard Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {[
          { label: "Today's Accidents", val: metrics.todayCount, icon: Activity, color: 'text-[#2563EB] bg-blue-50' },
          { label: "This Month's", val: metrics.monthCount, icon: CalendarDays, color: 'text-[#071B36] bg-slate-100' },
          { label: 'Total Fatalities', val: metrics.fatalities, icon: Skull, color: 'text-[#DC2626] bg-red-50' },
          { label: 'Total Injured', val: metrics.injured, icon: HeartPulse, color: 'text-[#EA8A15] bg-amber-50' },
          { label: 'Pending Reports', val: metrics.pendingCount, icon: FileClock, color: 'text-[#2563EB] bg-blue-50' },
          { label: 'Approved / Published', val: metrics.approvedCount, icon: CheckCircle2, color: 'text-[#16A34A] bg-emerald-50' },
          { label: 'Needs Correction', val: metrics.correctionCount, icon: AlertCircle, color: 'text-[#DC2626] bg-red-50' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${c.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="mt-2.5 text-xl sm:text-2xl font-display font-extrabold text-[#071B36]">
                {c.val.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] font-semibold text-[#64748B] mt-0.5">{c.label}</p>
            </div>
          );
        })}
      </div>

      {/* Pending Approvals + Recent Audit Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#071B36] flex items-center gap-2">
              <Send className="w-4 h-4 text-[#2563EB]" />
              Recent Submissions &amp; Pending Approvals
            </h3>
            <Link to="/police/approvals" className="text-xs font-semibold text-[#2563EB] hover:underline">
              Open Queue &rarr;
            </Link>
          </div>

          <div className="space-y-2.5">
            {pendingApprovals.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">No pending submissions in queue.</p>
            ) : (
              pendingApprovals.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50">
                  <div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/police/accidents/${r.id}`)}
                        className="font-mono font-bold text-xs text-[#071B36] hover:text-[#2563EB]"
                      >
                        {r.accidentId}
                      </button>
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                        {r.workflowStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#14213D] font-medium mt-0.5">
                      {r.generalLocation} &bull; {getStationById(r.policeStationId)?.name}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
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
                          className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-[11px] font-semibold"
                        >
                          Approve
                        </button>
                      )}
                      {(user.role === 'district_admin' || user.role === 'state_admin') && (
                        <button
                          type="button"
                          disabled={actionBusy === r.id}
                          onClick={() => handleQuickTransition(r, 'Published')}
                          className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-[11px] font-semibold"
                        >
                          Publish
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={actionBusy === r.id}
                        onClick={() => handleQuickTransition(r, 'Returned for Correction')}
                        className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 text-[11px] font-semibold"
                      >
                        Return
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy === r.id}
                        onClick={() => handleQuickTransition(r, 'Rejected')}
                        className="px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-[#DC2626] hover:bg-[#DC2626] hover:text-white text-[11px] font-semibold transition"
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
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-display font-bold text-base text-[#071B36] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#0D9488]" />
              Station Reporting Status
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {stationSummary.map((st) => (
                <div key={st.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[#F4F7FB]">
                  <div className="min-w-0 pr-2">
                    <p className="font-semibold text-[#071B36] truncate">{st.name}</p>
                    <p className="text-[11px] text-[#64748B]">{st.stationCode}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-[#071B36]">{st.total} Total</span>
                    <span className="block text-[10px] text-[#0D9488] font-semibold">
                      {st.published} Pub &bull; {st.pending} Pend
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#071B36]">Recent Authorized Activities</h3>
              <Link to="/police/audit" className="text-xs font-semibold text-[#2563EB] hover:underline">
                Full Audit &rarr;
              </Link>
            </div>
            <div className="space-y-2">
              {auditLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="text-xs border-l-2 border-[#2563EB] pl-3 py-1">
                  <p className="font-semibold text-[#071B36]">{log.action} &bull; {log.accidentId}</p>
                  <p className="text-[11px] text-[#64748B] truncate">{log.summary}</p>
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
