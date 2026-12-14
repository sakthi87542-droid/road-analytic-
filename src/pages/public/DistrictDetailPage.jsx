import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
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
  ADMIN_DISTRICTS,
  POLICE_STATIONS,
  getDistrictBySlug,
} from '../../data/tamilNaduHierarchy';
import { SEVERITY_LEVELS } from '../../data/demoDataset';
import { usePublicData } from '../../context/PublicDataContext';
import { useLanguage } from '../../context/LanguageContext';
import DistrictLeafletMap from '../../components/maps/DistrictLeafletMap';
import { ChartPanelCard, useAccidentAnalytics } from '../../components/public/PublicCharts';
import { exportRecordsToPDF } from '../../utils/exportUtils';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const chartOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom', labels: { boxWidth: 11, font: { size: 11 } } } },
};

export default function DistrictDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { records, favDistricts, toggleFavouriteDistrict, recordDistrictVisit } = usePublicData();
  const { getLocalizedDistrictName } = useLanguage();

  const district = getDistrictBySlug(slug);

  const [year, setYear] = useState('ALL');
  const [month, setMonth] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [severity, setSeverity] = useState('ALL');
  const [copied, setCopied] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (district) {
      recordDistrictVisit(district.id);
      setPage(1);
    }
  }, [district, recordDistrictVisit]);

  const districtRecords = useMemo(() => {
    if (!district) return [];
    return records.filter((r) => {
      if (r.adminDistrictId !== district.id) return false;
      if (year !== 'ALL' && !r.accidentDate.startsWith(year)) return false;
      if (month !== 'ALL' && r.accidentDate.slice(5, 7) !== month) return false;
      if (dateFrom && r.accidentDate < dateFrom) return false;
      if (dateTo && r.accidentDate > dateTo) return false;
      if (severity !== 'ALL' && r.severity !== severity) return false;
      return true;
    });
  }, [records, district, year, month, dateFrom, dateTo, severity]);

  const analytics = useAccidentAnalytics(districtRecords);

  if (!district) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-display font-bold text-[#071B36]">District Not Found</h1>
        <p className="text-sm text-[#64748B]">The requested Tamil Nadu district could not be found.</p>
        <Link to="/districts" className="inline-block px-4 py-2 rounded-lg bg-[#071B36] text-white text-sm font-semibold">
          Browse All 38 Districts
        </Link>
      </div>
    );
  }

  const totalAcc = districtRecords.length;
  const totalFat = districtRecords.reduce((s, r) => s + (r.fatalityCount || 0), 0);
  const totalInj = districtRecords.reduce((s, r) => s + (r.injuredCount || 0), 0);
  const fatalAccCount = districtRecords.filter((r) => (r.fatalityCount || 0) > 0).length;
  const nonFatalCount = totalAcc - fatalAccCount;
  const stationCount = POLICE_STATIONS.filter((s) => s.adminDistrictId === district.id).length;

  const isFav = favDistricts.includes(district.id);
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(districtRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = districtRecords.slice((safePage - 1) * pageSize, safePage * pageSize);

  function handleCopyLink() {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* A. DISTRICT HEADER & BREADCRUMB */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <nav className="text-xs text-[#64748B] flex flex-wrap items-center gap-1.5" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-[#2563EB] font-medium">Home</Link>
          <span>&gt;</span>
          <Link to="/districts" className="hover:text-[#2563EB] font-medium">Districts</Link>
          <span>&gt;</span>
          <span className="font-semibold text-[#071B36]">{getLocalizedDistrictName(district.id, district.name)}</span>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                Academic Demonstration Project — Fictional Data
              </span>
              <span className="px-2.5 py-0.5 rounded bg-[#eef3fa] text-[#123B70] text-[11px] font-semibold">
                {district.region} Region &bull; HQ: {district.headquarters}
              </span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-[#071B36]">
              {getLocalizedDistrictName(district.id, district.name)} District
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Road Accident Statistics &amp; Safety Overview
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleFavouriteDistrict(district.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition ${
                isFav
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-300 text-[#14213D] hover:bg-slate-50'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
              {isFav ? 'Saved' : 'Save District'}
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#14213D]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Share2 className="w-3.5 h-3.5" />}
              {copied ? 'Link Copied' : 'Share'}
            </button>

            <button
              type="button"
              onClick={() =>
                exportRecordsToPDF(districtRecords, {
                  title: `${district.name} District Road Accident Public Report`,
                  selectedDistrict: district.name,
                  dateRange: year === 'ALL' ? '2023–2026' : year,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#071B36] hover:bg-[#123B70] text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Download Public Report
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Tamil Nadu Overview
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] uppercase mb-1">
              Change District
            </label>
            <select
              value={district.slug}
              onChange={(e) => navigate(`/district/${e.target.value}`)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white font-semibold text-[#071B36]"
            >
              {ADMIN_DISTRICTS.map((d) => (
                <option key={d.id} value={d.slug}>
                  {d.number}. {getLocalizedDistrictName(d.id, d.name)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] uppercase mb-1">Year</label>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
            >
              <option value="ALL">All Years</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] uppercase mb-1">Month</label>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
            >
              <option value="ALL">All Months</option>
              {MONTHS.map((m, idx) => (
                <option key={m} value={String(idx + 1).padStart(2, '0')}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] uppercase mb-1">From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] uppercase mb-1">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] uppercase mb-1">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
            >
              <option value="ALL">All Severities</option>
              {SEVERITY_LEVELS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* B. DISTRICT STATISTICS (6 Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Accidents', val: totalAcc, icon: Activity, color: 'text-[#2563EB] bg-blue-50' },
          { label: 'Total Fatalities', val: totalFat, icon: Skull, color: 'text-[#DC2626] bg-red-50' },
          { label: 'Total Injured', val: totalInj, icon: HeartPulse, color: 'text-[#EA8A15] bg-amber-50' },
          { label: 'Fatal Accidents', val: fatalAccCount, icon: ShieldAlert, color: 'text-[#DC2626] bg-red-50' },
          { label: 'Non-Fatal Accidents', val: nonFatalCount, icon: ShieldCheck, color: 'text-[#16A34A] bg-emerald-50' },
          { label: 'Police Stations', val: stationCount, icon: Building2, color: 'text-[#0D9488] bg-teal-50' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="mt-2.5 text-2xl font-display font-extrabold text-[#071B36]">
                {card.val.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] font-semibold text-[#64748B] mt-0.5">{card.label}</p>
            </div>
          );
        })}
      </div>

      {/* C. INTERACTIVE DISTRICT LEAFLET MAP */}
      <DistrictLeafletMap district={district} records={districtRecords} />

      {/* D. DISTRICT ANALYTICS (All 10 Charts) */}
      <div className="space-y-4">
        <h2 className="text-xl font-display font-bold text-[#071B36]">
          {district.name} District Analytics (10 Interactive Charts)
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Monthly accident trends */}
          <ChartPanelCard title="1. Monthly Accident Trends">
            <Line
              options={chartOpts}
              data={{
                labels: MONTHS,
                datasets: [
                  { label: 'Accidents', data: analytics.monthlyAcc, borderColor: '#071B36', backgroundColor: 'rgba(37,99,235,0.12)', fill: true, tension: 0.35 },
                ],
              }}
            />
          </ChartPanelCard>

          {/* 2. Accident type distribution */}
          <ChartPanelCard title="2. Accident Type Distribution">
            <Bar
              options={{ ...chartOpts, indexAxis: 'y' }}
              data={{
                labels: analytics.typeEntries.map(([k]) => k),
                datasets: [{ label: 'Cases', data: analytics.typeEntries.map(([, v]) => v), backgroundColor: '#123B70', borderRadius: 4 }],
              }}
            />
          </ChartPanelCard>

          {/* 3. Vehicle category distribution */}
          <ChartPanelCard title="3. Vehicle Category Distribution">
            <Doughnut
              options={chartOpts}
              data={{
                labels: analytics.vehicleEntries.map(([k]) => k),
                datasets: [{ data: analytics.vehicleEntries.map(([, v]) => v), backgroundColor: ['#071B36', '#2563EB', '#0D9488', '#EA8A15', '#DC2626', '#6366F1', '#16A34A', '#64748B'] }],
              }}
            />
          </ChartPanelCard>

          {/* 4. Fatalities vs injuries */}
          <ChartPanelCard title="4. Fatalities vs Injuries Comparison">
            <Bar
              options={chartOpts}
              data={{
                labels: MONTHS,
                datasets: [
                  { label: 'Injured', data: analytics.monthlyInj, backgroundColor: '#EA8A15', borderRadius: 4 },
                  { label: 'Fatalities', data: analytics.monthlyFat, backgroundColor: '#DC2626', borderRadius: 4 },
                ],
              }}
            />
          </ChartPanelCard>

          {/* 5. Day-wise accident distribution */}
          <ChartPanelCard title="5. Day-Wise Accident Distribution">
            <Bar
              options={chartOpts}
              data={{
                labels: Array.from(analytics.dayMap.keys()),
                datasets: [{ label: 'Accidents', data: Array.from(analytics.dayMap.values()), backgroundColor: '#2563EB', borderRadius: 4 }],
              }}
            />
          </ChartPanelCard>

          {/* 6. Time-of-day analysis */}
          <ChartPanelCard title="6. Time-of-Day Analysis">
            <Bar
              options={chartOpts}
              data={{
                labels: Array.from(analytics.periodMap.keys()),
                datasets: [{ label: 'Accidents', data: Array.from(analytics.periodMap.values()), backgroundColor: ['#2563EB', '#0D9488', '#EA8A15', '#071B36'], borderRadius: 6 }],
              }}
            />
          </ChartPanelCard>

          {/* 7. Road condition analysis */}
          <ChartPanelCard title="7. Road Condition Analysis">
            <Bar
              options={chartOpts}
              data={{
                labels: Array.from(analytics.roadMap.keys()),
                datasets: [{ label: 'Accidents', data: Array.from(analytics.roadMap.values()), backgroundColor: '#0D9488', borderRadius: 4 }],
              }}
            />
          </ChartPanelCard>

          {/* 8. Weather condition analysis */}
          <ChartPanelCard title="8. Weather Condition Analysis">
            <Doughnut
              options={chartOpts}
              data={{
                labels: Array.from(analytics.weatherMap.keys()),
                datasets: [{ data: Array.from(analytics.weatherMap.values()), backgroundColor: ['#2563EB', '#0D9488', '#64748B', '#EA8A15', '#071B36'] }],
              }}
            />
          </ChartPanelCard>

          {/* 9. General location accident counts */}
          <ChartPanelCard title="9. General Location Accident Counts">
            <Bar
              options={{ ...chartOpts, indexAxis: 'y' }}
              data={{
                labels: analytics.locEntries.map(([k]) => k),
                datasets: [{ label: 'Accidents', data: analytics.locEntries.map(([, v]) => v), backgroundColor: '#071B36', borderRadius: 4 }],
              }}
            />
          </ChartPanelCard>

          {/* 10. Year-wise comparison */}
          <ChartPanelCard title="10. Year-Wise Comparison">
            <Bar
              options={chartOpts}
              data={{
                labels: analytics.sortedYears,
                datasets: [
                  { label: 'Accidents', data: analytics.sortedYears.map((y) => analytics.yearMap.get(y)?.accidents || 0), backgroundColor: '#123B70', borderRadius: 4 },
                  { label: 'Injured', data: analytics.sortedYears.map((y) => analytics.yearMap.get(y)?.injured || 0), backgroundColor: '#EA8A15', borderRadius: 4 },
                  { label: 'Fatalities', data: analytics.sortedYears.map((y) => analytics.yearMap.get(y)?.fatalities || 0), backgroundColor: '#DC2626', borderRadius: 4 },
                ],
              }}
            />
          </ChartPanelCard>
        </div>
      </div>

      {/* E. DISTRICT PUBLISHED ACCIDENT RECORDS (Read-only) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg text-[#071B36]">
              Published Accident Records — {district.name} ({districtRecords.length})
            </h2>
            <p className="text-xs text-[#64748B]">
              Click any incident to open its sanitized read-only public summary.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
            Published Accident Information
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase">
              <tr>
                <th className="py-3 px-4">Public ID</th>
                <th className="py-3 px-4">Date &amp; Period</th>
                <th className="py-3 px-4">General Area</th>
                <th className="py-3 px-4">Vehicle Category</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Casualties</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRows.map((r) => (
                <tr key={r.publicId} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-[#071B36] whitespace-nowrap">{r.publicId}</td>
                  <td className="py-3 px-4 whitespace-nowrap">{r.accidentDate} ({r.timePeriod})</td>
                  <td className="py-3 px-4 font-semibold">{r.generalLocation}</td>
                  <td className="py-3 px-4">{r.vehicleCategory}</td>
                  <td className="py-3 px-4">{r.accidentType}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="text-[#DC2626] font-semibold">{r.fatalityCount} Fatal</span> /{' '}
                    <span className="text-[#EA8A15] font-semibold">{r.injuredCount} Inj</span>
                  </td>
                  <td className="py-3 px-4">{r.severity}</td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      to={`/accidents/${r.publicId}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#eef3fa] text-[#2563EB] font-semibold hover:bg-[#2563EB] hover:text-white transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-xs text-[#64748B] pt-2">
            <span>Page {safePage} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
