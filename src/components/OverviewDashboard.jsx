import React from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  FilePlus2,
  HeartPulse,
  ShieldCheck,
  Skull,
} from 'lucide-react';
import { ADMIN_DISTRICTS, POLICE_STATIONS, getDistrictName, getStationById } from '../data/tamilNaduHierarchy';
import ChartsPanel from './ChartsPanel';

function StatCard({ title, value, subtitle, icon: Icon, accent = 'navy' }) {
  const accentStyles = {
    navy: 'bg-navy-50 text-navy-800 border-navy-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{title}</p>
        <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-navy-950">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className={`p-2.5 rounded-xl border ${accentStyles[accent]}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}

export default function OverviewDashboard({ user, records, onNavigate, onEditRecord }) {
  const totalAccidents = records.length;
  const totalFatalities = records.reduce((sum, r) => sum + (r.fatalityCount || 0), 0);
  const totalInjured = records.reduce((sum, r) => sum + (r.injuredCount || 0), 0);
  const verifiedCount = records.filter((r) => r.reportStatus === 'Verified' || r.reportStatus === 'Closed').length;
  const pendingCount = records.filter((r) => r.reportStatus === 'Submitted' || r.reportStatus === 'Draft').length;

  const activeDistrictCount = new Set(records.map((r) => r.adminDistrictId)).size;
  const activeStationCount = new Set(records.map((r) => r.policeStationId)).size;

  const heading =
    user.role === 'state_admin'
      ? 'Tamil Nadu Statewide Road Accident Command'
      : user.role === 'district_admin'
      ? `${getDistrictName(user.adminDistrictId)} District Monitoring Dashboard`
      : `${getStationById(user.policeStationId)?.name || 'Police Station'} Dashboard`;

  const subheading =
    user.role === 'state_admin'
      ? `Monitoring all ${ADMIN_DISTRICTS.length} administrative districts and ${POLICE_STATIONS.length} police stations across Tamil Nadu.`
      : user.role === 'district_admin'
      ? `Restricted to ${getDistrictName(user.adminDistrictId)} District — tracking station submissions, blackspots, and casualties.`
      : `Station Officer portal — register, update, and submit accident reports for your assigned police station only.`;

  return (
    <div className="space-y-6">
      {/* Official Hero Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 rounded-2xl p-6 text-white shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-md bg-white/10 border border-white/20 text-[11px] font-semibold uppercase tracking-wider">
              Tamil Nadu Police Traffic Wing
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/30 text-amber-200 text-[11px] font-bold uppercase">
              Fictional Demo Data
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-display font-bold">{heading}</h1>
          <p className="text-xs sm:text-sm text-navy-200 mt-1 max-w-2xl">{subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('add-accident')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-navy-950 hover:bg-navy-50 text-xs sm:text-sm font-semibold shadow-xs transition"
          >
            <FilePlus2 className="w-4 h-4" />
            Register Accident
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition"
          >
            Generate Report
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Accidents"
          value={totalAccidents}
          subtitle={
            user.role === 'state_admin'
              ? `Across ${activeDistrictCount} active districts`
              : `Across ${activeStationCount} reporting station(s)`
          }
          icon={Activity}
          accent="navy"
        />
        <StatCard
          title="Total Fatalities"
          value={totalFatalities}
          subtitle={`${totalAccidents ? ((totalFatalities / totalAccidents) * 100).toFixed(1) : 0}% fatal ratio per incident`}
          icon={Skull}
          accent="red"
        />
        <StatCard
          title="Total Injured Persons"
          value={totalInjured}
          subtitle="Recorded across filtered incidents"
          icon={HeartPulse}
          accent="amber"
        />
        <StatCard
          title="Verified vs Pending"
          value={`${verifiedCount} / ${pendingCount}`}
          subtitle={`${verifiedCount} verified/closed • ${pendingCount} awaiting action`}
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      {/* Role-Specific Highlights */}
      {user.role === 'district_admin' && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-navy-50 text-navy-800">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-950">
                {getDistrictName(user.adminDistrictId)} Non-1:1 Police Jurisdiction Active
              </p>
              <p className="text-xs text-slate-500">
                Includes stations from Greater Chennai, Avadi, and Tambaram Police Commissionerates operating inside{' '}
                {getDistrictName(user.adminDistrictId)} administrative boundaries.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('stations')}
            className="text-xs font-semibold text-navy-800 hover:underline"
          >
            Inspect Station Submissions &rarr;
          </button>
        </div>
      )}

      {/* Compact Overview Charts */}
      <ChartsPanel records={records} userRole={user.role} compact />

      {/* Recent Incidents Quick Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display font-bold text-base text-navy-950">
              Recent Road Accident Submissions
            </h3>
            <p className="text-xs text-slate-500">Latest 6 records within your authorized scope</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('records')}
            className="text-xs font-semibold text-navy-800 hover:underline"
          >
            View All {records.length} Records &rarr;
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-2.5 pr-4">Accident ID</th>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">District / Station</th>
                <th className="py-2.5 pr-4">Location</th>
                <th className="py-2.5 pr-4">Fatal / Inj</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.slice(0, 6).map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-mono font-semibold text-navy-900">{r.accidentId}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{r.accidentDate}</td>
                  <td className="py-2.5 pr-4">
                    <span className="font-semibold text-slate-800">{getDistrictName(r.adminDistrictId)}</span>
                    <span className="block text-[11px] text-slate-500">
                      {getStationById(r.policeStationId)?.name}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-700">{r.accidentLocation}</td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <span className="text-red-600 font-semibold">{r.fatalityCount}</span> /{' '}
                    <span className="text-amber-700 font-semibold">{r.injuredCount}</span>
                  </td>
                  <td className="py-2.5 pr-4 font-medium">{r.reportStatus}</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onEditRecord(r)}
                      className="text-navy-800 font-semibold hover:underline"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    No records found in this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Reminder */}
      <div className="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 text-xs text-slate-600 flex items-center gap-2.5">
        {user.role === 'state_admin' ? (
          <ShieldCheck className="w-4 h-4 text-navy-700 shrink-0" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
        )}
        <span>
          Access control enforced: {user.role === 'state_admin' ? 'Statewide View' : 'Restricted Role Scope'}. All
          demo statistics are fictional for academic evaluation.
        </span>
      </div>
    </div>
  );
}
