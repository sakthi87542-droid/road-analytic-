import React, { useState } from 'react';
import { Phone, ShieldCheck } from 'lucide-react';
import { CHENNAI_FLASHCARD_LOCATIONS } from '../../data/chennaiFlashcardsData';
import FlipCard from '../../components/public/FlipCard';

export default function PublicPoliceStationsPage({
  sectionId = 'police-station-details',
  embedded = false,
}) {
  const [flippedStations, setFlippedStations] = useState({});

  function toggleCard(key) {
    setFlippedStations((prev) => ({ ...prev, [key]: !prev[key] }));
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
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101C18] text-[#00C99A] text-[11px] font-bold uppercase tracking-wider border border-[#263D34]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Jurisdiction &amp; Contacts
          </span>
          <HeadingTag className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-[#F5F7F6]">
            Police Station Details — Chennai Areas
          </HeadingTag>
          <p className="text-sm text-[#A5B5AE] mt-1">
            Tap any Chennai area card to rotate 180&deg; and reveal the Corporation Ward Number, Police Station Name, Police Zone, Official Contact Number, and Address.
          </p>
        </div>

        <span className="px-3 py-1.5 rounded-full bg-[#101C18] text-[#A6FFE0] border border-[#263D34] text-xs font-semibold">
          Greater Chennai &amp; Metro Police Units
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {CHENNAI_FLASHCARD_LOCATIONS.map((area) => (
          <FlipCard
            key={area.key}
            accent="teal"
            isFlipped={Boolean(flippedStations[area.key])}
            onToggle={() => toggleCard(area.key)}
            frontTitle={area.label}
            backContent={
              <>
                <div className="flex items-center justify-between border-b border-[#263D34] pb-1.5">
                  <span className="font-display font-bold text-sm text-[#F5F7F6] truncate">
                    {area.label}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#00C99A]/15 border border-[#00C99A]/35 text-[10px] font-bold text-[#A6FFE0] shrink-0">
                    {area.wardNumber}
                  </span>
                </div>

                <div className="space-y-1.5 text-[11px] my-auto py-1.5 leading-snug">
                  <div>
                    <span className="text-[#A5B5AE] text-[10px] uppercase block">Police Station</span>
                    <p className="font-semibold text-[#F5F7F6] line-clamp-2">{area.policeStationName}</p>
                  </div>
                  <div>
                    <span className="text-[#A5B5AE] text-[10px] uppercase block">Police Zone</span>
                    <p className="text-[#00C99A] font-medium truncate">{area.policeZone}</p>
                  </div>
                  <div>
                    <span className="text-[#A5B5AE] text-[10px] uppercase block">Address</span>
                    <p className="text-[#A5B5AE] line-clamp-2">{area.address}</p>
                  </div>
                </div>

                <div className="pt-1.5 border-t border-[#263D34] flex items-center justify-between gap-2 text-[11px]">
                  <a
                    href={area.telHref}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#050B09]/80 border border-[#263D34] hover:border-[#00C99A] text-[#A6FFE0] font-semibold transition"
                  >
                    <Phone className="w-3 h-3 text-[#00C99A]" />
                    {area.contactNumber}
                  </a>
                  <span className="text-[10px] text-[#A6FFE0] font-semibold">Flip &crarr;</span>
                </div>
              </>
            }
          />
        ))}
      </div>
    </section>
  );
}
