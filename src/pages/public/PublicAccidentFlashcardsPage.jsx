import React, { useEffect, useMemo, useState } from 'react';
import { Activity, CalendarDays, CarFront, HeartPulse, MapPin, ShieldCheck, Skull } from 'lucide-react';
import { usePublicData } from '../../context/PublicDataContext';
import { fetchChennaiMetroBeltRecords } from '../../services/dataService';

const CHENNAI_FLASHCARD_LOCATIONS = [
  {
    key: 'velachery',
    label: 'Velachery',
    corridor: 'Velachery Bypass & 100ft Road',
    match: (r) => r.generalLocation === 'Velachery',
  },
  {
    key: 'guindy',
    label: 'Guindy',
    corridor: 'Kathipara Interchange & GST Road',
    match: (r) => r.generalLocation === 'Guindy',
  },
  {
    key: 't-nagar',
    label: 'T. Nagar',
    corridor: 'Usman Road & Anna Salai',
    match: (r) => r.generalLocation === 'T Nagar',
  },
  {
    key: 'anna-nagar',
    label: 'Anna Nagar',
    corridor: '2nd Avenue & Roundtana',
    match: (r) => r.generalLocation === 'Anna Nagar',
  },
  {
    key: 'tambaram',
    label: 'Tambaram',
    corridor: 'Tambaram–GST Highway Corridor',
    match: (r) => r.adminDistrictId === 'dist-chengalpattu',
  },
  {
    key: 'adyar',
    label: 'Adyar',
    corridor: 'Sardar Patel Road & LB Road',
    match: (r) => r.generalLocation === 'Adyar',
  },
  {
    key: 'egmore',
    label: 'Egmore',
    corridor: 'Poonamallee High Road',
    match: (r) => r.generalLocation === 'Egmore',
  },
  {
    key: 'nungambakkam',
    label: 'Nungambakkam',
    corridor: 'Valluvar Kottam High Road',
    match: (r) => r.generalLocation === 'Nungambakkam',
  },
  {
    key: 'thiruvanmiyur',
    label: 'Thiruvanmiyur',
    corridor: 'East Coast Road & OMR Junction',
    match: (r) => r.generalLocation === 'Thiruvanmiyur',
  },
  {
    key: 'royapuram',
    label: 'Royapuram',
    corridor: 'Ennore High Road',
    match: (r) => r.generalLocation === 'Royapuram',
  },
  {
    key: 'mylapore',
    label: 'Mylapore',
    corridor: 'Kamarajar Salai & Luz Corner',
    match: (r) => r.generalLocation === 'Mylapore',
  },
  {
    key: 'ambattur',
    label: 'Ambattur',
    corridor: 'CTH Road & Ambattur Industrial Estate',
    match: (r) => r.adminDistrictId === 'dist-thiruvallur',
  },
];

