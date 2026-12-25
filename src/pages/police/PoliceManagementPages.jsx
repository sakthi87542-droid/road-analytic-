import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  GitBranch,
  History,
  RefreshCw,
  Send,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  ADMIN_DISTRICTS,
  POLICE_STATIONS,
  POLICE_UNITS,
  getDistrictName,
  getPoliceHierarchyChain,
  getStationById,
} from '../../data/tamilNaduHierarchy';
import {
  ROLE_LABELS,
  SEVERITY_LEVELS,
  VEHICLE_CATEGORIES,
  WORKFLOW_STATUSES,
} from '../../data/demoDataset';
import { getDefaultPoliceRoute, useAuth } from '../../context/AuthContext';
import { usePoliceData } from '../../components/police/PoliceLayout';
import {
  createLocalDemoAccount,
  fetchAuthorizedUsers,
  resetLocalDemoMutations,
  transitionWorkflowStatus,
} from '../../services/dataService';
import {
  exportRecordsToCSV,
  exportRecordsToExcel,
  exportRecordsToPDF,
} from '../../utils/exportUtils';

const WORKFLOW_BADGE = {
  Draft: 'bg-[#0B1713] text-[#A5B5AE] border-[#263D34]',
  Submitted: 'bg-[#00C99A]/15 text-[#A6FFE0] border-[#00C99A]/35',
  'Under Review': 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  'Returned for Correction': 'bg-red-500/15 text-red-300 border-red-400/35',
  Approved: 'bg-[#00C99A]/20 text-[#00C99A] border-[#00C99A]/40',
  Published: 'bg-[#00C99A] text-[#050B09] border-[#00C99A]',
  Rejected: 'bg-red-600/20 text-red-300 border-red-500/40',
};

