import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Search, Star } from 'lucide-react';
import { ADMIN_DISTRICTS, getDistrictById } from '../../data/tamilNaduHierarchy';
import { usePublicData } from '../../context/PublicDataContext';
import { useLanguage } from '../../context/LanguageContext';

export default function DistrictsDirectoryPage() {
  const { records, recentDistricts, favDistricts, toggleFavouriteDistrict } = usePublicData();
  const { getLocalizedDistrictName } = useLanguage();
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState('ALL');

  const statsMap = useMemo(() => {
    const m = new Map();
    ADMIN_DISTRICTS.forEach((d) => m.set(d.id, { accidents: 0, fatalities: 0, injuries: 0 }));
    records.forEach((r) => {
      const e = m.get(r.adminDistrictId);
      if (e) {
        e.accidents += 1;
        e.fatalities += r.fatalityCount || 0;
        e.injuries += r.injuredCount || 0;
      }
    });
    return m;
  }, [records]);

  const filtered = ADMIN_DISTRICTS.filter((d) => {
    if (region !== 'ALL' && !d.region.includes(region)) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        d.name.toLowerCase().includes(q) ||
        getLocalizedDistrictName(d.id, d.name).toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">
          All 38 Administrative Districts — Tamil Nadu
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Browse district statistics, save favourite districts locally, or revisit recently inspected districts.
        </p>
      </div>

      {/* Saved Favourites & Recently Viewed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5 mb-3">
            <Star className="w-4 h-4 text-[#EA8A15]" />
            Saved Favourite Districts (Local Browser Storage)
          </p>
          <div className="flex flex-wrap gap-2">
            {favDistricts.length === 0 ? (
              <span className="text-xs text-slate-400">Click the star on any district card to save it here.</span>
            ) : (
              favDistricts.map((id) => {
                const d = getDistrictById(id);
                if (!d) return null;
                return (
                  <Link
                    key={id}
                    to={`/district/${d.slug}`}
                    className="px-3 py-1.5 rounded-lg bg-[#eef3fa] text-[#071B36] hover:bg-[#2563EB] hover:text-white text-xs font-semibold transition"
                  >
                    {getLocalizedDistrictName(d.id, d.name)}
                  </Link>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5 mb-3">
            <Clock className="w-4 h-4 text-[#0D9488]" />
            Recently Viewed Districts
          </p>
          <div className="flex flex-wrap gap-2">
            {recentDistricts.length === 0 ? (
              <span className="text-xs text-slate-400">Open any district page to track recent views here.</span>
            ) : (
              recentDistricts.map((id) => {
                const d = getDistrictById(id);
                if (!d) return null;
                return (
                  <Link
                    key={id}
                    to={`/district/${d.slug}`}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-[#14213D] hover:bg-[#071B36] hover:text-white text-xs font-semibold transition"
                  >
                    {getLocalizedDistrictName(d.id, d.name)}
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by district name..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#2563EB]"
          />
        </div>
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white outline-none focus:border-[#2563EB]"
        >
          <option value="ALL">All Regions</option>
          <option value="North">North</option>
          <option value="Central">Central</option>
          <option value="West">West</option>
          <option value="South">South</option>
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map((d) => {
          const st = statsMap.get(d.id) || { accidents: 0, fatalities: 0, injuries: 0 };
          const isFav = favDistricts.includes(d.id);
          return (
            <div
              key={d.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#2563EB] transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#64748B]">
                    #{d.number} &bull; {d.region}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFavouriteDistrict(d.id)}
                    className={`p-1 rounded-md ${isFav ? 'text-[#EA8A15]' : 'text-slate-300 hover:text-slate-500'}`}
                    aria-label={`Save ${d.name} to favourites`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </div>
                <Link to={`/district/${d.slug}`} className="block mt-1">
                  <h2 className="font-display font-bold text-lg text-[#071B36] hover:text-[#2563EB]">
                    {getLocalizedDistrictName(d.id, d.name)}
                  </h2>
                </Link>
                <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3" /> HQ: {d.headquarters}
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
                to={`/district/${d.slug}`}
                className="mt-4 inline-flex items-center justify-center w-full py-2 rounded-lg bg-[#eef3fa] hover:bg-[#2563EB] text-[#2563EB] hover:text-white text-xs font-semibold transition"
              >
                Open {d.name} Dashboard &rarr;
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