export default function PublicAccidentFlashcardsPage() {
  const { records, loading } = usePublicData();
  const [metroBeltRecords, setMetroBeltRecords] = useState([]);
  const [selectedKey, setSelectedKey] = useState(null);
  const [hoveredKey, setHoveredKey] = useState(null);

  useEffect(() => {
    let active = true;
    fetchChennaiMetroBeltRecords()
      .then((rows) => {
        if (active) setMetroBeltRecords(rows || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const allRecords = useMemo(
    () => [...records, ...metroBeltRecords],
    [records, metroBeltRecords]
  );

  const summaryMap = useMemo(() => {
    const map = new Map();
    CHENNAI_FLASHCARD_LOCATIONS.forEach((loc) => {
      const matched = allRecords.filter(loc.match);
      const total = matched.length;
      const fatalities = matched.reduce((s, r) => s + (r.fatalityCount || 0), 0);
      const injured = matched.reduce((s, r) => s + (r.injuredCount || 0), 0);
      const fatalIncidents = matched.filter((r) => (r.fatalityCount || 0) > 0).length;

      const vehCounts = new Map();
      matched.forEach((r) => {
        (r.vehicleCategories || [r.vehicleCategory || 'Two-Wheeler']).forEach((v) => {
          vehCounts.set(v, (vehCounts.get(v) || 0) + 1);
        });
      });
      const topVehicle =
        Array.from(vehCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

      const latestDate = matched
        .map((r) => r.accidentDate)
        .filter(Boolean)
        .sort((a, b) => b.localeCompare(a))[0] || 'N/A';

      map.set(loc.key, {
        ...loc,
        total,
        fatalities,
        injured,
        fatalIncidents,
        nonFatalIncidents: total - fatalIncidents,
        topVehicle,
        latestDate,
      });
    });
    return map;
  }, [allRecords]);

  const activeKey = hoveredKey || selectedKey;
  const activeSummary = activeKey ? summaryMap.get(activeKey) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eef3fa] text-[#123B70] text-[11px] font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488]" />
            Public Accident Summary Cards
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-[#071B36]">
            Chennai Locations — Accident Records
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Hover over or select any Chennai area flashcard below to view basic accident details for that location.
          </p>
        </div>

        {selectedKey && (
          <button
            type="button"
            onClick={() => {
              setSelectedKey(null);
              setHoveredKey(null);
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#14213D] transition"
          >
            Clear Selection
          </button>
        )}
      </div>

      {/* Flashcard Grid: ONLY area name visible at rest */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {CHENNAI_FLASHCARD_LOCATIONS.map((loc) => (
            <div key={loc.key} className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {CHENNAI_FLASHCARD_LOCATIONS.map((loc) => {
            const isSelected = selectedKey === loc.key;
            const isHovered = hoveredKey === loc.key;
            const isActive = isSelected || isHovered;
            return (
              <button
                key={loc.key}
                type="button"
                onMouseEnter={() => setHoveredKey(loc.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onFocus={() => setHoveredKey(loc.key)}
                onBlur={() => setHoveredKey(null)}
                onClick={() => setSelectedKey((prev) => (prev === loc.key ? null : loc.key))}
                aria-pressed={isSelected}
                className={`h-24 rounded-2xl px-4 py-3 flex items-center justify-center text-center transition-all duration-150 cursor-pointer border ${
                  isSelected
                    ? 'bg-[#071B36] text-white border-[#071B36] shadow-md -translate-y-0.5 ring-2 ring-[#2563EB]/40'
                    : isActive
                    ? 'bg-[#eef3fa] text-[#071B36] border-[#2563EB] shadow-sm -translate-y-0.5'
                    : 'bg-white text-[#071B36] border-slate-200 shadow-xs hover:border-[#2563EB]'
                }`}
              >
                <span className="font-display font-bold text-sm sm:text-base tracking-tight">
                  {loc.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Basic Details Panel: Shown ONLY when user hovers or selects a flashcard */}
      {activeSummary ? (
        <div
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 transition-all"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#2563EB]" />
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#071B36]">
                  {activeSummary.label}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">{activeSummary.corridor}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
              Academic Demonstration Data
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            <div className="rounded-xl bg-[#F4F7FB] border border-slate-200/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <Activity className="w-4 h-4 text-[#2563EB]" />
                <span>Total Accidents</span>
              </div>
              <p className="mt-1.5 text-2xl font-display font-extrabold text-[#071B36]">
                {activeSummary.total.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-xl bg-red-50/70 border border-red-200/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#DC2626]">
                <Skull className="w-4 h-4" />
                <span>Fatalities</span>
              </div>
              <p className="mt-1.5 text-2xl font-display font-extrabold text-[#DC2626]">
                {activeSummary.fatalities.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                <HeartPulse className="w-4 h-4 text-[#EA8A15]" />
                <span>Injured Persons</span>
              </div>
              <p className="mt-1.5 text-2xl font-display font-extrabold text-[#EA8A15]">
                {activeSummary.injured.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <CarFront className="w-4 h-4 text-[#0D9488]" />
                <span>Primary Vehicle</span>
              </div>
              <p className="mt-1.5 text-sm sm:text-base font-display font-bold text-[#071B36]">
                {activeSummary.topVehicle}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 col-span-2 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <CalendarDays className="w-4 h-4 text-[#123B70]" />
                <span>Latest Record</span>
              </div>
              <p className="mt-1.5 text-sm sm:text-base font-display font-bold text-[#071B36]">
                {activeSummary.latestDate}
              </p>
            </div>
          </div>

          <p className="text-xs text-[#64748B]">
            Includes {activeSummary.fatalIncidents.toLocaleString('en-IN')} fatal and{' '}
            {activeSummary.nonFatalIncidents.toLocaleString('en-IN')} non-fatal published incidents.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center text-sm text-[#64748B]">
          Hover over or click any Chennai location flashcard above to view basic accident details for that area.
        </div>
      )}
    </div>
  );
}
