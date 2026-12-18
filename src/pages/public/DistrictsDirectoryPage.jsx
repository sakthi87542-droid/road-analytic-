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
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">
            Chennai Traffic Areas &amp; Zones (10 Key Corridors)
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Browse area-level Chennai road safety statistics, save favourite areas locally, or open the full Chennai District overview.
          </p>
        </div>
        <Link
          to="/police/areas/chennai"
          className="px-4 py-2 rounded-xl bg-[#071B36] hover:bg-[#123B70] text-white text-xs sm:text-sm font-semibold"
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
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5 mb-3">
            <Star className="w-4 h-4 text-[#EA8A15]" />
            Saved Favourite Chennai Areas
          </p>
          <div className="flex flex-wrap gap-2">
            {favDistricts.length === 0 ? (
              <span className="text-xs text-slate-400">Click the star on any area card to save it here.</span>
            ) : (
              favDistricts.map((slugOrId) => {
                const area = CHENNAI_GENERAL_AREAS.find((a) => a.id === slugOrId || a.slug === slugOrId);
                if (!area) return null;
                return (
                  <Link
                    key={area.id}
                    to={`/police/areas/${area.slug}`}
                    className="px-3 py-1.5 rounded-lg bg-[#eef3fa] text-[#071B36] hover:bg-[#2563EB] hover:text-white text-xs font-semibold transition"
                  >
                    {getLocalizedDistrictName(area.id, area.name)}
                  </Link>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5 mb-3">
            <Clock className="w-4 h-4 text-[#0D9488]" />
            Recently Viewed Areas
          </p>
          <div className="flex flex-wrap gap-2">
            {recentDistricts.length === 0 ? (
              <span className="text-xs text-slate-400">Open any Chennai area page to track recent views here.</span>
            ) : (
              recentDistricts.map((slugOrId) => {
                const area = getChennaiAreaBySlug(slugOrId) || CHENNAI_GENERAL_AREAS.find((a) => a.id === slugOrId);
                if (!area) return null;
                return (
                  <Link
                    key={area.id}
                    to={`/police/areas/${area.slug}`}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-[#14213D] hover:bg-[#071B36] hover:text-white text-xs font-semibold transition"
                  >
                    {getLocalizedDistrictName(area.id, area.name)}
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Chennai area or arterial road..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#2563EB]"
          />
        </div>
        <select value={zone} onChange={(e) => setZone(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
          <option value="ALL">All Chennai Zones</option>
          {zones.map((z) => <option key={z} value={z}>{z}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map((a) => {
          const st = statsMap.get(a.name) || { accidents: 0, fatalities: 0, injuries: 0 };
          const isFav = favDistricts.includes(a.id);
          return (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#2563EB] transition flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#64748B]">#{a.number} &bull; {a.zone}</span>
                  <button
                    type="button"
                    onClick={() => toggleFavouriteDistrict(a.id)}
                    className={`p-1 rounded-md ${isFav ? 'text-[#EA8A15]' : 'text-slate-300 hover:text-slate-500'}`}
                    aria-label={`Save ${a.name} to favourites`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </div>
                <Link to={`/police/areas/${a.slug}`} className="block mt-1">
                  <h2 className="font-display font-bold text-lg text-[#071B36] hover:text-[#2563EB]">
                    {getLocalizedDistrictName(a.id, a.name)}
                  </h2>
                </Link>
                <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3" /> {a.road}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-[#F4F7FB] rounded-xl p-2.5">
                  <div>
                    <span className="block text-[10px] text-[#64748B]">Accidents</span>
                    <span className="font-bold text-sm text-[#071B36]">{st.accidents}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#64748B]">Fatal</span>
                    <span className="font-bold text-sm text-[#DC2626]">{st.fatalities}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#64748B]">Injured</span>
                    <span className="font-bold text-sm text-[#EA8A15]">{st.injuries}</span>
                  </div>
                </div>
              </div>

              <Link
                to={`/police/areas/${a.slug}`}
                className="mt-4 inline-flex items-center justify-center w-full py-2 rounded-lg bg-[#eef3fa] hover:bg-[#2563EB] text-[#2563EB] hover:text-white text-xs font-semibold transition"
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
