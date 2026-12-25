import React, { useEffect, useMemo, useState } from 'react';
import { Activity, ShieldCheck } from 'lucide-react';
import { usePublicData } from '../../context/PublicDataContext';
import { CHENNAI_FLASHCARD_LOCATIONS } from '../../data/chennaiFlashcardsData';
import { fetchChennaiMetroBeltRecords } from '../../services/dataService';
import FlipCard from '../../components/public/FlipCard';

export default function PublicAccidentFlashcardsPage({
  sectionId = 'accident-records',
  embedded = false,
}) {
  const { records, loading } = usePublicData();
  const [metroBeltRecords, setMetroBeltRecords] = useState([]);
  const [flippedCards, setFlippedCards] = useState({});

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
    return CHENNAI_FLASHCARD_LOCATIONS.map((loc) => {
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
  }, [allRecords]);

  function toggleCard(key) {
    setFlippedCards((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const HeadingTag = embedded ? 'h2' : 'h1';

  return (
    <section
      id={sectionId}
      className={
        embedded
          ? 'max-w-7xl mx-auto px-4 sm:px-6 pt-16 scroll-mt-20 space-y-8'
          : 'max-w-7xl mx-auto px-4 sm:px-6 py-10 scroll-mt-20 space-y-8'
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101C18] border border-[#263D34] text-[#A6FFE0] text-[11px] font-bold uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5 text-[#00C99A]" />
            Area-Wise 3D Flip Cards
          </span>
          <HeadingTag className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-[#F5F7F6]">
            Accident Records — Chennai Locations
          </HeadingTag>
          <p className="text-sm text-[#A5B5AE] mt-1">
            Tap any Chennai area card to rotate 180&deg; and reveal basic accident details for that location.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#101C18] text-[#A6FFE0] border border-[#263D34] text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-[#00C99A]" />
          Academic Demonstration Data
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CHENNAI_FLASHCARD_LOCATIONS.map((loc) => (
            <div key={loc.key} className="h-[255px] rounded-2xl bg-[#101C18] border border-[#263D34] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {areaCardsData.map((area) => (
            <FlipCard
              key={area.key}
              accent="navy"
              isFlipped={Boolean(flippedCards[area.key])}
              onToggle={() => toggleCard(area.key)}
              frontTitle={area.label}
              backContent={
                <>
                  <div className="flex items-center justify-between border-b border-[#263D34] pb-2">
                    <span className="font-display font-bold text-sm text-[#F5F7F6] truncate">
                      {area.label}
                    </span>
                    <span className="text-[10px] text-[#A6FFE0] font-semibold uppercase shrink-0">
                      Flip &crarr;
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center my-auto py-2">
                    <div className="bg-[#050B09]/70 border border-[#263D34] rounded-xl p-2">
                      <span className="block text-[10px] text-[#A5B5AE]">Accidents</span>
                      <span className="font-display font-extrabold text-base text-[#00C99A]">
                        {area.total.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="bg-red-500/15 rounded-xl p-2 border border-red-400/25">
                      <span className="block text-[10px] text-red-200">Fatal</span>
                      <span className="font-display font-extrabold text-base text-red-300">
                        {area.fatalities.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="bg-amber-500/15 rounded-xl p-2 border border-amber-400/25">
                      <span className="block text-[10px] text-amber-200">Injured</span>
                      <span className="font-display font-extrabold text-base text-amber-300">
                        {area.injured.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-[#A5B5AE] space-y-1 border-t border-[#263D34] pt-2">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#A5B5AE]">Top Vehicle:</span>
                      <span className="font-semibold text-[#F5F7F6] truncate">{area.topVehicle}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#A5B5AE]">Latest Date:</span>
                      <span className="font-semibold text-[#A6FFE0]">{area.latestDate}</span>
                    </div>
                  </div>
                </>
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
