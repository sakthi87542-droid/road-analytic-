import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  MapPin,
  Phone,
  RotateCw,
  ShieldCheck,
} from 'lucide-react';
import { CHENNAI_FLASHCARD_LOCATIONS } from '../../data/chennaiFlashcardsData';
import { fetchChennaiMetroBeltRecords } from '../../services/dataService';

function FlipCard({ isFlipped, onToggle, frontTitle, frontSubtitle, backContent, accent = 'navy' }) {
  const frontAccent =
    accent === 'teal'
      ? 'border-teal-200/80 hover:border-[#0D9488] bg-white'
      : 'border-slate-200 hover:border-[#2563EB] bg-white';
  const backBg =
    accent === 'teal'
      ? 'bg-gradient-to-br from-[#071B36] to-[#0D5C54] text-white border-[#0D9488]'
      : 'bg-gradient-to-br from-[#071B36] to-[#123B70] text-white border-[#123B70]';

  return (
    <div className="flip-card-perspective h-[250px] w-full">
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isFlipped}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className={`flip-card-inner cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-2xl ${
          isFlipped ? 'is-flipped' : ''
        }`}
      >
        {/* FRONT FACE */}
        <div
          className={`flip-card-face rounded-2xl border p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between ${frontAccent}`}
        >
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-xl bg-[#F4F7FB] flex items-center justify-center text-[#123B70]">
              {accent === 'teal' ? <Building2 className="w-4 h-4 text-[#0D9488]" /> : <MapPin className="w-4 h-4 text-[#2563EB]" />}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              <RotateCw className="w-3 h-3" />
              Tap to flip
            </span>
          </div>

          <div className="my-auto text-center px-1">
            <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#071B36] leading-snug">
              {frontTitle}
            </h3>
            {frontSubtitle && (
              <p className="text-[11px] text-[#64748B] mt-1 line-clamp-1">{frontSubtitle}</p>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-center text-[11px] font-semibold text-[#2563EB]">
            {accent === 'teal' ? 'View Station Info' : 'View Basic Summary'} &rarr;
          </div>
        </div>

        {/* BACK FACE (180 deg rotated) */}
        <div
          className={`flip-card-face flip-card-back rounded-2xl border p-4 shadow-md flex flex-col justify-between overflow-hidden ${backBg}`}
        >
          {backContent}
        </div>
      </div>
    </div>
  );
}

export default function HomeAreaFlipCardsSection({ records = [] }) {
  const [metroBeltRecords, setMetroBeltRecords] = useState([]);
  const [flippedAccidents, setFlippedAccidents] = useState({});
  const [flippedStations, setFlippedStations] = useState({});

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

  function toggleAccidentFlip(key) {
    setFlippedAccidents((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleStationFlip(key) {
    setFlippedStations((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <section
      aria-label="Chennai Accident Records and Police Station Details"
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-12"
    >
      {/* SIDE-BY-SIDE TWO-COLUMN LAYOUT ON DESKTOP, STACKED ON MOBILE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT SECTION: ACCIDENT RECORDS */}
        <div className="bg-white/80 rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                <Activity className="w-3.5 h-3.5" />
                Area-Wise Summary
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#071B36] mt-0.5">
                Accident Records
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Tap any Chennai area card to rotate 180&deg; and view basic accident details.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {areaCardsData.map((area) => (
              <FlipCard
                key={`acc-${area.key}`}
                accent="navy"
                isFlipped={Boolean(flippedAccidents[area.key])}
                onToggle={() => toggleAccidentFlip(area.key)}
                frontTitle={area.label}
                frontSubtitle="Tap to reveal summary"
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
        </div>

        {/* RIGHT SECTION: POLICE STATION DETAILS */}
        <div className="bg-white/80 rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D9488]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Jurisdiction &amp; Contacts
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#071B36] mt-0.5">
                Police Station Details
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Tap any area card to rotate 180&deg; and reveal ward, police station, and contact info.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {areaCardsData.map((area) => (
              <FlipCard
                key={`ps-${area.key}`}
                accent="teal"
                isFlipped={Boolean(flippedStations[area.key])}
                onToggle={() => toggleStationFlip(area.key)}
                frontTitle={area.label}
                frontSubtitle="Tap for station & ward"
                backContent={
                  <>
                    <div className="flex items-center justify-between border-b border-white/15 pb-1.5">
                      <span className="font-display font-bold text-sm text-white truncate">
                        {area.label}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/15 text-[10px] font-bold text-teal-200 shrink-0">
                        {area.wardNumber}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-[11px] my-auto py-1.5 leading-snug">
                      <div>
                        <span className="text-slate-300 text-[10px] uppercase block">Police Station</span>
                        <p className="font-semibold text-white line-clamp-2">{area.policeStationName}</p>
                      </div>
                      <div>
                        <span className="text-slate-300 text-[10px] uppercase block">Police Zone</span>
                        <p className="text-teal-200 font-medium truncate">{area.policeZone}</p>
                      </div>
                      <div>
                        <span className="text-slate-300 text-[10px] uppercase block">Address</span>
                        <p className="text-slate-200 line-clamp-2">{area.address}</p>
                      </div>
                    </div>

                    <div className="pt-1.5 border-t border-white/15 flex items-center justify-between gap-2 text-[11px]">
                      <a
                        href={area.telHref}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold transition"
                      >
                        <Phone className="w-3 h-3 text-teal-300" />
                        {area.contactNumber}
                      </a>
                      <span className="text-[10px] text-teal-200 font-semibold">Flip &crarr;</span>
                    </div>
                  </>
                }
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
