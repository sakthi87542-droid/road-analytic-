import React, { useMemo } from 'react';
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
import { Bar, Line, Pie } from 'react-chartjs-2';
import { getDistrictName, getStationById } from '../data/tamilNaduHierarchy';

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

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display font-bold text-sm sm:text-base text-navy-950">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase shrink-0">
          DEMO DATA
        </span>
      </div>
      <div className="relative h-64 w-full">{children}</div>
    </div>
  );
}

export default function ChartsPanel({ records, userRole, compact = false }) {
  const analytics = useMemo(() => {
    // 1. Monthly Trend
    const monthlyAcc = Array(12).fill(0);
    const monthlyFat = Array(12).fill(0);
    const monthlyInj = Array(12).fill(0);

    // 2. Year-wise
    const yearMap = new Map();

    // 3. District-wise
    const distMap = new Map();

    // 4. Vehicle Category
    const vehMap = new Map();

    // 5. Police Station Comparison
    const stationMap = new Map();

    // 6. Location Analysis (Top corridors)
    const locMap = new Map();

    records.forEach((r) => {
      const mIdx = Math.max(0, Math.min(11, Number((r.accidentDate || '2026-01-01').slice(5, 7)) - 1));
      monthlyAcc[mIdx] += 1;
      monthlyFat[mIdx] += r.fatalityCount || 0;
      monthlyInj[mIdx] += r.injuredCount || 0;

      const yr = (r.accidentDate || '2026').slice(0, 4);
      if (!yearMap.has(yr)) yearMap.set(yr, { accidents: 0, fatalities: 0, injured: 0 });
      const yEntry = yearMap.get(yr);
      yEntry.accidents += 1;
      yEntry.fatalities += r.fatalityCount || 0;
      yEntry.injured += r.injuredCount || 0;

      const dName = getDistrictName(r.adminDistrictId);
      if (!distMap.has(dName)) distMap.set(dName, { accidents: 0, fatalities: 0, injured: 0 });
      const dEntry = distMap.get(dName);
      dEntry.accidents += 1;
      dEntry.fatalities += r.fatalityCount || 0;
      dEntry.injured += r.injuredCount || 0;

      vehMap.set(r.vehicleCategory, (vehMap.get(r.vehicleCategory) || 0) + 1);

      const stName = getStationById(r.policeStationId)?.name || r.policeStationId;
      if (!stationMap.has(stName)) stationMap.set(stName, { accidents: 0, fatalities: 0, injured: 0 });
      const sEntry = stationMap.get(stName);
      sEntry.accidents += 1;
      sEntry.fatalities += r.fatalityCount || 0;
      sEntry.injured += r.injuredCount || 0;

      if (!locMap.has(r.accidentLocation)) {
        locMap.set(r.accidentLocation, {
          location: r.accidentLocation,
          district: dName,
          accidents: 0,
          fatalities: 0,
          injured: 0,
        });
      }
      const lEntry = locMap.get(r.accidentLocation);
      lEntry.accidents += 1;
      lEntry.fatalities += r.fatalityCount || 0;
      lEntry.injured += r.injuredCount || 0;
    });

    const sortedYears = Array.from(yearMap.keys()).sort();
    const topDistricts = Array.from(distMap.entries())
      .sort((a, b) => b[1].accidents - a[1].accidents)
      .slice(0, 12);
    const topStations = Array.from(stationMap.entries())
      .sort((a, b) => b[1].accidents - a[1].accidents)
      .slice(0, 10);
    const topLocations = Array.from(locMap.values())
      .sort((a, b) => b.accidents * 2 + b.fatalities * 3 - (a.accidents * 2 + a.fatalities * 3))
      .slice(0, 8);
    const vehicleEntries = Array.from(vehMap.entries()).sort((a, b) => b[1] - a[1]);

    return {
      monthlyAcc,
      monthlyFat,
      monthlyInj,
      sortedYears,
      yearMap,
      topDistricts,
      topStations,
      topLocations,
      vehicleEntries,
    };
  }, [records]);

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
    },
  };

  // 1. Monthly Trend Line Chart
  const monthlyData = {
    labels: MONTH_NAMES,
    datasets: [
      {
        label: 'Total Accidents',
        data: analytics.monthlyAcc,
        borderColor: '#13244a',
        backgroundColor: 'rgba(19, 36, 74, 0.12)',
        fill: true,
        tension: 0.35,
      },
      {
        label: 'Injured Persons',
        data: analytics.monthlyInj,
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        tension: 0.35,
      },
      {
        label: 'Fatalities',
        data: analytics.monthlyFat,
        borderColor: '#dc2626',
        backgroundColor: 'rgba(220, 38, 38, 0.1)',
        tension: 0.35,
      },
    ],
  };

  // 2. District-wise Bar Chart (or Station Breakdown if single district)
  const districtBarData = {
    labels: analytics.topDistricts.map(([name]) => name),
    datasets: [
      {
        label: 'Accidents',
        data: analytics.topDistricts.map(([, val]) => val.accidents),
        backgroundColor: '#1d3465',
        borderRadius: 4,
      },
      {
        label: 'Fatalities',
        data: analytics.topDistricts.map(([, val]) => val.fatalities),
        backgroundColor: '#dc2626',
        borderRadius: 4,
      },
    ],
  };

  // 3. Vehicle Category Pie Chart
  const vehiclePieData = {
    labels: analytics.vehicleEntries.map(([name]) => name),
    datasets: [
      {
        data: analytics.vehicleEntries.map(([, count]) => count),
        backgroundColor: ['#0b1733', '#1d3465', '#37589c', '#0284c7', '#f59e0b', '#dc2626', '#10b981'],
        borderWidth: 1.5,
        borderColor: '#ffffff',
      },
    ],
  };

  // 4. Fatalities vs Injuries Comparison (Monthly)
  const casualtyComparisonData = {
    labels: MONTH_NAMES,
    datasets: [
      {
        label: 'Injured Persons',
        data: analytics.monthlyInj,
        backgroundColor: '#f59e0b',
        borderRadius: 4,
      },
      {
        label: 'Fatalities',
        data: analytics.monthlyFat,
        backgroundColor: '#dc2626',
        borderRadius: 4,
      },
    ],
  };

  // 5. Year-wise Accident Analysis
  const yearlyData = {
    labels: analytics.sortedYears,
    datasets: [
      {
        label: 'Accidents',
        data: analytics.sortedYears.map((y) => analytics.yearMap.get(y)?.accidents || 0),
        backgroundColor: '#13244a',
        borderRadius: 5,
      },
      {
        label: 'Injuries',
        data: analytics.sortedYears.map((y) => analytics.yearMap.get(y)?.injured || 0),
        backgroundColor: '#3b82f6',
        borderRadius: 5,
      },
      {
        label: 'Fatalities',
        data: analytics.sortedYears.map((y) => analytics.yearMap.get(y)?.fatalities || 0),
        backgroundColor: '#dc2626',
        borderRadius: 5,
      },
    ],
  };

  // 6. Police Station Comparison
  const stationBarData = {
    labels: analytics.topStations.map(([name]) => (name.length > 26 ? `${name.slice(0, 24)}…` : name)),
    datasets: [
      {
        label: 'Reported Accidents',
        data: analytics.topStations.map(([, val]) => val.accidents),
        backgroundColor: '#27437f',
        borderRadius: 4,
      },
      {
        label: 'Injuries',
        data: analytics.topStations.map(([, val]) => val.injured),
        backgroundColor: '#f59e0b',
        borderRadius: 4,
      },
    ],
  };

  // 7. Accident Location Analysis
  const locationBarData = {
    labels: analytics.topLocations.map((l) => (l.location.length > 28 ? `${l.location.slice(0, 26)}…` : l.location)),
    datasets: [
      {
        label: 'Incidents',
        data: analytics.topLocations.map((l) => l.accidents),
        backgroundColor: '#0b1733',
        borderRadius: 4,
      },
      {
        label: 'Fatalities',
        data: analytics.topLocations.map((l) => l.fatalities),
        backgroundColor: '#dc2626',
        borderRadius: 4,
      },
    ],
  };

  if (records.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        No accident records match the current filters. Adjust or reset filters to view charts.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Monthly Accident Trend"
          subtitle="Month-by-month incident, injury, and fatality pattern"
        >
          <Line data={monthlyData} options={commonOptions} />
        </ChartCard>

        <ChartCard
          title="Vehicle Category Distribution"
          subtitle="Primary vehicle category involved in filtered incidents"
        >
          <Pie data={vehiclePieData} options={commonOptions} />
        </ChartCard>

        {userRole === 'state_admin' && (
          <ChartCard
            title="District-Wise Accident Comparison"
            subtitle="Top districts by accident & fatality volume (Tamil Nadu)"
          >
            <Bar data={districtBarData} options={commonOptions} />
          </ChartCard>
        )}

        <ChartCard
          title="Fatalities vs Injuries Comparison"
          subtitle="Monthly casualty severity breakdown"
        >
          <Bar data={casualtyComparisonData} options={commonOptions} />
        </ChartCard>

        {!compact && (
          <>
            <ChartCard
              title="Year-Wise Accident Analysis"
              subtitle="Multi-year comparison (2023–2026)"
            >
              <Bar data={yearlyData} options={commonOptions} />
            </ChartCard>

            <ChartCard
              title="Police Station Comparison"
              subtitle="Station-wise reported cases & injuries"
            >
              <Bar
                data={stationBarData}
                options={{
                  ...commonOptions,
                  indexAxis: 'y',
                }}
              />
            </ChartCard>

            <ChartCard
              title="Accident Location & Blackspot Analysis"
              subtitle="High-frequency corridors and highway junctions"
            >
              <Bar
                data={locationBarData}
                options={{
                  ...commonOptions,
                  indexAxis: 'y',
                }}
              />
            </ChartCard>
          </>
        )}
      </div>

      {!compact && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-display font-bold text-base text-navy-950">
                High-Risk Location &amp; Blackspot Summary
              </h3>
              <p className="text-xs text-slate-500">
                Ranked by weighted severity score (incidents + fatalities) within your filtered scope
              </p>
            </div>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase">
              DEMO DATA
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Corridor / Location</th>
                  <th className="py-2.5 pr-4">District</th>
                  <th className="py-2.5 pr-4">Accidents</th>
                  <th className="py-2.5 pr-4">Fatalities</th>
                  <th className="py-2.5 pr-4">Injuries</th>
                  <th className="py-2.5">Risk Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.topLocations.map((loc) => {
                  const score = loc.accidents * 2 + loc.fatalities * 3;
                  const level = score >= 8 ? 'Critical' : score >= 5 ? 'High' : 'Moderate';
                  return (
                    <tr key={`${loc.district}-${loc.location}`} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-semibold text-slate-800">{loc.location}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{loc.district}</td>
                      <td className="py-2.5 pr-4 font-medium">{loc.accidents}</td>
                      <td className="py-2.5 pr-4 font-semibold text-red-600">{loc.fatalities}</td>
                      <td className="py-2.5 pr-4 font-semibold text-amber-700">{loc.injured}</td>
                      <td className="py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            level === 'Critical'
                              ? 'bg-red-100 text-red-800'
                              : level === 'High'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {level}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