export function PoliceAccidentsListPage({ filterMode = 'all', title = 'Authorized Accident Records' }) {
  const { user, authMode } = useAuth();
  const { records, globalSearch, syncAllData } = usePoliceData();
  const [search, setSearch] = useState('');
  const [stationId, setStationId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [severity, setSeverity] = useState('ALL');
  const [vehicle, setVehicle] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const scopedStations =
    user.role === 'station_officer'
      ? POLICE_STATIONS.filter((s) => s.id === user.policeStationId)
      : POLICE_STATIONS.filter((s) => s.adminDistrictId === 'dist-chennai');

  const filtered = useMemo(() => {
    const q = (search || globalSearch).trim().toLowerCase();
    return records.filter((r) => {
      if (filterMode === 'drafts' && r.workflowStatus !== 'Draft') return false;
      if (filterMode === 'submissions' && !['Submitted', 'Returned for Correction'].includes(r.workflowStatus)) return false;
      if (filterMode === 'approvals' && !['Submitted', 'Under Review', 'Approved'].includes(r.workflowStatus)) return false;
      if (stationId !== 'ALL' && r.policeStationId !== stationId) return false;
      if (status !== 'ALL' && r.workflowStatus !== status) return false;
      if (severity !== 'ALL' && r.severity !== severity) return false;
      if (vehicle !== 'ALL' && !(r.vehicleCategories || []).includes(vehicle)) return false;
      if (dateFrom && r.accidentDate < dateFrom) return false;
      if (q) {
        const hay = `${r.accidentId} ${r.publicId} ${r.generalLocation} ${r.roadName} ${getDistrictName(
          r.adminDistrictId
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, filterMode, stationId, status, severity, vehicle, dateFrom, search, globalSearch]);

  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const canEdit = user.role === 'station_officer' || Boolean(user.permissions?.canEdit);
  const canReview = user.role === 'district_admin' || user.role === 'state_admin' || user.role === 'zone_officer';

  async function handleTransition(rec, nextStatus, customNote) {
    setBusyId(rec.id);
    setMsg('');
    try {
      await transitionWorkflowStatus(
        rec.id,
        nextStatus,
        customNote || `Status updated to ${nextStatus}`,
        user,
        authMode
      );
      await syncAllData();
      setMsg(`Record ${rec.accidentId} moved to "${nextStatus}".`);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmReject(e) {
    e.preventDefault();
    if (!rejectTarget) return;
    const target = rejectTarget;
    const note = rejectReason.trim() || 'Rejected during approval review';
    setRejectTarget(null);
    setRejectReason('');
    await handleTransition(target, 'Rejected', note);
  }

  return (
    <div className="w-full flex-1 flex flex-col space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-[#F5F7F6]">
            {title} ({filtered.length.toLocaleString('en-IN')})
          </h2>
          <p className="text-xs text-[#A5B5AE]">Jurisdiction-scoped records enforced by role &amp; database RLS</p>
        </div>
        {(user.role === 'station_officer' || user.permissions?.canCreate) && (
          <Link to="/police/accidents/new" className="px-4 py-2 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs font-bold transition">
            + Register Accident
          </Link>
        )}
      </div>

      {msg && (
        <div className="rounded-xl bg-[#00C99A]/15 border border-[#00C99A]/40 px-4 py-2.5 text-xs font-semibold text-[#A6FFE0]">
          {msg}
        </div>
      )}

      {rejectTarget && (
        <form
          onSubmit={confirmReject}
          className="rounded-2xl bg-red-500/15 border border-red-500/40 p-4 space-y-3 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-red-300 flex items-center gap-1.5">
              <XCircle className="w-4 h-4 text-[#F87171]" />
              Reject Pending Report: <span className="font-mono text-[#F5F7F6]">{rejectTarget.accidentId}</span>
            </p>
            <button
              type="button"
              onClick={() => { setRejectTarget(null); setRejectReason(''); }}
              className="text-xs font-semibold text-[#A5B5AE] hover:text-[#F5F7F6]"
            >
              Cancel
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter reason for rejection (recorded in audit history)..."
              className="flex-1 rounded-xl border border-red-400/40 bg-[#0B1713] text-[#F5F7F6] placeholder-[#A5B5AE]/60 px-3 py-2 text-xs outline-none focus:border-[#F87171]"
            />
            <button
              type="submit"
              disabled={busyId === rejectTarget.id}
              className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
            >
              Confirm Reject
            </button>
          </div>
        </form>
      )}

      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 shadow-lg">
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search Accident ID or road..."
          className="rounded-lg border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] placeholder-[#A5B5AE]/60 px-3 py-2 text-xs outline-none focus:border-[#00C99A]"
        />
        <select value={stationId} onChange={(e) => { setStationId(e.target.value); setPage(1); }} className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#0B1713] text-[#F5F7F6]">
          <option value="ALL">All Authorized Stations</option>
          {scopedStations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#0B1713] text-[#F5F7F6]">
          <option value="ALL">All Statuses</option>
          {WORKFLOW_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
        <select value={severity} onChange={(e) => { setSeverity(e.target.value); setPage(1); }} className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#0B1713] text-[#F5F7F6]">
          <option value="ALL">All Severities</option>
          {SEVERITY_LEVELS.map((sv) => <option key={sv} value={sv}>{sv}</option>)}
        </select>
        <select value={vehicle} onChange={(e) => { setVehicle(e.target.value); setPage(1); }} className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#0B1713] text-[#F5F7F6]">
          <option value="ALL">All Vehicles</option>
          {VEHICLE_CATEGORIES.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="rounded-lg border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] px-3 py-2 text-xs" />
      </div>

      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] overflow-x-auto shadow-lg">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0B1713] border-b border-[#263D34] text-[#A5B5AE] uppercase">
            <tr>
              <th className="py-3 px-4">Accident ID</th>
              <th className="py-3 px-4">Date &amp; Time</th>
              <th className="py-3 px-4">Station &amp; Area</th>
              <th className="py-3 px-4">Vehicles</th>
              <th className="py-3 px-4">Casualties</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#263D34] text-[#F5F7F6]">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-[#0B1713]">
                <td className="py-3 px-4 font-mono font-bold text-[#A6FFE0] whitespace-nowrap">{r.accidentId}</td>
                <td className="py-3 px-4 whitespace-nowrap text-[#A5B5AE]">{r.accidentDate} {r.accidentTime}</td>
                <td className="py-3 px-4">
                  <span className="font-semibold text-[#F5F7F6] block">{r.generalLocation}</span>
                  <span className="text-[11px] text-[#A5B5AE]">{getStationById(r.policeStationId)?.name}</span>
                </td>
                <td className="py-3 px-4 text-[#A5B5AE]">{r.vehicleCategory}</td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <span className="text-[#F87171] font-semibold">{r.fatalityCount}F</span> /{' '}
                  <span className="text-[#FBBF24] font-semibold">{r.injuredCount}I</span>
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${WORKFLOW_BADGE[r.workflowStatus]}`}>
                    {r.workflowStatus}
                  </span>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <Link to={`/police/accidents/${r.id}`} className="p-1.5 rounded-lg border border-[#263D34] bg-[#0B1713] text-[#A5B5AE] hover:border-[#00C99A] hover:text-[#A6FFE0]" title="View">
                      <Eye className="w-3.5 h-3.5" />
                    </Link>
                    {canEdit && (
                      <Link to={`/police/accidents/${r.id}/edit`} className="p-1.5 rounded-lg border border-[#263D34] bg-[#0B1713] hover:border-[#00C99A] text-[#00C99A]" title="Edit">
                        <Edit3 className="w-3.5 h-3.5" />
                      </Link>
                    )}
                    {r.workflowStatus === 'Draft' && (
                      <button type="button" disabled={busyId === r.id} onClick={() => handleTransition(r, 'Submitted')} className="px-2 py-1 rounded bg-[#00C99A] text-[#050B09] text-[10px] font-bold">
                        Submit
                      </button>
                    )}
                    {canReview && r.workflowStatus === 'Submitted' && (
                      <button type="button" disabled={busyId === r.id} onClick={() => handleTransition(r, 'Approved')} className="px-2 py-1 rounded bg-[#00C99A] text-[#050B09] text-[10px] font-bold">
                        Approve
                      </button>
                    )}
                    {(user.role === 'district_admin' || user.role === 'state_admin') && ['Submitted', 'Under Review', 'Approved'].includes(r.workflowStatus) && (
                      <button type="button" disabled={busyId === r.id} onClick={() => handleTransition(r, 'Published')} className="px-2 py-1 rounded bg-[#059669] text-white text-[10px] font-bold">
                        Publish
                      </button>
                    )}
                    {canReview && ['Submitted', 'Under Review', 'Approved'].includes(r.workflowStatus) && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => { setRejectTarget(r); setRejectReason(''); }}
                        className="px-2 py-1 rounded bg-red-500/15 border border-red-400/35 text-red-300 hover:bg-[#DC2626] hover:text-white text-[10px] font-semibold transition"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-[#A5B5AE]">
        <span>Page {safePage} of {totalPages}</span>
        <div className="flex gap-2">
          <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 rounded border border-[#263D34] bg-[#101C18] text-[#F5F7F6] disabled:opacity-40">Previous</button>
          <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-3 py-1 rounded border border-[#263D34] bg-[#101C18] text-[#F5F7F6] disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
}

export function PoliceRecordDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, authMode } = useAuth();
  const { records, auditLogs, syncAllData } = usePoliceData();
  const [reviewNote, setReviewNote] = useState('');
  const [msg, setMsg] = useState('');

  const rec = records.find((r) => r.id === id);
  if (!rec) {
    return (
      <div className="w-full flex-1 flex flex-col items-center justify-center bg-[#101C18] rounded-2xl border border-[#263D34] p-6 text-center space-y-3">
        <h2 className="text-xl font-bold text-[#F5F7F6]">Record Not Found or Outside Jurisdiction</h2>
        <Link to={getDefaultPoliceRoute(user)} className="inline-block px-4 py-2 rounded-lg bg-[#00C99A] text-[#050B09] text-xs font-bold">
          Back to Police Portal
        </Link>
      </div>
    );
  }

  const st = getStationById(rec.policeStationId);
  const chain = st ? getPoliceHierarchyChain(st.circleId) : [];
  const recAudits = auditLogs.filter((a) => a.accidentRecordId === rec.id || a.accidentId === rec.accidentId);
  const canReview = user.role === 'district_admin' || user.role === 'state_admin' || user.role === 'zone_officer';
  const canEdit = user.role === 'station_officer' || Boolean(user.permissions?.canEdit);

  async function doTransition(nextStatus) {
    setMsg('');
    try {
      await transitionWorkflowStatus(rec.id, nextStatus, reviewNote, user, authMode);
      await syncAllData();
      setMsg(`Record updated to "${nextStatus}". Public portal synchronized.`);
      setReviewNote('');
    } catch (err) {
      setMsg(err.message);
    }
  }

  return (
    <div className="w-full flex-1 flex flex-col space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A6FFE0] hover:text-[#00C99A]">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        {canEdit && (
          <Link to={`/police/accidents/${rec.id}/edit`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs font-bold transition">
            <Edit3 className="w-3.5 h-3.5" /> Edit / Propose Revision
          </Link>
        )}
      </div>

      {msg && <div className="rounded-xl bg-[#00C99A]/15 border border-[#00C99A]/40 p-3 text-xs font-semibold text-[#A6FFE0]">{msg}</div>}

      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] overflow-hidden shadow-lg">
        <div className="bg-[#0B1713] border-b border-[#263D34] text-[#F5F7F6] px-6 py-4 flex flex-wrap justify-between items-center gap-2">
          <div>
            <p className="text-[11px] text-[#00C99A] uppercase font-bold">Internal Police Case File (v{rec.version})</p>
            <h2 className="text-xl font-display font-bold font-mono text-[#A6FFE0]">{rec.accidentId}</h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#101C18] border border-[#263D34] text-[#A6FFE0] text-xs font-bold">{rec.workflowStatus}</span>
        </div>

        <div className="p-6 space-y-5 text-xs sm:text-sm text-[#F5F7F6]">
          <div className="bg-[#0B1713] rounded-xl p-3 border border-[#263D34] text-xs text-[#A5B5AE]">
            <strong className="text-[#F5F7F6]">Police Hierarchy:</strong> Tamil Nadu &rarr; {chain.map((c) => c.name).join(' → ')} &rarr; <strong className="text-[#A6FFE0]">{st?.name}</strong>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div><span className="text-[#A5B5AE] block text-xs">District</span><strong>{getDistrictName(rec.adminDistrictId)}</strong></div>
            <div><span className="text-[#A5B5AE] block text-xs">Date &amp; Time</span><strong>{rec.accidentDate} {rec.accidentTime}</strong></div>
            <div><span className="text-[#A5B5AE] block text-xs">Public ID</span><strong className="font-mono text-[#A6FFE0]">{rec.publicId}</strong></div>
            <div><span className="text-[#A5B5AE] block text-xs">General Area</span><strong>{rec.generalLocation}</strong></div>
            <div><span className="text-[#A5B5AE] block text-xs">Road</span><strong>{rec.roadName} ({rec.roadType})</strong></div>
            <div><span className="text-[#A5B5AE] block text-xs">Vehicles</span><strong>{rec.vehicleCategory}</strong></div>
            <div><span className="text-[#A5B5AE] block text-xs">Severity</span><strong>{rec.severity}</strong></div>
            <div><span className="text-[#A5B5AE] block text-xs">Casualties</span><strong>{rec.fatalityCount} Fatal / {rec.injuredCount} Injured</strong></div>
            <div><span className="text-[#A5B5AE] block text-xs">Reporting Officer</span><strong>{rec.reportingOfficerName}</strong></div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-[#0B1713] rounded-xl p-4 border border-[#263D34]">
              <p className="text-xs font-bold uppercase text-[#A5B5AE] mb-1">Internal Police Description (Restricted)</p>
              <p className="text-xs sm:text-sm text-[#F5F7F6]">{rec.internalDescription}</p>
            </div>
            <div className="bg-[#00C99A]/10 rounded-xl p-4 border border-[#00C99A]/35">
              <p className="text-xs font-bold uppercase text-[#00C99A] mb-1">Privacy-Safe Public Summary</p>
              <p className="text-xs sm:text-sm text-[#F5F7F6]">{rec.publicSummary}</p>
            </div>
          </div>

          {/* Pending Revisions (Section 14) */}
          {(rec.revisions || []).length > 0 && (
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 space-y-2">
              <p className="text-xs font-bold uppercase text-amber-300">Proposed Revisions History</p>
              {rec.revisions.map((rv) => (
                <div key={rv.id} className="bg-[#0B1713] rounded-lg p-3 border border-[#263D34] text-xs">
                  <p className="font-bold text-[#F5F7F6]">v{rv.versionNumber} ({rv.revisionStatus}) — {rv.correctionReason}</p>
                  <p className="text-[#A5B5AE] mt-1">
                    Proposed Casualties: {rv.proposedData?.fatalityCount} Fatal, {rv.proposedData?.injuredCount} Injured &bull;{' '}
                    Summary: {rv.proposedData?.publicSummary}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Workflow Review Actions */}
          {(canReview || (rec.workflowStatus === 'Draft' || rec.workflowStatus === 'Returned for Correction')) && (
            <div className="pt-4 border-t border-[#263D34] space-y-3">
              <input
                type="text"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Optional review / approval / return note..."
                className="w-full rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] placeholder-[#A5B5AE]/60 px-3 py-2 text-xs outline-none focus:border-[#00C99A]"
              />
              <div className="flex flex-wrap gap-2">
                {['Draft', 'Returned for Correction'].includes(rec.workflowStatus) && (
                  <button type="button" onClick={() => doTransition('Submitted')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00C99A] text-[#050B09] text-xs font-bold">
                    <Send className="w-3.5 h-3.5" /> Resubmit / Submit for Review
                  </button>
                )}
                {canReview && ['Submitted', 'Under Review'].includes(rec.workflowStatus) && (
                  <>
                    <button type="button" onClick={() => doTransition('Approved')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00C99A] text-[#050B09] text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve Report
                    </button>
                    <button type="button" onClick={() => doTransition('Returned for Correction')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-amber-400/40 bg-amber-500/10 text-amber-300 text-xs font-semibold">
                      <RefreshCw className="w-3.5 h-3.5" /> Return for Correction
                    </button>
                  </>
                )}
                {(user.role === 'district_admin' || user.role === 'state_admin') && ['Submitted', 'Under Review', 'Approved'].includes(rec.workflowStatus) && (
                  <button type="button" onClick={() => doTransition('Published')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] text-white text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Approve &amp; Publish to Public Website
                  </button>
                )}
                {canReview && ['Submitted', 'Under Review', 'Approved'].includes(rec.workflowStatus) && (
                  <button type="button" onClick={() => doTransition('Rejected')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-500/15 border border-red-400/40 text-red-300 hover:bg-[#DC2626] hover:text-white text-xs font-semibold transition">
                    <XCircle className="w-3.5 h-3.5" /> Reject Report
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Record Audit Timeline */}
      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-lg space-y-3">
        <h3 className="font-display font-bold text-sm text-[#F5F7F6]">Record Audit Timeline</h3>
        {recAudits.length === 0 ? (
          <p className="text-xs text-[#A5B5AE]">No recent audit entries logged for this record yet.</p>
        ) : (
          recAudits.map((a) => (
            <div key={a.id} className="text-xs border-l-2 border-[#00C99A] pl-3 py-1">
              <p className="font-semibold text-[#F5F7F6]">{a.action} by <span className="text-[#A6FFE0]">{a.actorName}</span></p>
              <p className="text-[#A5B5AE]">{a.summary} &bull; {new Date(a.createdAt).toLocaleString('en-IN')}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function PoliceStationsPage() {
  const { records } = usePoliceData();
  const stations = POLICE_STATIONS.filter((s) => s.adminDistrictId === 'dist-chennai');

  return (
    <div className="w-full flex-1 flex flex-col space-y-4">
      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-lg">
        <h2 className="text-lg font-display font-bold text-[#F5F7F6] flex items-center gap-2">
          <GitBranch className="w-5 h-5 text-[#00C99A]" />
          Chennai Police Jurisdictions (Flexible Non-1:1 Hierarchy)
        </h2>
        <p className="text-xs text-[#A5B5AE] mt-1">
          Chennai District includes {stations.length} Traffic Investigation stations spanning Greater Chennai, Avadi, and Tambaram Police Commissionerates.
        </p>
      </div>

      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] overflow-x-auto shadow-lg">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0B1713] border-b border-[#263D34] text-[#A5B5AE] uppercase">
            <tr>
              <th className="py-3 px-4">Police Station</th>
              <th className="py-3 px-4">Admin District</th>
              <th className="py-3 px-4">Command Hierarchy</th>
              <th className="py-3 px-4">Total Cases</th>
              <th className="py-3 px-4">Published</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#263D34] text-[#F5F7F6]">
            {stations.map((st) => {
              const chain = getPoliceHierarchyChain(st.circleId);
              const list = records.filter((r) => r.policeStationId === st.id);
              return (
                <tr key={st.id} className="hover:bg-[#0B1713]">
                  <td className="py-3 px-4">
                    <span className="font-bold text-[#F5F7F6] block">{st.name}</span>
                    <span className="font-mono text-[11px] text-[#A6FFE0]">{st.stationCode}</span>
                  </td>
                  <td className="py-3 px-4 font-semibold">{getDistrictName(st.adminDistrictId)}</td>
                  <td className="py-3 px-4 text-[#A5B5AE]">{chain.map((c) => c.name).join(' → ')}</td>
                  <td className="py-3 px-4 font-bold">{list.length}</td>
                  <td className="py-3 px-4 text-[#00C99A] font-semibold">{list.filter((r) => r.isPublished).length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PoliceReportsPage() {
  const { user } = useAuth();
  const { records } = usePoliceData();
  const scopeLabel = 'Chennai District';

  return (
    <div className="w-full flex-1 bg-[#101C18] rounded-2xl border border-[#263D34] p-4 sm:p-5 shadow-lg space-y-4">
      <h2 className="text-xl font-display font-bold text-[#F5F7F6]">Police Operational Report Exports</h2>
      <p className="text-xs sm:text-sm text-[#A5B5AE]">
        Export {records.length.toLocaleString('en-IN')} authorized records ({scopeLabel}) to PDF, CSV, or Excel.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => exportRecordsToPDF(records, { title: 'Authorized Police Monitoring Report', selectedDistrict: scopeLabel, generatedBy: user.fullName, isPoliceMode: true })} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs font-bold transition">
          <Download className="w-4 h-4" /> Export Police PDF
        </button>
        <button type="button" onClick={() => exportRecordsToCSV(records, { isPoliceMode: true, filenamePrefix: 'tn_police_report' })} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] hover:border-[#00C99A] text-xs font-semibold transition">
          <FileSpreadsheet className="w-4 h-4 text-[#00C99A]" /> Export Police CSV
        </button>
        <button type="button" onClick={() => exportRecordsToExcel(records, { isPoliceMode: true, filenamePrefix: 'tn_police_report' })} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] hover:border-[#00C99A] text-xs font-semibold transition">
          <FileSpreadsheet className="w-4 h-4 text-[#A6FFE0]" /> Export Excel (.xlsx)
        </button>
      </div>
    </div>
  );
}

export function PoliceAuditPage() {
  const { auditLogs } = usePoliceData();
  return (
    <div className="w-full flex-1 bg-[#101C18] rounded-2xl border border-[#263D34] p-4 sm:p-5 shadow-lg space-y-4">
      <h2 className="text-xl font-display font-bold text-[#F5F7F6] flex items-center gap-2">
        <History className="w-5 h-5 text-[#00C99A]" />
        Immutable Audit History ({auditLogs.length})
      </h2>
      <div className="space-y-3">
        {auditLogs.map((log) => (
          <div key={log.id} className="rounded-xl border border-[#263D34] bg-[#0B1713] p-4 flex flex-wrap justify-between gap-2 text-xs">
            <div>
              <span className="px-2 py-0.5 rounded bg-[#00C99A]/15 border border-[#00C99A]/30 text-[#A6FFE0] font-bold mr-2">{log.action}</span>
              <span className="font-mono font-bold text-[#F5F7F6]">{log.accidentId}</span>
              <p className="text-[#F5F7F6] mt-1">{log.summary}</p>
              <p className="text-[#A5B5AE] mt-0.5">Officer: {log.actorName} ({log.actorRole})</p>
            </div>
            <span className="text-[#A5B5AE]">{new Date(log.createdAt).toLocaleString('en-IN')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PoliceUsersPage() {
  const { user, authMode } = useAuth();
  const [users, setUsers] = useState([]);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    designation: '',
    badgeNumber: '',
    role: 'district_admin',
    adminDistrictId: 'dist-chennai',
    policeStationId: 'ps-chn-anna-nagar',
    password: '',
  });

  useEffect(() => {
    fetchAuthorizedUsers(user, authMode).then(setUsers).catch((e) => setMsg(e.message));
  }, [user, authMode]);

  async function handleCreate(e) {
    e.preventDefault();
    setMsg('');
    try {
      await createLocalDemoAccount(form, form.password, user);
      const refreshed = await fetchAuthorizedUsers(user, authMode);
      setUsers(refreshed);
      setMsg(`Created demo officer account @${form.username}`);
    } catch (err) {
      setMsg(err.message);
    }
  }

  return (
    <div className="w-full flex-1 flex flex-col space-y-4">
      <div className="w-full flex-1 bg-[#101C18] rounded-2xl border border-[#263D34] p-4 sm:p-5 shadow-lg space-y-4">
        <h2 className="text-xl font-display font-bold text-[#F5F7F6] flex items-center gap-2">
          <Users className="w-5 h-5 text-[#00C99A]" />
          State Administrator — Officer &amp; Jurisdiction Management
        </h2>
        {msg && <p className="text-xs font-semibold text-[#A6FFE0]">{msg}</p>}

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#0B1713] p-4 rounded-xl border border-[#263D34]">
          <input required placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#101C18] text-[#F5F7F6]" />
          <input required placeholder="Officer Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#101C18] text-[#F5F7F6]" />
          <input required placeholder="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#101C18] text-[#F5F7F6]" />
          <input required type="password" minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#101C18] text-[#F5F7F6]" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#101C18] text-[#F5F7F6]">
            <option value="district_admin">District Administrator</option>
            <option value="station_officer">Police Station Officer</option>
            <option value="zone_officer">Zone Officer</option>
          </select>
          <select value={form.adminDistrictId} disabled className="rounded-lg border border-[#263D34] px-3 py-2 text-xs bg-[#050B09] text-[#A5B5AE]">
            <option value="dist-chennai">Chennai</option>
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs font-bold px-4 py-2 transition">
            <UserPlus className="w-3.5 h-3.5" /> Provision Demo Account
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B1713] border-b border-[#263D34] text-[#A5B5AE] uppercase">
              <tr>
                <th className="py-3 px-4">Officer</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Jurisdiction</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263D34] text-[#F5F7F6]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-semibold">{u.fullName} <span className="text-[#A5B5AE] font-mono">(@{u.username})</span></td>
                  <td className="py-3 px-4">{ROLE_LABELS[u.role]}</td>
                  <td className="py-3 px-4">{u.adminDistrictId ? getDistrictName(u.adminDistrictId) : 'Statewide'}</td>
                  <td className="py-3 px-4 text-[#00C99A] font-semibold">{u.isActive ? 'Active' : 'Disabled'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function PoliceSettingsPage() {
  const { user, authMode } = useAuth();
  const { syncAllData } = usePoliceData();
  const [done, setDone] = useState(false);

  return (
    <div className="w-full flex-1 bg-[#101C18] rounded-2xl border border-[#263D34] p-4 sm:p-5 shadow-lg space-y-5">
      <h2 className="text-xl font-display font-bold text-[#F5F7F6]">Portal Settings &amp; Security</h2>
      <div className="grid sm:grid-cols-2 gap-4 text-xs bg-[#0B1713] rounded-xl p-4 border border-[#263D34] text-[#F5F7F6]">
        <div><span className="text-[#A5B5AE] block">Officer</span><strong>{user.fullName}</strong></div>
        <div><span className="text-[#A5B5AE] block">Role</span><strong className="text-[#00C99A]">{ROLE_LABELS[user.role]}</strong></div>
        <div><span className="text-[#A5B5AE] block">Auth Mode</span><strong>{authMode === 'supabase' ? 'Supabase Auth Connected' : 'Local Demo Preview Mode'}</strong></div>
        <div><span className="text-[#A5B5AE] block">Badge Number</span><strong>{user.badgeNumber}</strong></div>
      </div>

      <button
        type="button"
        onClick={async () => {
          resetLocalDemoMutations();
          await syncAllData();
          setDone(true);
        }}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] hover:border-[#00C99A] text-xs font-semibold transition"
      >
        <RefreshCw className="w-4 h-4 text-[#00C99A]" />
        Reset Local Demo Changes
      </button>
      {done && <p className="text-xs text-[#00C99A] font-semibold">Local demo mutations cleared and dataset refreshed.</p>}
    </div>
  );
}
