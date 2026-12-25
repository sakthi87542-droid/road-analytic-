import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Building2,
  Check,
  Download,
  Eye,
  HeartPulse,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Star,
} from 'lucide-react';
import {
  CHENNAI_GENERAL_AREAS,
  POLICE_STATIONS,
  getChennaiAreaBySlug,
  getDistrictById,
} from '../../data/tamilNaduHierarchy';
import { SEVERITY_LEVELS } from '../../data/demoDataset';
import { usePublicData } from '../../context/PublicDataContext';
import { useLanguage } from '../../context/LanguageContext';
import DistrictLeafletMap from '../../components/maps/DistrictLeafletMap';
import { exportRecordsToPDF } from '../../utils/exportUtils';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function DistrictDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { records, favDistricts, toggleFavouriteDistrict, recordDistrictVisit } = usePublicData();
  const { getLocalizedDistrictName } = useLanguage();

  const chennaiDistrict = getDistrictById('dist-chennai');
  const activeArea = slug && slug !== 'chennai' ? getChennaiAreaBySlug(slug) : null;
  const isValid = slug === 'chennai' || Boolean(activeArea);

  const [year, setYear] = useState('ALL');
  const [month, setMonth] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [severity, setSeverity] = useState('ALL');
  const [copied, setCopied] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (activeArea) {
      recordDistrictVisit(activeArea.id);
    }
    setPage(1);
  }, [activeArea, recordDistrictVisit]);

  const scopedRecords = useMemo(() => {
    if (!isValid) return [];
    return records.filter((r) => {
      if (activeArea && r.generalLocation !== activeArea.name) return false;
      if (year !== 'ALL' && !r.accidentDate.startsWith(year)) return false;
      if (month !== 'ALL' && r.accidentDate.slice(5, 7) !== month) return false;
      if (dateFrom && r.accidentDate < dateFrom) return false;
      if (dateTo && r.accidentDate > dateTo) return false;
      if (severity !== 'ALL' && r.severity !== severity) return false;
      return true;
    });
  }, [records, isValid, activeArea, year, month, dateFrom, dateTo, severity]);

  if (!isValid) {
    return (
      <div className="w-full flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-2xl font-display font-bold text-[#F5F7F6]">Chennai Area Not Found</h1>
        <p className="text-sm text-[#A5B5AE]">Only Chennai District and its 10 traffic areas are active in this portal.</p>
        <Link to="/police/areas" className="inline-block px-4 py-2 rounded-lg bg-[#00C99A] text-[#050B09] text-sm font-bold">
          Browse Chennai Areas
        </Link>
      </div>
    );
  }

  const totalAcc = scopedRecords.length;
  const totalFat = scopedRecords.reduce((s, r) => s + (r.fatalityCount || 0), 0);
  const totalInj = scopedRecords.reduce((s, r) => s + (r.injuredCount || 0), 0);
  const fatalAccCount = scopedRecords.filter((r) => (r.fatalityCount || 0) > 0).length;
  const nonFatalCount = totalAcc - fatalAccCount;
  const stationCount = activeArea
    ? 1
    : POLICE_STATIONS.filter((s) => s.adminDistrictId === 'dist-chennai').length;

  const mapCenterTarget = activeArea
    ? { ...chennaiDistrict, name: `${activeArea.name}, Chennai`, lat: activeArea.lat, lng: activeArea.lng }
    : chennaiDistrict;

  const targetId = activeArea ? activeArea.id : 'dist-chennai';
  const isFav = favDistricts.includes(targetId);
  const displayTitle = activeArea
    ? `${getLocalizedDistrictName(activeArea.id, activeArea.name)} — Chennai`
    : 'Chennai District (All 10 Areas)';

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(scopedRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = scopedRecords.slice((safePage - 1) * pageSize, safePage * pageSize);

  function handleCopyLink() {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="w-full flex-1 flex flex-col space-y-5">
      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-4 sm:p-5 shadow-lg space-y-5">
        <nav className="text-xs text-[#A5B5AE] flex flex-wrap items-center gap-1.5" aria-label="Breadcrumb">
          <Link to="/police/approvals" className="hover:text-[#A6FFE0] font-medium">Police Portal</Link>
          <span>&gt;</span>
          <Link to="/police/areas" className="hover:text-[#A6FFE0] font-medium">Chennai Areas</Link>
          <span>&gt;</span>
          <span className="font-semibold text-[#F5F7F6]">{displayTitle}</span>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30 text-[11px] font-bold">
                Academic Demonstration Project — Fictional Data
              </span>
              <span className="px-2.5 py-0.5 rounded bg-[#0B1713] border border-[#263D34] text-[#A6FFE0] text-[11px] font-semibold">
                {activeArea ? `${activeArea.zone} • ${activeArea.road}` : 'Chennai Metropolitan Area'}
              </span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-[#F5F7F6]">
              {displayTitle}
            </h1>
            <p className="text-sm text-[#A5B5AE] mt-0.5">
              Road Accident Statistics &amp; Safety Overview
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleFavouriteDistrict(targetId)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition ${
                isFav ? 'bg-amber-500/15 border-amber-400/40 text-amber-300' : 'bg-[#0B1713] border-[#263D34] text-[#F5F7F6] hover:border-[#00C99A]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
              {isFav ? 'Saved' : 'Save Area'}
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#263D34] bg-[#0B1713] hover:border-[#00C99A] text-xs font-semibold text-[#F5F7F6]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#00C99A]" /> : <Share2 className="w-3.5 h-3.5 text-[#A6FFE0]" />}
              {copied ? 'Link Copied' : 'Share'}
            </button>

            <button
              type="button"
              onClick={() =>
                exportRecordsToPDF(scopedRecords, {
                  title: `${displayTitle} Road Accident Public Report`,
                  selectedDistrict: displayTitle,
                  dateRange: year === 'ALL' ? '2023–2026' : year,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs font-bold transition"
            >
              <Download className="w-3.5 h-3.5" />
              Download Public Report
            </button>

            <Link
              to="/police/areas"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#263D34] bg-[#0B1713] text-xs font-semibold text-[#F5F7F6] hover:border-[#00C99A]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Chennai Areas
            </Link>
          </div>
        </div>

        <div className="pt-4 border-t border-[#263D34] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#A5B5AE] uppercase mb-1">
              Switch Chennai Area
            </label>
            <select
              value={activeArea ? activeArea.slug : 'chennai'}
              onChange={(e) => {
                const v = e.target.value;
                navigate(v === 'chennai' ? '/police/areas/chennai' : `/police/areas/${v}`);
              }}
              className="w-full rounded-lg border border-[#263D34] px-2.5 py-2 text-xs bg-[#0B1713] font-semibold text-[#F5F7F6] focus:border-[#00C99A] outline-none"
            >
              <option value="chennai">All Chennai Areas (Full City)</option>
              {CHENNAI_GENERAL_AREAS.map((a) => (
                <option key={a.id} value={a.slug}>
                  {a.number}. {getLocalizedDistrictName(a.id, a.name)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#A5B5AE] uppercase mb-1">Year</label>
            <select value={year} onChange={(e) => setYear(e.target.value)} className="w-full rounded-lg border border-[#263D34] px-2.5 py-2 text-xs bg-[#0B1713] text-[#F5F7F6] focus:border-[#00C99A] outline-none">
              <option value="ALL">All Years</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#A5B5AE] uppercase mb-1">Month</label>
            <select value={month} onChange={(e) => setMonth(e.target.value)} className="w-full rounded-lg border border-[#263D34] px-2.5 py-2 text-xs bg-[#0B1713] text-[#F5F7F6] focus:border-[#00C99A] outline-none">
              <option value="ALL">All Months</option>
              {MONTHS.map((m, idx) => (
                <option key={m} value={String(idx + 1).padStart(2, '0')}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#A5B5AE] uppercase mb-1">From Date</label>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full rounded-lg border border-[#263D34] px-2.5 py-2 text-xs bg-[#0B1713] text-[#F5F7F6] focus:border-[#00C99A] outline-none" />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#A5B5AE] uppercase mb-1">To Date</label>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full rounded-lg border border-[#263D34] px-2.5 py-2 text-xs bg-[#0B1713] text-[#F5F7F6] focus:border-[#00C99A] outline-none" />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#A5B5AE] uppercase mb-1">Severity</label>
            <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="w-full rounded-lg border border-[#263D34] px-2.5 py-2 text-xs bg-[#0B1713] text-[#F5F7F6] focus:border-[#00C99A] outline-none">
              <option value="ALL">All Severities</option>
              {SEVERITY_LEVELS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* 6 KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Accidents', val: totalAcc, icon: Activity, color: 'text-[#00C99A] bg-[#0B1713] border border-[#263D34]' },
          { label: 'Total Fatalities', val: totalFat, icon: Skull, color: 'text-[#F87171] bg-red-500/15 border border-red-500/30' },
          { label: 'Total Injured', val: totalInj, icon: HeartPulse, color: 'text-[#FBBF24] bg-amber-500/15 border border-amber-500/30' },
          { label: 'Fatal Accidents', val: fatalAccCount, icon: ShieldAlert, color: 'text-[#F87171] bg-red-500/15 border border-red-500/30' },
          { label: 'Non-Fatal Accidents', val: nonFatalCount, icon: ShieldCheck, color: 'text-[#00C99A] bg-[#00C99A]/15 border border-[#00C99A]/30' },
          { label: 'Traffic Stations', val: stationCount, icon: Building2, color: 'text-[#A6FFE0] bg-[#0B1713] border border-[#263D34]' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-[#101C18] rounded-2xl border border-[#263D34] p-4 shadow-md">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="mt-2.5 text-2xl font-display font-extrabold text-[#F5F7F6]">
                {card.val.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] font-semibold text-[#A5B5AE] mt-0.5">{card.label}</p>
            </div>
          );
        })}
      </div>

      {/* INTERACTIVE LEAFLET MAP */}
      <DistrictLeafletMap district={mapCenterTarget} records={scopedRecords} />

      {/* PUBLISHED RECORDS */}
      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg text-[#F5F7F6]">
              Published Accident Records — {displayTitle} ({scopedRecords.length})
            </h2>
            <p className="text-xs text-[#A5B5AE]">Click any incident to open its sanitized read-only public summary.</p>
          </div>
          <span className="px-2.5 py-1 rounded bg-[#00C99A]/15 text-[#A6FFE0] border border-[#00C99A]/30 text-xs font-semibold">
            Published Accident Information
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B1713] border-b border-[#263D34] text-[#A5B5AE] uppercase">
              <tr>
                <th className="py-3 px-4">Public ID</th>
                <th className="py-3 px-4">Date &amp; Period</th>
                <th className="py-3 px-4">Chennai Area</th>
                <th className="py-3 px-4">Vehicle Category</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Casualties</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263D34] text-[#F5F7F6]">
              {visibleRows.map((r) => (
                <tr key={r.publicId} className="hover:bg-[#0B1713]">
                  <td className="py-3 px-4 font-mono font-bold text-[#A6FFE0] whitespace-nowrap">{r.publicId}</td>
                  <td className="py-3 px-4 whitespace-nowrap text-[#A5B5AE]">{r.accidentDate} ({r.timePeriod})</td>
                  <td className="py-3 px-4 font-semibold">{r.generalLocation}</td>
                  <td className="py-3 px-4 text-[#A5B5AE]">{r.vehicleCategory}</td>
                  <td className="py-3 px-4 text-[#A5B5AE]">{r.accidentType}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="text-[#F87171] font-semibold">{r.fatalityCount} Fatal</span> /{' '}
                    <span className="text-[#FBBF24] font-semibold">{r.injuredCount} Inj</span>
                  </td>
                  <td className="py-3 px-4">{r.severity}</td>
                  <td className="py-3 px-4 text-right">
                    <Link to={`/police/accidents/${r.id}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B1713] border border-[#263D34] text-[#A6FFE0] font-semibold hover:bg-[#00C99A] hover:text-[#050B09] transition">
                      <Eye className="w-3.5 h-3.5" /> View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-xs text-[#A5B5AE] pt-2">
            <span>Page {safePage} of {totalPages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 rounded border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] disabled:opacity-40">Previous</button>
              <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-3 py-1 rounded border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
