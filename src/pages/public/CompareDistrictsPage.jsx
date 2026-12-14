import React, { useMemo, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { Info, Scale } from 'lucide-react';
import { ADMIN_DISTRICTS, getDistrictById } from '../../data/tamilNaduHierarchy';
import { usePublicData } from '../../context/PublicDataContext';
import { useLanguage } from '../../context/LanguageContext';
import { ChartPanelCard } from '../../components/public/PublicCharts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COLORS = ['#071B36', '#2563EB', '#0D9488'];

export default function CompareDistrictsPage() {
  const { records } = usePublicData();
  const { getLocalizedDistrictName } = useLanguage();
  const [selectedIds, setSelectedIds] = useState(['dist-chennai', 'dist-coimbatore', 'dist-madurai']);

  function updateSlot(slotIdx, districtId) {
    setSelectedIds((prev) => {
      const next = [...prev];
      next[slotIdx] = districtId;
      return next;
    });
  }

  const summaries = useMemo(() => {
    return selectedIds
      .filter(Boolean)
      .map((id, idx) => {
        const d = getDistrictById(id);
        const list = records.filter((r) => r.adminDistrictId === id);
        const total = list.length;
        const fatalities = list.reduce((s, r) => s + (r.fatalityCount || 0), 0);
        const injured = list.reduce((s, r) => s + (r.injuredCount || 0), 0);
        const fatalAcc = list.filter((r) => (r.fatalityCount || 0) > 0).length;
        const fatalPct = total > 0 ? Number(((fatalAcc / total) * 100).toFixed(1)) : 0;

        const monthly = Array(12).fill(0);
        list.forEach((r) => {
          const m = Math.max(0, Math.min(11, Number((r.accidentDate || '2026-01-01').slice(5, 7)) - 1));
          monthly[m] += 1;
        });

        const acc2026 = list.filter((r) => r.accidentDate.startsWith('2026')).length;
        const acc2025 = list.filter((r) => r.accidentDate.startsWith('2025')).length;
        const yoy = acc2025 > 0 ? Number((((acc2026 - acc2025) / acc2025) * 100).toFixed(1)) : 0;

        const twoWheelerPct =
          total > 0
            ? Number(((list.filter((r) => (r.vehicleCategories || []).includes('Two-Wheeler')).length / total) * 100).toFixed(1))
            : 0;

        return {
          id,
          name: d ? getLocalizedDistrictName(d.id, d.name) : id,
          color: COLORS[idx % COLORS.length],
          total,
          fatalities,
          injured,
          fatalAcc,
          fatalPct,
          monthly,
          yoy,
          twoWheelerPct,
        };
      });
  }, [selectedIds, records, getLocalizedDistrictName]);

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36] flex items-center gap-2">
          <Scale className="w-6 h-6 text-[#2563EB]" />
          Compare Tamil Nadu Districts
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Select two or three districts to compare published accident counts, fatalities, injuries, and monthly trends.
        </p>
      </div>

      {/* Methodological Fairness Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-xs sm:text-sm text-[#14213D] flex items-start gap-3">
        <Info className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
        <p>
          <strong>Important Analytical Context:</strong> A district with fewer raw accident reports is <strong>not automatically safer</strong>.
          District totals depend heavily on population density, registered vehicle volume, road network length, and highway transit exposure.
        </p>
      </div>

      {/* District Selectors */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((slot) => (
          <div key={slot}>
            <label className="block text-xs font-bold uppercase text-[#64748B] mb-1.5">
              District {slot + 1} {slot === 2 ? '(Optional)' : ''}
            </label>
            <select
              value={selectedIds[slot] || ''}
              onChange={(e) => updateSlot(slot, e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-semibold text-[#071B36]"
            >
              {slot === 2 && <option value="">None (Compare 2 Districts)</option>}
              {ADMIN_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.number}. {getLocalizedDistrictName(d.id, d.name)}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {/* Side-by-Side KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {summaries.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl border-t-4 border border-slate-200 p-5 shadow-xs space-y-3" style={{ borderTopColor: s.color }}>
            <h2 className="font-display font-bold text-xl text-[#071B36]">{s.name}</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#F4F7FB] rounded-xl p-3">
                <span className="text-[#64748B] block">Total Accidents</span>
                <span className="text-xl font-extrabold text-[#071B36]">{s.total.toLocaleString('en-IN')}</span>
              </div>
              <div className="bg-red-50 rounded-xl p-3">
                <span className="text-[#64748B] block">Total Fatalities</span>
                <span className="text-xl font-extrabold text-[#DC2626]">{s.fatalities.toLocaleString('en-IN')}</span>
              </div>
              <div className="bg-amber-50 rounded-xl p-3">
                <span className="text-[#64748B] block">Total Injuries</span>
                <span className="text-xl font-extrabold text-[#EA8A15]">{s.injured.toLocaleString('en-IN')}</span>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <span className="text-[#64748B] block">Fatal Accident %</span>
                <span className="text-xl font-extrabold text-[#14213D]">{s.fatalPct}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartPanelCard title="Grouped Metric Comparison" subtitle="Total accidents, fatalities & injuries side-by-side">
          <Bar
            options={chartOpts}
            data={{
              labels: summaries.map((s) => s.name),
              datasets: [
                { label: 'Accidents', data: summaries.map((s) => s.total), backgroundColor: '#123B70', borderRadius: 4 },
                { label: 'Injuries', data: summaries.map((s) => s.injured), backgroundColor: '#EA8A15', borderRadius: 4 },
                { label: 'Fatalities', data: summaries.map((s) => s.fatalities), backgroundColor: '#DC2626', borderRadius: 4 },
              ],
            }}
          />
        </ChartPanelCard>

        <ChartPanelCard title="Monthly Trend Comparison" subtitle="Month-by-month incident volume across selected districts">
          <Line
            options={chartOpts}
            data={{
              labels: MONTHS,
              datasets: summaries.map((s) => ({
                label: s.name,
                data: s.monthly,
                borderColor: s.color,
                backgroundColor: s.color,
                tension: 0.35,
              })),
            }}
          />
        </ChartPanelCard>
      </div>

      {/* Detailed Comparison Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase text-xs">
            <tr>
              <th className="py-3 px-4">Metric</th>
              {summaries.map((s) => (
                <th key={s.id} className="py-3 px-4 font-bold text-[#071B36]">{s.name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="py-3 px-4 font-semibold">Published Accidents</td>
              {summaries.map((s) => <td key={s.id} className="py-3 px-4 font-bold">{s.total}</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Total Fatalities</td>
              {summaries.map((s) => <td key={s.id} className="py-3 px-4 text-[#DC2626] font-semibold">{s.fatalities}</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Total Injured Persons</td>
              {summaries.map((s) => <td key={s.id} className="py-3 px-4 text-[#EA8A15] font-semibold">{s.injured}</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Fatal Accident Share (%)</td>
              {summaries.map((s) => <td key={s.id} className="py-3 px-4">{s.fatalPct}%</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Two-Wheeler Involvement (%)</td>
              {summaries.map((s) => <td key={s.id} className="py-3 px-4">{s.twoWheelerPct}%</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Year-on-Year Change (2026 vs 2025)</td>
              {summaries.map((s) => (
                <td key={s.id} className={`py-3 px-4 font-semibold ${s.yoy > 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>
                  {s.yoy > 0 ? `+${s.yoy}%` : `${s.yoy}%`}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
