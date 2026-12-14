import React, { useMemo, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { BarChart3, Lightbulb, RotateCcw } from 'lucide-react';
import { ADMIN_DISTRICTS } from '../../data/tamilNaduHierarchy';
import {
  ACCIDENT_TYPES,
  ROAD_CONDITIONS,
  SEVERITY_LEVELS,
  VEHICLE_CATEGORIES,
  WEATHER_CONDITIONS,
} from '../../data/demoDataset';
import { usePublicData } from '../../context/PublicDataContext';
import { useLanguage } from '../../context/LanguageContext';
import { ChartPanelCard, useAccidentAnalytics } from '../../components/public/PublicCharts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const opts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom', labels: { boxWidth: 11, font: { size: 11 } } } },
};

const INIT = {
  districtId: 'ALL',
  year: 'ALL',
  month: 'ALL',
  dateFrom: '',
  dateTo: '',
  vehicle: 'ALL',
  accidentType: 'ALL',
  severity: 'ALL',
  roadCondition: 'ALL',
  weather: 'ALL',
};

export default function PublicAnalyticsPage() {
  const { records } = usePublicData();
  const { t, getLocalizedDistrictName } = useLanguage();
  const [f, setF] = useState(INIT);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (f.districtId !== 'ALL' && r.adminDistrictId !== f.districtId) return false;
      if (f.year !== 'ALL' && !r.accidentDate.startsWith(f.year)) return false;
      if (f.month !== 'ALL' && r.accidentDate.slice(5, 7) !== f.month) return false;
      if (f.dateFrom && r.accidentDate < f.dateFrom) return false;
      if (f.dateTo && r.accidentDate > f.dateTo) return false;
      if (f.vehicle !== 'ALL' && !(r.vehicleCategories || []).includes(f.vehicle)) return false;
      if (f.accidentType !== 'ALL' && r.accidentType !== f.accidentType) return false;
      if (f.severity !== 'ALL' && r.severity !== f.severity) return false;
      if (f.roadCondition !== 'ALL' && r.roadConditions !== f.roadCondition) return false;
      if (f.weather !== 'ALL' && r.weatherConditions !== f.weather) return false;
      return true;
    });
  }, [records, f]);

  const a = useAccidentAnalytics(filtered);

  // Automatic Statistical Insights (strictly derived from filtered records, zero-denominator safe)
  const insights = useMemo(() => {
    const total = filtered.length;
    if (total === 0) {
      return ['No published accident records match the selected filter combination.'];
    }
    const list = [];

    // 1. Top Vehicle share
    const topVeh = a.vehicleEntries[0];
    if (topVeh) {
      const pct = ((topVeh[1] / total) * 100).toFixed(1);
      list.push(`${topVeh[0]} vehicles were involved in ${pct}% of filtered published accident records (${topVeh[1].toLocaleString('en-IN')} occurrences).`);
    }

    // 2. Peak time period
    const topPeriod = Array.from(a.periodMap.entries()).sort((x, y) => y[1] - x[1])[0];
    if (topPeriod && topPeriod[1] > 0) {
      const pct = ((topPeriod[1] / total) * 100).toFixed(1);
      list.push(`Peak incident window: ${topPeriod[0]} hours accounted for ${pct}% of filtered reports.`);
    }

    // 3. Fatal share
    const fatalCount = a.sevMap.get('Fatal') || 0;
    const fatalPct = ((fatalCount / total) * 100).toFixed(1);
    list.push(`${fatalCount.toLocaleString('en-IN')} fatal incidents (${fatalPct}%) and ${(total - fatalCount).toLocaleString('en-IN')} non-fatal incidents appear in the current view.`);

    // 4. Month-over-month comparison within latest year in filtered set
    const latestYear = a.sortedYears[a.sortedYears.length - 1];
    if (latestYear) {
      const monthCounts = Array(12).fill(0);
      filtered.filter((r) => r.accidentDate.startsWith(latestYear)).forEach((r) => {
        const mIdx = Number(r.accidentDate.slice(5, 7)) - 1;
        if (mIdx >= 0 && mIdx < 12) monthCounts[mIdx] += 1;
      });
      // Find last two non-zero months
      let curIdx = -1;
      for (let i = 11; i >= 0; i--) {
        if (monthCounts[i] > 0) {
          curIdx = i;
          break;
        }
      }
      if (curIdx > 0 && monthCounts[curIdx - 1] > 0) {
        const diffPct = (((monthCounts[curIdx] - monthCounts[curIdx - 1]) / monthCounts[curIdx - 1]) * 100).toFixed(1);
        const dir = Number(diffPct) >= 0 ? 'increased' : 'decreased';
        list.push(`In ${latestYear}, accident reports ${dir} by ${Math.abs(Number(diffPct))}% in ${MONTHS[curIdx]} compared with ${MONTHS[curIdx - 1]}.`);
      }
    }

    return list;
  }, [filtered, a]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36] flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#2563EB]" />
            Tamil Nadu Public Accident Analytics
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Interactive multi-dimensional analysis across {filtered.length.toLocaleString('en-IN')} published demonstration records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setF(INIT)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t.filters.clearAll}
        </button>
      </div>

      {/* Global Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <select value={f.districtId} onChange={(e) => setF({ ...f, districtId: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">{t.filters.allDistricts}</option>
          {ADMIN_DISTRICTS.map((d) => <option key={d.id} value={d.id}>{getLocalizedDistrictName(d.id, d.name)}</option>)}
        </select>

        <select value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All Years (2023–2026)</option>
          {['2026', '2025', '2024', '2023'].map((y) => <option key={y} value={y}>{y}</option>)}
        </select>

        <select value={f.month} onChange={(e) => setF({ ...f, month: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All Months</option>
          {MONTHS.map((m, idx) => <option key={m} value={String(idx + 1).padStart(2, '0')}>{m}</option>)}
        </select>

        <input type="date" value={f.dateFrom} onChange={(e) => setF({ ...f, dateFrom: e.target.value })} aria-label="From Date" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
        <input type="date" value={f.dateTo} onChange={(e) => setF({ ...f, dateTo: e.target.value })} aria-label="To Date" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />

        <select value={f.vehicle} onChange={(e) => setF({ ...f, vehicle: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All Vehicles</option>
          {VEHICLE_CATEGORIES.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>

        <select value={f.accidentType} onChange={(e) => setF({ ...f, accidentType: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All Accident Types</option>
          {ACCIDENT_TYPES.map((at) => <option key={at} value={at}>{at}</option>)}
        </select>

        <select value={f.severity} onChange={(e) => setF({ ...f, severity: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All Severities</option>
          {SEVERITY_LEVELS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <select value={f.roadCondition} onChange={(e) => setF({ ...f, roadCondition: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All Road Conditions</option>
          {ROAD_CONDITIONS.map((rc) => <option key={rc} value={rc}>{rc}</option>)}
        </select>

        <select value={f.weather} onChange={(e) => setF({ ...f, weather: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
          <option value="ALL">All Weather Conditions</option>
          {WEATHER_CONDITIONS.map((w) => <option key={w} value={w}>{w}</option>)}
        </select>
      </div>

      {/* Automatic Statistical Insights */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h2 className="font-display font-bold text-base text-[#071B36] flex items-center gap-2 mb-3">
          <Lightbulb className="w-5 h-5 text-[#EA8A15]" />
          Calculated Statistical Insights (From Filtered Records)
        </h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs sm:text-sm text-[#14213D]">
          {insights.map((line, i) => (
            <li key={i} className="bg-[#F4F7FB] rounded-xl px-4 py-2.5 border border-slate-200">
              {line}
            </li>
          ))}
        </ul>
      </div>

      {/* 11 Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartPanelCard title="1. Monthly Accident Trend">
          <Line options={opts} data={{ labels: MONTHS, datasets: [{ label: 'Accidents', data: a.monthlyAcc, borderColor: '#071B36', backgroundColor: 'rgba(37,99,235,0.12)', fill: true, tension: 0.35 }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="2. Top Districts Bar Chart">
          <Bar options={{ ...opts, indexAxis: 'y' }} data={{ labels: a.topDistricts.map(([n]) => n), datasets: [{ label: 'Accidents', data: a.topDistricts.map(([, v]) => v.accidents), backgroundColor: '#123B70', borderRadius: 4 }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="3. Vehicle Category Doughnut">
          <Doughnut options={opts} data={{ labels: a.vehicleEntries.map(([k]) => k), datasets: [{ data: a.vehicleEntries.map(([, v]) => v), backgroundColor: ['#071B36', '#2563EB', '#0D9488', '#EA8A15', '#DC2626', '#6366F1', '#16A34A', '#64748B'] }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="4. Fatalities & Injuries Comparison">
          <Bar options={opts} data={{ labels: MONTHS, datasets: [{ label: 'Injured', data: a.monthlyInj, backgroundColor: '#EA8A15', borderRadius: 4 }, { label: 'Fatalities', data: a.monthlyFat, backgroundColor: '#DC2626', borderRadius: 4 }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="5. Accident Severity Distribution">
          <Doughnut options={opts} data={{ labels: Array.from(a.sevMap.keys()), datasets: [{ data: Array.from(a.sevMap.values()), backgroundColor: ['#DC2626', '#EA8A15', '#2563EB', '#16A34A'] }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="6. Day-of-Week Distribution">
          <Bar options={opts} data={{ labels: Array.from(a.dayMap.keys()), datasets: [{ label: 'Accidents', data: Array.from(a.dayMap.values()), backgroundColor: '#2563EB', borderRadius: 4 }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="7. Time-of-Day Distribution">
          <Bar options={opts} data={{ labels: Array.from(a.periodMap.keys()), datasets: [{ label: 'Accidents', data: Array.from(a.periodMap.values()), backgroundColor: ['#2563EB', '#0D9488', '#EA8A15', '#071B36'], borderRadius: 6 }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="8. Year-Wise Trend">
          <Bar options={opts} data={{ labels: a.sortedYears, datasets: [{ label: 'Accidents', data: a.sortedYears.map((y) => a.yearMap.get(y)?.accidents || 0), backgroundColor: '#071B36', borderRadius: 4 }, { label: 'Fatalities', data: a.sortedYears.map((y) => a.yearMap.get(y)?.fatalities || 0), backgroundColor: '#DC2626', borderRadius: 4 }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="9. Weather Condition Analysis">
          <Doughnut options={opts} data={{ labels: Array.from(a.weatherMap.keys()), datasets: [{ data: Array.from(a.weatherMap.values()), backgroundColor: ['#2563EB', '#0D9488', '#64748B', '#EA8A15', '#071B36'] }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="10. Road Condition Analysis">
          <Bar options={opts} data={{ labels: Array.from(a.roadMap.keys()), datasets: [{ label: 'Accidents', data: Array.from(a.roadMap.values()), backgroundColor: '#0D9488', borderRadius: 4 }] }} />
        </ChartPanelCard>

        <ChartPanelCard title="11. Top General Locations">
          <Bar options={{ ...opts, indexAxis: 'y' }} data={{ labels: a.locEntries.map(([k]) => k), datasets: [{ label: 'Accidents', data: a.locEntries.map(([, v]) => v), backgroundColor: '#123B70', borderRadius: 4 }] }} />
        </ChartPanelCard>
      </div>
    </div>
  );
}
