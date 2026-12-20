import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Phone, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import { CHENNAI_FLASHCARD_LOCATIONS } from '../../data/chennaiFlashcardsData';
import FlipCard from '../../components/public/FlipCard';

export default function PublicPoliceStationsPage() {
  const [flippedStations, setFlippedStations] = useState({});
  const [search, setSearch] = useState('');

  const filteredAreas = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return CHENNAI_FLASHCARD_LOCATIONS;
    return CHENNAI_FLASHCARD_LOCATIONS.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.policeStationName.toLowerCase().includes(q) ||
        a.wardNumber.toLowerCase().includes(q) ||
        a.policeZone.toLowerCase().includes(q)
    );
  }, [search]);

  function toggleCard(key) {
    setFlippedStations((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const anyFlipped = Object.values(flippedStations).some(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-[#0D9488] text-[11px] font-bold uppercase tracking-wider border border-teal-200/70">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Jurisdiction &amp; Contacts
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-[#071B36]">
            Police Station Details — Chennai Areas
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Tap any Chennai area card to rotate 180&deg; and reveal the Corporation Ward Number, Police Station Name, Police Zone, Official Contact Number, and Address.
          </p>
        </div>

        <span className="px-3 py-1.5 rounded-full bg-[#eef3fa] text-[#123B70] border border-slate-200 text-xs font-semibold">
          Greater Chennai &amp; Metro Police Units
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
            placeholder="Search area, ward number, or police station..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm outline-none focus:border-[#0D9488]"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const all = {};
              filteredAreas.forEach((a) => { all[a.key] = true; });
              setFlippedStations(all);
            }}
            className="px-3 py-2 rounded-xl bg-[#071B36] hover:bg-[#123B70] text-white text-xs font-semibold transition"
          >
            Reveal All Cards
          </button>
          {anyFlipped && (
            <button
              type="button"
              onClick={() => setFlippedStations({})}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#14213D]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Flip
            </button>
          )}
        </div>
      </div>

      {filteredAreas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-[#64748B]">
          No police station records match "{search}".
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredAreas.map((area, idx) => (
            <FlipCard
              key={area.key}
              index={idx}
              accent="teal"
              isFlipped={Boolean(flippedStations[area.key])}
              onToggle={() => toggleCard(area.key)}
              frontTitle={area.label}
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
      )}
    </div>
  );
}
