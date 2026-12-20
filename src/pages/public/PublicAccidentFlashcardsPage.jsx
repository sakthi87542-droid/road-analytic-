import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import { usePublicData } from '../../context/PublicDataContext';
import { CHENNAI_FLASHCARD_LOCATIONS } from '../../data/chennaiFlashcardsData';
import { fetchChennaiMetroBeltRecords } from '../../services/dataService';
import FlipCard from '../../components/public/FlipCard';

export default function PublicAccidentFlashcardsPage() {
  const { records, loading } = usePublicData();
  const [metroBeltRecords, setMetroBeltRecords] = useState([]);
  const [flippedCards, setFlippedCards] = useState({});
  const [search, setSearch] = useState('');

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

  const areaCardsData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHENNAI_FLASHCARD_LOCATIONS.filter(
      (loc) => !q || loc.label.toLowerCase().includes(q) || loc.corridor.toLowerCase().includes(q)
    ).map((loc) => {
      const matched = allRecords.filter(loc.match);
      const total = matched.length;
      const fatalities = matched.reduce((s, r) => s + (r.fatalityCount || 0), 0);
      const injured = matched.reduce((s, r) => s + (r.injuredCount || 0), 0);

      const vehCounts = new Map();
      matched.forEach((r) => {
        (r.vehicleCategories || [r.vehicleCategory || 'Two-Wheeler']).forEach((v) => {
          vehCounts.set(v, (vehCounts.get(v) || 0) + 1);
        });
      });
      const topVehicle =
        Array.from(vehCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Two-Wheeler';

      const latestDate =
        matched
          .map((r) => r.accidentDate)
          .filter(Boolean)
          .sort((a, b) => b.localeCompare(a))[0] || 'N/A';

      return {
        ...loc,
        total,
        fatalities,
        injured,
        topVehicle,
        latestDate,
      };
    });
  }, [allRecords, search]);

  function toggleCard(key) {
    setFlippedCards((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const anyFlipped = Object.values(flippedCards).some(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eef3fa] text-[#123B70] text-[11px] font-bold uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5 text-[#2563EB]" />
            Area-Wise 3D Flip Cards
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-[#071B36]">
            Accident Records — Chennai Locations
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Tap any Chennai area card to rotate 180&deg; and reveal basic accident details for that location.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488]" />
          Academic Demonstration Data
        </span>
      </motion.div>

      {/* Search & Flip Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter Chennai location (e.g. Velachery, Guindy, Tambaram)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const all = {};
              areaCardsData.forEach((a) => { all[a.key] = true; });
              setFlippedCards(all);
            }}
            className="px-3 py-2 rounded-xl bg-[#071B36] hover:bg-[#123B70] text-white text-xs font-semibold transition"
          >
            Reveal All Cards
          </button>
          {anyFlipped && (
            <button
              type="button"
              onClick={() => setFlippedCards({})}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#14213D]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Flip
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CHENNAI_FLASHCARD_LOCATIONS.map((loc) => (
            <div key={loc.key} className="h-[255px] rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : areaCardsData.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-[#64748B]">
          No Chennai locations match "{search}".
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {areaCardsData.map((area, idx) => (
            <FlipCard
              key={area.key}
              index={idx}
              accent="navy"
              isFlipped={Boolean(flippedCards[area.key])}
              onToggle={() => toggleCard(area.key)}
              frontTitle={area.label}
              backContent={
                <>
                  <div className="flex items-center justify-between border-b border-white/15 pb-2">
                    <span className="font-display font-bold text-sm text-white truncate">
                      {area.label}
                    </span>
                    <span className="text-[10px] text-sky-200 font-semibold uppercase shrink-0">
                      Flip &crarr;
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center my-auto py-2">
                    <div className="bg-white/10 rounded-xl p-2">
                      <span className="block text-[10px] text-slate-300">Accidents</span>
                      <span className="font-display font-extrabold text-base text-white">
                        {area.total.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="bg-red-500/20 rounded-xl p-2 border border-red-400/25">
                      <span className="block text-[10px] text-red-200">Fatal</span>
                      <span className="font-display font-extrabold text-base text-red-200">
                        {area.fatalities.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="bg-amber-500/20 rounded-xl p-2 border border-amber-400/25">
                      <span className="block text-[10px] text-amber-200">Injured</span>
                      <span className="font-display font-extrabold text-base text-amber-200">
                        {area.injured.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-200 space-y-1 border-t border-white/15 pt-2">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-300">Top Vehicle:</span>
                      <span className="font-semibold text-white truncate">{area.topVehicle}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-300">Latest Date:</span>
                      <span className="font-semibold text-teal-200">{area.latestDate}</span>
                    </div>
                  </div>
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
