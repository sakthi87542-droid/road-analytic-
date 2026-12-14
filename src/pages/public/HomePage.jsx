import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CarFront,
  ChevronRight,
  CloudRain,
  Eye,
  HeartPulse,
  LayoutGrid,
  List,
  Map as MapIcon,
  MapPin,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Smartphone,
  TrendingDown,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { ADMIN_DISTRICTS, POLICE_STATIONS, getDistrictName } from '../../data/tamilNaduHierarchy';
import { SEVERITY_LEVELS, VEHICLE_CATEGORIES } from '../../data/demoDataset';
import { useLanguage } from '../../context/LanguageContext';
import { usePublicData } from '../../context/PublicDataContext';
import AnimatedCounter from '../../components/common/AnimatedCounter';
import TamilNaduVectorMap from '../../components/maps/TamilNaduVectorMap';
import { StateAnalyticsPreviewGrid } from '../../components/public/PublicCharts';

export default function HomePage() {
  const navigate = useNavigate();
  const { t, getLocalizedDistrictName } = useLanguage();
  const { records, loading } = usePublicData();

  // Hero autocomplete
  const [heroQuery, setHeroQuery] = useState('');
  const [heroDropdownOpen, setHeroDropdownOpen] = useState(false);

  // Explore 38 Districts filters & view mode
  const [viewMode, setViewMode] = useState('cards'); // 'map' | 'cards' | 'list'
  const [distSearch, setDistSearch] = useState('');
  const [distSort, setDistSort] = useState('highest_acc');
  const [distYear, setDistYear] = useState('ALL');
  const [distMonth, setDistMonth] = useState('ALL');

  // Recent Published Records filters
  const [recSearch, setRecSearch] = useState('');
  const [recDistrict, setRecDistrict] = useState('ALL');
  const [recVehicle, setRecVehicle] = useState('ALL');
  const [recSeverity, setRecSeverity] = useState('ALL');
  const [recDate, setRecDate] = useState('');
  const [recPage, setRecPage] = useState(1);

  const heroMatches = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (!q) return ADMIN_DISTRICTS.slice(0, 8);
    return ADMIN_DISTRICTS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        getLocalizedDistrictName(d.id, d.name).toLowerCase().includes(q)
    );
  }, [heroQuery, getLocalizedDistrictName]);

  // Period-filtered records for Explore Your District & Map
  const exploreRecords = useMemo(() => {
    return records.filter((r) => {
      if (distYear !== 'ALL' && !r.accidentDate.startsWith(distYear)) return false;
      if (distMonth !== 'ALL' && r.accidentDate.slice(5, 7) !== distMonth) return false;
      return true;
    });
  }, [records, distYear, distMonth]);

  // Compute synchronized district statistics map from the same dataset
  const districtStatsMap = useMemo(() => {
    const map = new Map();
    ADMIN_DISTRICTS.forEach((d) => {
      map.set(d.id, { accidents: 0, fatalities: 0, injuries: 0, recent2026: 0, prev2025: 0 });
    });
    exploreRecords.forEach((r) => {
      const entry = map.get(r.adminDistrictId);
      if (!entry) return;
      entry.accidents += 1;
      entry.fatalities += r.fatalityCount || 0;
      entry.injuries += r.injuredCount || 0;
      if (r.accidentDate.startsWith('2026')) entry.recent2026 += 1;
      if (r.accidentDate.startsWith('2025')) entry.prev2025 += 1;
    });
    return map;
  }, [exploreRecords]);

  // State KPI totals + comparison with previous equivalent period (2026 vs 2025)
  const stateKpis = useMemo(() => {
    const totalAcc = records.length;
    const totalFat = records.reduce((s, r) => s + (r.fatalityCount || 0), 0);
    const totalInj = records.reduce((s, r) => s + (r.injuredCount || 0), 0);

    const acc2026 = records.filter((r) => r.accidentDate.startsWith('2026')).length;
    const acc2025 = records.filter((r) => r.accidentDate.startsWith('2025')).length;
    const fat2026 = records.filter((r) => r.accidentDate.startsWith('2026')).reduce((s, r) => s + (r.fatalityCount || 0), 0);
    const fat2025 = records.filter((r) => r.accidentDate.startsWith('2025')).reduce((s, r) => s + (r.fatalityCount || 0), 0);
    const inj2026 = records.filter((r) => r.accidentDate.startsWith('2026')).reduce((s, r) => s + (r.injuredCount || 0), 0);
    const inj2025 = records.filter((r) => r.accidentDate.startsWith('2025')).reduce((s, r) => s + (r.injuredCount || 0), 0);

    const pctDiff = (cur, prev) => (prev > 0 ? Number((((cur - prev) / prev) * 100).toFixed(1)) : 0);

    return {
      totalAcc,
      totalFat,
      totalInj,
      accDelta: pctDiff(acc2026, acc2025),
      fatDelta: pctDiff(fat2026, fat2025),
      injDelta: pctDiff(inj2026, inj2025),
    };
  }, [records]);

  const sortedDistricts = useMemo(() => {
    const q = distSearch.trim().toLowerCase();
    const list = ADMIN_DISTRICTS.filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        getLocalizedDistrictName(d.id, d.name).toLowerCase().includes(q)
    ).map((d) => {
      const s = districtStatsMap.get(d.id) || { accidents: 0, fatalities: 0, injuries: 0, recent2026: 0, prev2025: 0 };
      const delta = s.prev2025 > 0 ? Number((((s.recent2026 - s.prev2025) / s.prev2025) * 100).toFixed(1)) : 0;
      return { ...d, ...s, delta };
    });

    if (distSort === 'alpha') return list.sort((a, b) => a.name.localeCompare(b.name));
    if (distSort === 'lowest_acc') return list.sort((a, b) => a.accidents - b.accidents);
    if (distSort === 'highest_fat') return list.sort((a, b) => b.fatalities - a.fatalities);
    return list.sort((a, b) => b.accidents - a.accidents);
  }, [distSearch, distSort, districtStatsMap, getLocalizedDistrictName]);

  const filteredPublicRecords = useMemo(() => {
    const q = recSearch.trim().toLowerCase();
    return records.filter((r) => {
      if (recDistrict !== 'ALL' && r.adminDistrictId !== recDistrict) return false;
      if (recVehicle !== 'ALL' && !(r.vehicleCategories || []).includes(recVehicle)) return false;
      if (recSeverity !== 'ALL' && r.severity !== recSeverity) return false;
      if (recDate && r.accidentDate !== recDate) return false;
      if (q) {
        const hay = `${r.publicId} ${r.generalLocation} ${r.accidentType} ${r.vehicleCategory} ${getDistrictName(
          r.adminDistrictId
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, recSearch, recDistrict, recVehicle, recSeverity, recDate]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filteredPublicRecords.length / pageSize));
  const safePage = Math.min(recPage, totalPages);
  const visibleRecords = filteredPublicRecords.slice((safePage - 1) * pageSize, safePage * pageSize);

  function handleExploreMyDistrict() {
    const exact = heroMatches[0] || ADMIN_DISTRICTS.find((d) => d.id === 'dist-chennai');
    if (exact) navigate(`/district/${exact.slug}`);
  }

  return (
    <div>
      {/* C. HERO SECTION */}
      <section className="relative bg-[#071B36] text-white overflow-hidden">
        {/* Subtle Road Network & Grid SVG Pattern */}
        <svg
          className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <pattern id="roadGrid" width="80" height="80" patternUnits="userSpaceOnUse">
              <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#60A5FA" strokeWidth="0.6" />
              <circle cx="0" cy="0" r="2" fill="#0D9488" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#roadGrid)" />
        </svg>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
          {/* LEFT SIDE */}
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-teal-300 text-xs font-bold tracking-wider uppercase">
              <ShieldCheck className="w-4 h-4" />
              {t.hero.eyebrow}
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold leading-tight tracking-tight">
              {t.hero.titleBefore}
              <span className="text-[#38BDF8]">{t.hero.titleHighlight}</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
              {t.hero.subtitle}
            </p>

            {/* District Autocomplete Search Box */}
            <div className="relative max-w-xl">
              <div className="flex items-center bg-white rounded-xl p-1.5 shadow-xl border border-white/20">
                <Search className="w-5 h-5 text-slate-400 ml-3 shrink-0" />
                <input
                  type="text"
                  value={heroQuery}
                  onFocus={() => setHeroDropdownOpen(true)}
                  onChange={(e) => {
                    setHeroQuery(e.target.value);
                    setHeroDropdownOpen(true);
                  }}
                  placeholder={t.hero.searchPlaceholder}
                  aria-label="Search Tamil Nadu district"
                  className="w-full px-3 py-2.5 text-sm text-[#14213D] placeholder-slate-400 bg-transparent outline-none"
                />
                <button
                  type="button"
                  onClick={handleExploreMyDistrict}
                  className="px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition"
                >
                  Go
                </button>
              </div>

              {heroDropdownOpen && heroMatches.length > 0 && (
                <div className="absolute z-30 mt-2 w-full bg-white rounded-xl shadow-2xl border border-slate-200 max-h-64 overflow-y-auto divide-y divide-slate-100 text-[#14213D]">
                  {heroMatches.map((d) => {
                    const st = districtStatsMap.get(d.id) || { accidents: 0 };
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setHeroDropdownOpen(false);
                          navigate(`/district/${d.slug}`);
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-[#eef3fa] flex items-center justify-between text-xs sm:text-sm"
                      >
                        <span className="font-semibold flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
                          {getLocalizedDistrictName(d.id, d.name)}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          {st.accidents.toLocaleString('en-IN')} {t.explore.accidentsLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Two Prominent Buttons */}
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={handleExploreMyDistrict}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white text-sm font-semibold shadow-md transition"
              >
                <MapPin className="w-4 h-4" />
                {t.hero.exploreBtn}
              </button>
              <Link
                to="/analytics"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold transition"
              >
                {t.hero.analyticsBtn}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* RIGHT SIDE: Interactive 38-District Vector Map */}
          <div className="lg:col-span-6">
            <TamilNaduVectorMap districtStatsMap={districtStatsMap} />
          </div>
        </div>
      </section>

      {/* D. LIVE-STYLE STATE STATISTICS (4 Animated KPI Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-7 relative z-20">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                title: t.stats.totalAccidents,
                value: stateKpis.totalAcc,
                desc: t.stats.accidentsDesc,
                delta: stateKpis.accDelta,
                icon: Activity,
                iconBg: 'bg-blue-50 text-[#2563EB]',
                range: 'Jan 2023 – Dec 2026 (Fictional)',
              },
              {
                title: t.stats.totalFatalities,
                value: stateKpis.totalFat,
                desc: t.stats.fatalitiesDesc,
                delta: stateKpis.fatDelta,
                icon: Skull,
                iconBg: 'bg-red-50 text-[#DC2626]',
                range: 'Jan 2023 – Dec 2026 (Fictional)',
              },
              {
                title: t.stats.totalInjured,
                value: stateKpis.totalInj,
                desc: t.stats.injuredDesc,
                delta: stateKpis.injDelta,
                icon: HeartPulse,
                iconBg: 'bg-amber-50 text-[#EA8A15]',
                range: 'Jan 2023 – Dec 2026 (Fictional)',
              },
              {
                title: t.stats.districtsCovered,
                value: ADMIN_DISTRICTS.length,
                desc: t.stats.districtsDesc,
                delta: null,
                icon: MapPin,
                iconBg: 'bg-teal-50 text-[#0D9488]',
                range: `${POLICE_STATIONS.length} Sample Police Stations`,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">{card.title}</p>
                    <div className={`p-2 rounded-xl ${card.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="mt-2 text-3xl font-display font-extrabold text-[#071B36]">
                    <AnimatedCounter value={card.value} />
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">{card.desc}</p>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{card.range}</span>
                    {card.delta !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-semibold ${
                          card.delta > 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'
                        }`}
                      >
                        {card.delta > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {card.delta > 0 ? `+${card.delta}%` : `${card.delta}%`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* E. EXPLORE ALL 38 DISTRICTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">
              {t.explore.heading}
            </h2>
            <p className="text-sm text-[#64748B] mt-1">{t.explore.subtitle}</p>
          </div>

          {/* 3 Viewing Modes */}
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
            {[
              { id: 'cards', label: t.explore.cardView, icon: LayoutGrid },
              { id: 'list', label: t.explore.listView, icon: List },
              { id: 'map', label: t.explore.mapView, icon: MapIcon },
            ].map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    viewMode === mode.id
                      ? 'bg-[#071B36] text-white'
                      : 'text-[#14213D] hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search, Sort, Year & Month Controls */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={distSearch}
              onChange={(e) => setDistSearch(e.target.value)}
              placeholder={t.explore.searchDistrict}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm outline-none focus:border-[#2563EB]"
            />
          </div>

          <select
            value={distSort}
            onChange={(e) => setDistSort(e.target.value)}
            aria-label="Sort districts"
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white outline-none focus:border-[#2563EB]"
          >
            <option value="highest_acc">{t.explore.sortHighestAcc}</option>
            <option value="lowest_acc">{t.explore.sortLowestAcc}</option>
            <option value="highest_fat">{t.explore.sortHighestFat}</option>
            <option value="alpha">{t.explore.sortAlpha}</option>
          </select>

          <select
            value={distYear}
            onChange={(e) => setDistYear(e.target.value)}
            aria-label="Filter year"
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white outline-none focus:border-[#2563EB]"
          >
            <option value="ALL">{t.explore.allYears} (2023–2026)</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
            <option value="2023">2023</option>
          </select>

          <select
            value={distMonth}
            onChange={(e) => setDistMonth(e.target.value)}
            aria-label="Filter month"
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white outline-none focus:border-[#2563EB]"
          >
            <option value="ALL">{t.explore.allMonths}</option>
            {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((m) => (
              <option key={m} value={m}>
                {new Date(2026, Number(m) - 1, 1).toLocaleString('en-US', { month: 'long' })}
              </option>
            ))}
          </select>
        </div>

        {/* Viewing Mode Content */}
        {viewMode === 'map' && (
          <div className="bg-[#071B36] rounded-2xl p-6">
            <TamilNaduVectorMap districtStatsMap={districtStatsMap} heightClass="h-[520px]" />
          </div>
        )}

        {viewMode === 'cards' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {sortedDistricts.map((d) => (
              <Link
                key={d.id}
                to={`/district/${d.slug}`}
                className="group bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:shadow-md hover:border-[#2563EB] transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#64748B]">#{d.number} &bull; {d.code}</span>
                    <MapPin className="w-4 h-4 text-[#0D9488] group-hover:text-[#2563EB] transition" />
                  </div>
                  <h3 className="mt-1 font-display font-bold text-base text-[#071B36] group-hover:text-[#2563EB] transition">
                    {getLocalizedDistrictName(d.id, d.name)}
                  </h3>

                  <p className="mt-3 text-xl font-display font-extrabold text-[#123B70]">
                    {d.accidents.toLocaleString('en-IN')}{' '}
                    <span className="text-xs font-medium text-[#64748B]">{t.explore.accidentsLabel}</span>
                  </p>

                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-[#DC2626] font-semibold">
                      {d.fatalities.toLocaleString('en-IN')} {t.explore.fatalitiesLabel}
                    </span>
                    <span className="text-[#EA8A15] font-semibold">
                      {d.injuries.toLocaleString('en-IN')} {t.explore.injuriesLabel}
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className={`font-semibold ${d.delta > 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>
                    {d.delta > 0 ? `+${d.delta}%` : `${d.delta}%`} YoY
                  </span>
                  <span className="font-semibold text-[#2563EB] group-hover:translate-x-0.5 transition">
                    {t.explore.viewDistrict}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {viewMode === 'list' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase text-xs">
                <tr>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">District</th>
                  <th className="py-3 px-4">Region</th>
                  <th className="py-3 px-4">{t.explore.accidentsLabel}</th>
                  <th className="py-3 px-4">{t.explore.fatalitiesLabel}</th>
                  <th className="py-3 px-4">{t.explore.injuriesLabel}</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedDistricts.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => navigate(`/district/${d.slug}`)}
                    className="hover:bg-[#eef3fa] cursor-pointer transition"
                  >
                    <td className="py-2.5 px-4 text-[#64748B]">{d.number}</td>
                    <td className="py-2.5 px-4 font-bold text-[#071B36]">
                      {getLocalizedDistrictName(d.id, d.name)}
                    </td>
                    <td className="py-2.5 px-4 text-[#64748B]">{d.region}</td>
                    <td className="py-2.5 px-4 font-bold">{d.accidents.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-4 font-semibold text-[#DC2626]">{d.fatalities.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-4 font-semibold text-[#EA8A15]">{d.injuries.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-[#2563EB]">
                      {t.explore.viewDistrict}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* F. STATE ACCIDENT ANALYTICS PREVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">
              {t.analyticsSection.heading}
            </h2>
            <p className="text-sm text-[#64748B] mt-1">{t.analyticsSection.subtitle}</p>
          </div>
          <Link
            to="/analytics"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#071B36] hover:bg-[#123B70] text-white text-xs sm:text-sm font-semibold transition"
          >
            {t.analyticsSection.exploreAll}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <StateAnalyticsPreviewGrid records={records} />
      </section>

      {/* G. RECENTLY PUBLISHED ACCIDENT INFORMATION (Read-only, Privacy-Safe) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">
              {t.recordsTable.heading}
            </h2>
            <p className="text-sm text-[#64748B] mt-1">{t.recordsTable.subtitle}</p>
          </div>
          <Link to="/accidents" className="text-xs sm:text-sm font-semibold text-[#2563EB] hover:underline flex items-center gap-1">
            View All Published Records <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            value={recSearch}
            onChange={(e) => {
              setRecSearch(e.target.value);
              setRecPage(1);
            }}
            placeholder="Search ID or general location..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
          />
          <input
            type="date"
            value={recDate}
            onChange={(e) => {
              setRecDate(e.target.value);
              setRecPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
          />
          <select
            value={recDistrict}
            onChange={(e) => {
              setRecDistrict(e.target.value);
              setRecPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white outline-none focus:border-[#2563EB]"
          >
            <option value="ALL">{t.filters.allDistricts}</option>
            {ADMIN_DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                {getLocalizedDistrictName(d.id, d.name)}
              </option>
            ))}
          </select>
          <select
            value={recVehicle}
            onChange={(e) => {
              setRecVehicle(e.target.value);
              setRecPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white outline-none focus:border-[#2563EB]"
          >
            <option value="ALL">All Vehicle Categories</option>
            {VEHICLE_CATEGORIES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={recSeverity}
            onChange={(e) => {
              setRecSeverity(e.target.value);
              setRecPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white outline-none focus:border-[#2563EB]"
          >
            <option value="ALL">All Severities</option>
            {SEVERITY_LEVELS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase">
              <tr>
                <th className="py-3 px-4">{t.recordsTable.accidentId}</th>
                <th className="py-3 px-4">{t.recordsTable.date}</th>
                <th className="py-3 px-4">{t.recordsTable.district}</th>
                <th className="py-3 px-4">{t.recordsTable.location}</th>
                <th className="py-3 px-4">{t.recordsTable.vehicle}</th>
                <th className="py-3 px-4">{t.recordsTable.type}</th>
                <th className="py-3 px-4">{t.recordsTable.injured}</th>
                <th className="py-3 px-4">{t.recordsTable.fatalities}</th>
                <th className="py-3 px-4 text-right">{t.recordsTable.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRecords.map((r) => (
                <tr key={r.publicId} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-[#071B36] whitespace-nowrap">{r.publicId}</td>
                  <td className="py-3 px-4 whitespace-nowrap text-[#64748B]">{r.accidentDate}</td>
                  <td className="py-3 px-4 font-semibold">
                    {getLocalizedDistrictName(r.adminDistrictId, getDistrictName(r.adminDistrictId))}
                  </td>
                  <td className="py-3 px-4">{r.generalLocation}</td>
                  <td className="py-3 px-4">{r.vehicleCategory}</td>
                  <td className="py-3 px-4">{r.accidentType}</td>
                  <td className="py-3 px-4 font-semibold text-[#EA8A15]">{r.injuredCount}</td>
                  <td className="py-3 px-4 font-semibold text-[#DC2626]">{r.fatalityCount}</td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      to={`/accidents/${r.publicId}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#eef3fa] text-[#2563EB] font-semibold hover:bg-[#2563EB] hover:text-white transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {t.recordsTable.viewBtn}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {visibleRecords.map((r) => (
            <div key={r.publicId} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-xs text-[#071B36]">{r.publicId}</span>
                <span className="text-xs text-[#64748B]">{r.accidentDate}</span>
              </div>
              <p className="font-bold text-sm text-[#14213D]">
                {r.generalLocation} ({getLocalizedDistrictName(r.adminDistrictId, getDistrictName(r.adminDistrictId))})
              </p>
              <p className="text-xs text-[#64748B]">
                {r.vehicleCategory} &bull; {r.accidentType}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <span>
                  <strong className="text-[#DC2626]">{r.fatalityCount} Fatal</strong> &bull;{' '}
                  <strong className="text-[#EA8A15]">{r.injuredCount} Injured</strong>
                </span>
                <Link to={`/accidents/${r.publicId}`} className="font-semibold text-[#2563EB]">
                  {t.recordsTable.viewBtn} &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span>
            Showing {visibleRecords.length} of {filteredPublicRecords.length.toLocaleString('en-IN')} published records
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setRecPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40"
            >
              Previous
            </button>
            <span>
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setRecPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* H. ROAD SAFETY AWARENESS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">{t.safety.heading}</h2>
            <p className="text-sm text-[#64748B] mt-1">{t.safety.subtitle}</p>
          </div>
          <Link to="/road-safety" className="text-xs sm:text-sm font-semibold text-[#2563EB] hover:underline">
            Full Road Safety Guide &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Helmet Awareness', desc: 'Always wear a certified ISI helmet properly strapped on every two-wheeler trip.', icon: ShieldCheck, color: 'text-[#2563EB] bg-blue-50' },
            { title: 'Seat Belt Awareness', desc: 'Fasten front and rear seat belts to reduce severe impact injuries in collisions.', icon: UserCheck, color: 'text-[#0D9488] bg-teal-50' },
            { title: 'Speed Management', desc: 'Follow posted urban and highway speed limits, especially near schools and junctions.', icon: Activity, color: 'text-[#EA8A15] bg-amber-50' },
            { title: 'Zero Mobile Distraction', desc: 'Never read messages or take handheld calls while riding or driving.', icon: Smartphone, color: 'text-[#DC2626] bg-red-50' },
            { title: 'Pedestrian Safety', desc: 'Use marked crosswalks and yield at pedestrian crossings and bus stops.', icon: CarFront, color: 'text-[#123B70] bg-indigo-50' },
            { title: 'Responsible Driving', desc: 'Never drive under the influence of alcohol or fatigue; take breaks on long journeys.', icon: ShieldAlert, color: 'text-[#16A34A] bg-emerald-50' },
            { title: 'Safe Driving During Rain', desc: 'Reduce speed on wet roads, keep headlights on low beam, and increase braking distance.', icon: CloudRain, color: 'text-[#0284C7] bg-sky-50' },
            { title: 'Emergency Awareness', desc: 'Verified India Helplines: Dial 112 (Emergency ERSS), 108 (Ambulance), or 1033 (NHAI Highway).', icon: PhoneCall, color: 'text-[#DC2626] bg-red-50' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-3 font-display font-bold text-sm text-[#071B36]">{item.title}</h3>
                <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
