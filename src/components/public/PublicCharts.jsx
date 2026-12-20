import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { getDistrictName } from '../../data/tamilNaduHierarchy';
import { DAYS_OF_WEEK, TIME_PERIODS } from '../../data/demoDataset';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function ChartPanelCard({ title, subtitle, badge = 'Fictional Data', children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35 }}
      className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col"
    >
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display font-bold text-sm sm:text-base text-[#071B36]">{title}</h3>
          {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[#64748B] text-[10px] font-semibold shrink-0 border border-slate-200/70">
          {badge}
        </span>
      </div>
      <div className="relative h-64 w-full">{children}</div>
    </motion.div>
  );
}

export function useAccidentAnalytics(records) {
  return useMemo(() => {
    const monthlyAcc = Array(12).fill(0);
    const monthlyFat = Array(12).fill(0);
    const monthlyInj = Array(12).fill(0);
    const distMap = new Map();
    const vehMap = new Map();
    const typeMap = new Map();
    const sevMap = new Map([
      ['Fatal', 0],
      ['Grievous Injury', 0],
      ['Minor Injury', 0],
      ['No Injury', 0],
    ]);
    const periodMap = new Map(TIME_PERIODS.map((p) => [p, 0]));
    const dayMap = new Map(DAYS_OF_WEEK.map((d) => [d, 0]));
    const weatherMap = new Map();
    const roadMap = new Map();
    const locMap = new Map();
    const yearMap = new Map();

    records.forEach((r) => {
      const mIdx = Math.max(0, Math.min(11, Number((r.accidentDate || '2026-01-01').slice(5, 7)) - 1));
      monthlyAcc[mIdx] += 1;
      monthlyFat[mIdx] += r.fatalityCount || 0;
      monthlyInj[mIdx] += r.injuredCount || 0;

      const yr = (r.accidentDate || '2026').slice(0, 4);
      if (!yearMap.has(yr)) yearMap.set(yr, { accidents: 0, fatalities: 0, injured: 0 });
      const yE = yearMap.get(yr);
      yE.accidents += 1;
      yE.fatalities += r.fatalityCount || 0;
      yE.injured += r.injuredCount || 0;

      const dName = getDistrictName(r.adminDistrictId);
      if (!distMap.has(dName)) distMap.set(dName, { accidents: 0, fatalities: 0, injured: 0 });
      const dE = distMap.get(dName);
      dE.accidents += 1;
      dE.fatalities += r.fatalityCount || 0;
      dE.injured += r.injuredCount || 0;

      (r.vehicleCategories || ['Other']).forEach((vc) => {
        vehMap.set(vc, (vehMap.get(vc) || 0) + 1);
      });

      typeMap.set(r.accidentType, (typeMap.get(r.accidentType) || 0) + 1);
      sevMap.set(r.severity, (sevMap.get(r.severity) || 0) + 1);
      periodMap.set(r.timePeriod, (periodMap.get(r.timePeriod) || 0) + 1);

      const dt = new Date(`${r.accidentDate}T00:00:00Z`);
      if (!Number.isNaN(dt.getTime())) {
        const dow = DAYS_OF_WEEK[dt.getUTCDay()];
        dayMap.set(dow, (dayMap.get(dow) || 0) + 1);
      }

      weatherMap.set(r.weatherConditions, (weatherMap.get(r.weatherConditions) || 0) + 1);
      roadMap.set(r.roadConditions, (roadMap.get(r.roadConditions) || 0) + 1);
      locMap.set(r.generalLocation, (locMap.get(r.generalLocation) || 0) + 1);
    });

    const sortedYears = Array.from(yearMap.keys()).sort();
    const topDistricts = Array.from(distMap.entries())
      .sort((a, b) => b[1].accidents - a[1].accidents)
      .slice(0, 10);
    const vehicleEntries = Array.from(vehMap.entries()).sort((a, b) => b[1] - a[1]);
    const typeEntries = Array.from(typeMap.entries()).sort((a, b) => b[1] - a[1]);
    const locEntries = Array.from(locMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    return {
      monthlyAcc,
      monthlyFat,
      monthlyInj,
      sortedYears,
      yearMap,
      topDistricts,
      vehicleEntries,
      typeEntries,
      sevMap,
      periodMap,
      dayMap,
      weatherMap,
      roadMap,
      locEntries,
    };
  }, [records]);
}

const baseOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
  },
};

export function StateAnalyticsPreviewGrid({ records }) {
  const a = useAccidentAnalytics(records);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
      <ChartPanelCard title="Monthly Accident Trend" subtitle="Incidents across calendar months">
        <Line
          options={baseOpts}
          data={{
            labels: MONTHS,
            datasets: [
              {
                label: 'Accidents',
                data: a.monthlyAcc,
                borderColor: '#071B36',
                backgroundColor: 'rgba(37, 99, 235, 0.12)',
                fill: true,
                tension: 0.35,
              },
            ],
          }}
        />
      </ChartPanelCard>

      <ChartPanelCard title="Chennai Areas by Accident Count" subtitle="Published incidents across Chennai traffic zones">
        <Bar
          options={{ ...baseOpts, indexAxis: 'y' }}
          data={{
            labels: a.locEntries.map(([n]) => n),
            datasets: [
              {
                label: 'Accidents',
                data: a.locEntries.map(([, v]) => v),
                backgroundColor: '#123B70',
                borderRadius: 4,
              },
            ],
          }}
        />
      </ChartPanelCard>

      <ChartPanelCard title="Vehicle Category Distribution" subtitle="Vehicles involved in published cases">
        <Doughnut
          options={baseOpts}
          data={{
            labels: a.vehicleEntries.map(([k]) => k),
            datasets: [
              {
                data: a.vehicleEntries.map(([, v]) => v),
                backgroundColor: ['#071B36', '#2563EB', '#0D9488', '#EA8A15', '#DC2626', '#6366F1', '#16A34A', '#64748B'],
                borderWidth: 1.5,
                borderColor: '#FFFFFF',
              },
            ],
          }}
        />
      </ChartPanelCard>

      <ChartPanelCard title="Fatalities & Injuries Comparison" subtitle="Monthly casualty distribution">
        <Bar
          options={baseOpts}
          data={{
            labels: MONTHS,
            datasets: [
              { label: 'Injured', data: a.monthlyInj, backgroundColor: '#EA8A15', borderRadius: 4 },
              { label: 'Fatalities', data: a.monthlyFat, backgroundColor: '#DC2626', borderRadius: 4 },
            ],
          }}
        />
      </ChartPanelCard>

      <ChartPanelCard title="Accident Distribution by Time of Day" subtitle="Morning, Afternoon, Evening & Night">
        <Bar
          options={baseOpts}
          data={{
            labels: Array.from(a.periodMap.keys()),
            datasets: [
              {
                label: 'Accidents',
                data: Array.from(a.periodMap.values()),
                backgroundColor: ['#2563EB', '#0D9488', '#EA8A15', '#071B36'],
                borderRadius: 6,
              },
            ],
          }}
        />
      </ChartPanelCard>

      <ChartPanelCard title="Accident Severity Distribution" subtitle="Fatal vs injury severity breakdown">
        <Doughnut
          options={baseOpts}
          data={{
            labels: Array.from(a.sevMap.keys()),
            datasets: [
              {
                data: Array.from(a.sevMap.values()),
                backgroundColor: ['#DC2626', '#EA8A15', '#2563EB', '#16A34A'],
                borderWidth: 1.5,
                borderColor: '#FFFFFF',
              },
            ],
          }}
        />
      </ChartPanelCard>
    </div>
  );
}
