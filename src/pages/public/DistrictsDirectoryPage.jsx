import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Search, Star } from 'lucide-react';
import { CHENNAI_GENERAL_AREAS, getChennaiAreaBySlug, getDistrictById } from '../../data/tamilNaduHierarchy';
import { usePublicData } from '../../context/PublicDataContext';
import { useLanguage } from '../../context/LanguageContext';
import DistrictLeafletMap from '../../components/maps/DistrictLeafletMap';

export default function DistrictsDirectoryPage() {
  const { records, recentDistricts, favDistricts, toggleFavouriteDistrict } = usePublicData();
  const { getLocalizedDistrictName } = useLanguage();
  const [search, setSearch] = useState('');
  const [zone, setZone] = useState('ALL');

  const statsMap = useMemo(() => {
    const m = new Map();
    CHENNAI_GENERAL_AREAS.forEach((a) => m.set(a.name, { accidents: 0, fatalities: 0, injuries: 0 }));
    records.forEach((r) => {
      const e = m.get(r.generalLocation);
      if (e) {
        e.accidents += 1;
        e.fatalities += r.fatalityCount || 0;
        e.injuries += r.injuredCount || 0;
      }
    });
    return m;
  }, [records]);

  const zones = Array.from(new Set(CHENNAI_GENERAL_AREAS.map((a) => a.zone)));

  const filtered = CHENNAI_GENERAL_AREAS.filter((a) => {
    if (zone !== 'ALL' && a.zone !== zone) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        a.name.toLowerCase().includes(q) ||
        a.road.toLowerCase().includes(q) ||
        getLocalizedDistrictName(a.id, a.name).toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F5F7F6]">
            Chennai Traffic Areas &amp; Zones (10 Key Corridors)
          </h1>
          <p className="text-sm text-[#A5B5AE] mt-1">
            Browse area-level Chennai road safety statistics, save favourite areas locally, or open the full Chennai District overview.
          </p>
        </div>
        <Link
          to="/police/areas/chennai"
          className="px-4 py-2 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs sm:text-sm font-bold transition"
        >
          Full Chennai Overview &rarr;
        </Link>
      </div>

      {/* High-Traffic Corridors & Area Map */}
      <DistrictLeafletMap
        district={getDistrictById('dist-chennai')}
        records={records}
        showHighTrafficDefault={false}
      />

      {/* Saved Favourites & Recently Viewed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-4 shadow-lg">
          <p className="text-xs font-bold uppercase tracking-wider text-[#A5B5AE] flex items-center gap-1.5 mb-3">
            <Star className="w-4 h-4 text-[#FBBF24]" />
            Saved Favourite Chennai Areas
          </p>
          <div className="flex flex-wrap gap-2">
            {favDistricts.length === 0 ? (
              <span className="text-xs text-[#A5B5AE]/70">Click the star on any area card to save it here.</span>
            ) : (
              favDistricts.map((slugOrId) => {
                const area = CHENNAI_GENERAL_AREAS.find((a) => a.id === slugOrId || a.slug === slugOrId);
                if (!area) return null;
                return (
                  <Link
                    key={area.id}
                    to={`/police/areas/${area.slug}`}
                    className="px-3 py-1.5 rounded-lg bg-[#0B1713] border border-[#263D34] text-[#A6FFE0] hover:bg-[#00C99A] hover:text-[#050B09] text-xs font-semibold transition"
                  >
                    {getLocalizedDistrictName(area.id, area.name)}
                  </Link>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-4 shadow-lg">
          <p className="text-xs font-bold uppercase tracking-wider text-[#A5B5AE] flex items-center gap-1.5 mb-3">
            <Clock className="w-4 h-4 text-[#00C99A]" />
            Recently Viewed Areas
          </p>
          <div className="flex flex-wrap gap-2">
            {recentDistricts.length === 0 ? (
              <span className="text-xs text-[#A5B5AE]/70">Open any Chennai area page to track recent views here.</span>
            ) : (
              recentDistricts.map((slugOrId) => {
                const area = getChennaiAreaBySlug(slugOrId) || CHENNAI_GENERAL_AREAS.find((a) => a.id === slugOrId);
                if (!area) return null;
                return (
                  <Link
                    key={area.id}
                    to={`/police/areas/${area.slug}`}
                    className="px-3 py-1.5 rounded-lg bg-[#0B1713] border border-[#263D34] text-[#F5F7F6] hover:bg-[#00C99A] hover:text-[#050B09] text-xs font-semibold transition"
                  >
                    {getLocalizedDistrictName(area.id, area.name)}
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-4 flex flex-wrap gap-3 items-center shadow-lg">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#A5B5AE] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Chennai area or arterial road..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] placeholder-[#A5B5AE]/60 text-sm outline-none focus:border-[#00C99A]"
          />
        </div>
        <select value={zone} onChange={(e) => setZone(e.target.value)} className="rounded-lg border border-[#263D34] px-3 py-2 text-sm bg-[#0B1713] text-[#F5F7F6] outline-none focus:border-[#00C99A]">
          <option value="ALL">All Chennai Zones</option>
          {zones.map((z) => <option key={z} value={z}>{z}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map((a) => {
          const st = statsMap.get(a.name) || { accidents: 0, fatalities: 0, injuries: 0 };
          const isFav = favDistricts.includes(a.id);
          return (
            <div key={a.id} className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-lg hover:border-[#00C99A]/70 transition flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#A5B5AE]">#{a.number} &bull; {a.zone}</span>
                  <button
                    type="button"
                    onClick={() => toggleFavouriteDistrict(a.id)}
                    className={`p-1 rounded-md ${isFav ? 'text-[#FBBF24]' : 'text-[#263D34] hover:text-[#A5B5AE]'}`}
                    aria-label={`Save ${a.name} to favourites`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </div>
                <Link to={`/police/areas/${a.slug}`} className="block mt-1">
                  <h2 className="font-display font-bold text-lg text-[#F5F7F6] hover:text-[#A6FFE0]">
                    {getLocalizedDistrictName(a.id, a.name)}
                  </h2>
                </Link>
                <p className="text-xs text-[#A5B5AE] flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-[#00C99A]" /> {a.road}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-[#0B1713] border border-[#263D34] rounded-xl p-2.5">
                  <div>
                    <span className="block text-[10px] text-[#A5B5AE]">Accidents</span>
                    <span className="font-bold text-sm text-[#00C99A]">{st.accidents}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#A5B5AE]">Fatal</span>
                    <span className="font-bold text-sm text-[#F87171]">{st.fatalities}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#A5B5AE]">Injured</span>
                    <span className="font-bold text-sm text-[#FBBF24]">{st.injuries}</span>
                  </div>
                </div>
              </div>

              <Link
                to={`/police/areas/${a.slug}`}
                className="mt-4 inline-flex items-center justify-center w-full py-2 rounded-lg bg-[#0B1713] border border-[#263D34] hover:bg-[#00C99A] text-[#A6FFE0] hover:text-[#050B09] text-xs font-semibold transition"
              >
                Open {a.name} View &rarr;
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
