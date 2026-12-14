import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Printer, ShieldCheck } from 'lucide-react';
import { ADMIN_DISTRICTS, getDistrictById, getDistrictName } from '../../data/tamilNaduHierarchy';
import { SEVERITY_LEVELS, VEHICLE_CATEGORIES } from '../../data/demoDataset';
import { usePublicData } from '../../context/PublicDataContext';
import { useLanguage } from '../../context/LanguageContext';

export function PublicAccidentsListPage() {
  const { records } = usePublicData();
  const { getLocalizedDistrictName } = useLanguage();
  const [search, setSearch] = useState('');
  const [districtId, setDistrictId] = useState('ALL');
  const [vehicle, setVehicle] = useState('ALL');
  const [severity, setSeverity] = useState('ALL');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (districtId !== 'ALL' && r.adminDistrictId !== districtId) return false;
      if (vehicle !== 'ALL' && !(r.vehicleCategories || []).includes(vehicle)) return false;
      if (severity !== 'ALL' && r.severity !== severity) return false;
      if (q) {
        const hay = `${r.publicId} ${r.generalLocation} ${r.accidentType} ${getDistrictName(r.adminDistrictId)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, search, districtId, vehicle, severity]);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">
          Published Road Accident Information
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Privacy-safe public summaries ({filtered.length.toLocaleString('en-IN')} published records).
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search Public ID or area..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
        />
        <select value={districtId} onChange={(e) => { setDistrictId(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All 38 Districts</option>
          {ADMIN_DISTRICTS.map((d) => <option key={d.id} value={d.id}>{getLocalizedDistrictName(d.id, d.name)}</option>)}
        </select>
        <select value={vehicle} onChange={(e) => { setVehicle(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All Vehicles</option>
          {VEHICLE_CATEGORIES.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select value={severity} onChange={(e) => { setSeverity(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All Severities</option>
          {SEVERITY_LEVELS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase">
            <tr>
              <th className="py-3 px-4">Public ID</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">District</th>
              <th className="py-3 px-4">General Location</th>
              <th className="py-3 px-4">Vehicle Category</th>
              <th className="py-3 px-4">Accident Type</th>
              <th className="py-3 px-4">Injured</th>
              <th className="py-3 px-4">Fatalities</th>
              <th className="py-3 px-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.publicId} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-mono font-bold text-[#071B36] whitespace-nowrap">{r.publicId}</td>
                <td className="py-3 px-4 whitespace-nowrap">{r.accidentDate}</td>
                <td className="py-3 px-4 font-semibold">{getLocalizedDistrictName(r.adminDistrictId, getDistrictName(r.adminDistrictId))}</td>
                <td className="py-3 px-4">{r.generalLocation}</td>
                <td className="py-3 px-4">{r.vehicleCategory}</td>
                <td className="py-3 px-4">{r.accidentType}</td>
                <td className="py-3 px-4 text-[#EA8A15] font-semibold">{r.injuredCount}</td>
                <td className="py-3 px-4 text-[#DC2626] font-semibold">{r.fatalityCount}</td>
                <td className="py-3 px-4 text-right">
                  <Link to={`/accidents/${r.publicId}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#eef3fa] text-[#2563EB] font-semibold hover:bg-[#2563EB] hover:text-white transition">
                    <Eye className="w-3.5 h-3.5" /> View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-[#64748B]">
        <span>Page {safePage} of {totalPages}</span>
        <div className="flex gap-2">
          <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-40">Previous</button>
          <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
}

export function PublicAccidentDetailPage() {
  const { publicId } = useParams();
  const { records } = usePublicData();
  const record = records.find((r) => r.publicId === publicId);

  if (!record) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-display font-bold text-[#071B36]">Published Record Not Found</h1>
        <p className="text-sm text-[#64748B]">This record may be unpublished or the ID is invalid.</p>
        <Link to="/accidents" className="inline-block px-4 py-2 rounded-lg bg-[#071B36] text-white text-sm font-semibold">
          Back to Published Records
        </Link>
      </div>
    );
  }

  const district = getDistrictById(record.adminDistrictId);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to={district ? `/district/${district.slug}` : '/accidents'} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to {district ? `${district.name} District` : 'Published Records'}
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
        >
          <Printer className="w-4 h-4" />
          Print Summary
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="bg-[#071B36] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#0D9488]/30 border border-teal-400/40 text-teal-200 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Published Accident Information
            </span>
            <h1 className="mt-2 text-xl sm:text-2xl font-display font-bold font-mono">
              ACCIDENT ID: {record.publicId}
            </h1>
          </div>
          <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-semibold">
            Academic Demo — Fictional Data
          </span>
        </div>

        <div className="p-6 space-y-6 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              ['Date', record.accidentDate],
              ['Time Period', record.timePeriod],
              ['District', getDistrictName(record.adminDistrictId)],
              ['General Location', record.generalLocation],
              ['Vehicle Category', record.vehicleCategory],
              ['Accident Type', record.accidentType],
              ['Weather', record.weatherConditions],
              ['Road Condition', record.roadConditions],
              ['Vehicles Involved', String(record.vehiclesInvolved)],
              ['Injured Persons', String(record.injuredCount)],
              ['Fatalities', String(record.fatalityCount)],
              ['Severity', record.severity],
            ].map(([label, value]) => (
              <div key={label} className="bg-[#F4F7FB] rounded-xl p-3.5 border border-slate-200">
                <span className="text-[11px] font-bold uppercase text-[#64748B] block">{label}</span>
                <span className="font-semibold text-[#14213D] mt-0.5 block">{value}</span>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <span className="text-xs font-bold uppercase text-[#64748B] block mb-1">Public Summary</span>
            <p className="text-[#14213D] leading-relaxed">{record.publicSummary}</p>
          </div>

          <p className="text-xs text-[#64748B] border-t border-slate-100 pt-4">
            Published Timestamp: {record.publishedAt ? new Date(record.publishedAt).toLocaleString('en-IN') : record.accidentDate}.
            Personal details, vehicle registration numbers, and internal police notes are strictly excluded for public privacy.
          </p>
        </div>
      </div>
    </div>
  );
}
