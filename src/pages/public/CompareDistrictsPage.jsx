import React, { useMemo, useState } from 'react';
import { Info, Scale } from 'lucide-react';
import { CHENNAI_GENERAL_AREAS } from '../../data/tamilNaduHierarchy';
import { usePublicData } from '../../context/PublicDataContext';
import { useLanguage } from '../../context/LanguageContext';

const COLORS = ['#00C99A', '#A6FFE0', '#2DD4BF'];

export default function CompareDistrictsPage() {
  const { records } = usePublicData();
  const { getLocalizedDistrictName } = useLanguage();
  const [selectedAreas, setSelectedAreas] = useState(['Anna Nagar', 'Guindy', 'T Nagar']);

  function updateSlot(slotIdx, areaName) {
    setSelectedAreas((prev) => {
      const next = [...prev];
      next[slotIdx] = areaName;
      return next;
    });
  }

  const summaries = useMemo(() => {
    return selectedAreas
      .filter(Boolean)
      .map((areaName, idx) => {
        const area = CHENNAI_GENERAL_AREAS.find((a) => a.name === areaName);
        const list = records.filter((r) => r.generalLocation === areaName);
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
          name: area ? getLocalizedDistrictName(area.id, area.name) : areaName,
          zone: area?.zone || 'Chennai',
          color: COLORS[idx % COLORS.length],
          total,
          fatalities,
          injured,
          fatalPct,
          monthly,
          yoy,
          twoWheelerPct,
        };
      });
  }, [selectedAreas, records, getLocalizedDistrictName]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F5F7F6] flex items-center gap-2">
          <Scale className="w-6 h-6 text-[#00C99A]" />
          Compare Chennai Areas &amp; Corridors
        </h1>
        <p className="text-sm text-[#A5B5AE] mt-1">
          Select two or three Chennai areas to compare published accident counts, fatalities, injuries, and monthly trends.
        </p>
      </div>

      <div className="bg-[#101C18] border border-[#263D34] rounded-2xl p-4 text-xs sm:text-sm text-[#A5B5AE] flex items-start gap-3">
        <Info className="w-5 h-5 text-[#00C99A] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[#F5F7F6]">Analytical Context:</strong> Lower raw incident counts in an area do <strong className="text-[#A6FFE0]">not automatically mean it is safer</strong>.
          Junctions along National Highways (like Guindy Kathipara) or commercial hubs (T Nagar) carry higher vehicle volume and transit exposure.
        </p>
      </div>

      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-lg grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((slot) => (
          <div key={slot}>
            <label className="block text-xs font-bold uppercase text-[#A5B5AE] mb-1.5">
              Chennai Area {slot + 1} {slot === 2 ? '(Optional)' : ''}
            </label>
            <select
              value={selectedAreas[slot] || ''}
              onChange={(e) => updateSlot(slot, e.target.value)}
              className="w-full rounded-xl border border-[#263D34] px-3 py-2.5 text-sm bg-[#0B1713] font-semibold text-[#F5F7F6] focus:border-[#00C99A] outline-none"
            >
              {slot === 2 && <option value="">None (Compare 2 Areas)</option>}
              {CHENNAI_GENERAL_AREAS.map((a) => (
                <option key={a.id} value={a.name}>
                  {a.number}. {getLocalizedDistrictName(a.id, a.name)} ({a.zone})
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {summaries.map((s) => (
          <div key={s.name} className="bg-[#101C18] rounded-2xl border-t-4 border border-[#263D34] p-5 shadow-lg space-y-3" style={{ borderTopColor: s.color }}>
            <div>
              <h2 className="font-display font-bold text-xl text-[#F5F7F6]">{s.name}</h2>
              <p className="text-xs text-[#A5B5AE]">{s.zone}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#0B1713] border border-[#263D34] rounded-xl p-3">
                <span className="text-[#A5B5AE] block">Total Accidents</span>
                <span className="text-xl font-extrabold text-[#00C99A]">{s.total.toLocaleString('en-IN')}</span>
              </div>
              <div className="bg-red-500/15 border border-red-500/30 rounded-xl p-3">
                <span className="text-[#A5B5AE] block">Total Fatalities</span>
                <span className="text-xl font-extrabold text-[#F87171]">{s.fatalities.toLocaleString('en-IN')}</span>
              </div>
              <div className="bg-amber-500/15 border border-amber-500/30 rounded-xl p-3">
                <span className="text-[#A5B5AE] block">Total Injuries</span>
                <span className="text-xl font-extrabold text-[#FBBF24]">{s.injured.toLocaleString('en-IN')}</span>
              </div>
              <div className="bg-[#0B1713] border border-[#263D34] rounded-xl p-3">
                <span className="text-[#A5B5AE] block">Fatal Accident %</span>
                <span className="text-xl font-extrabold text-[#F5F7F6]">{s.fatalPct}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] overflow-x-auto shadow-lg">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#0B1713] border-b border-[#263D34] text-[#A5B5AE] uppercase text-xs">
            <tr>
              <th className="py-3 px-4">Metric</th>
              {summaries.map((s) => <th key={s.name} className="py-3 px-4 font-bold text-[#A6FFE0]">{s.name}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#263D34] text-[#F5F7F6]">
            <tr>
              <td className="py-3 px-4 font-semibold">Published Accidents</td>
              {summaries.map((s) => <td key={s.name} className="py-3 px-4 font-bold text-[#00C99A]">{s.total}</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Total Fatalities</td>
              {summaries.map((s) => <td key={s.name} className="py-3 px-4 text-[#F87171] font-semibold">{s.fatalities}</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Total Injured Persons</td>
              {summaries.map((s) => <td key={s.name} className="py-3 px-4 text-[#FBBF24] font-semibold">{s.injured}</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Fatal Accident Share (%)</td>
              {summaries.map((s) => <td key={s.name} className="py-3 px-4">{s.fatalPct}%</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Two-Wheeler Involvement (%)</td>
              {summaries.map((s) => <td key={s.name} className="py-3 px-4">{s.twoWheelerPct}%</td>)}
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold">Year-on-Year Change (2026 vs 2025)</td>
              {summaries.map((s) => (
                <td key={s.name} className={`py-3 px-4 font-semibold ${s.yoy > 0 ? 'text-[#F87171]' : 'text-[#00C99A]'}`}>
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
