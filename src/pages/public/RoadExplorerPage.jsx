import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Filter,
  Layers,
  MapPin,
  Route,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import ChennaiRoadExplorerMap, { CATEGORY_COLORS } from '../../components/maps/ChennaiRoadExplorerMap';
import { fetchGccRoadDatabase } from '../../services/gccRoadService';
import { exportRoadsToCsv, GCC_ROAD_CATEGORIES, GCC_ZONES_META } from '../../utils/gccImportParsers';

const PAGE_SIZE = 25;

export default function RoadExplorerPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState(null);
  const [selectedWard, setSelectedWard] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [onlyWithAccidents, setOnlyWithAccidents] = useState(false);
  const [selectedRoad, setSelectedRoad] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchGccRoadDatabase({ includeUnpublishedAccidents: false })
      .then((res) => {
        if (!active) return;
        setData(res);
        // Default select a well-known Chennai road with linked accidents if available
        const spotlight =
          res.roads.find((r) => (r.accidentCount || 0) > 0 && /anna|mount|velachery|gst|omr/i.test(r.name)) ||
          res.roads.find((r) => (r.accidentCount || 0) > 0) ||
          res.roads[0];
        setSelectedRoad(spotlight || null);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load GCC road database.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const availableWards = useMemo(() => {
    if (!data?.wards) return [];
    if (!selectedZone) return data.wards;
    return data.wards.filter((w) => Number(w.zone_number) === Number(selectedZone));
  }, [data, selectedZone]);

  const filteredRoads = useMemo(() => {
    if (!data?.roads) return [];
    const q = search.trim().toLowerCase();
    return data.roads.filter((r) => {
      if (selectedZone && Number(r.zn) !== Number(selectedZone)) return false;
      if (selectedWard && Number(r.wn) !== Number(selectedWard)) return false;
      if (selectedCategory !== 'All' && r.cat !== selectedCategory) return false;
      if (selectedStatus !== 'All' && r.status !== selectedStatus) return false;
      if (onlyWithAccidents && (r.accidentCount || 0) === 0) return false;
      if (q) {
        const hay = `${r.name} ${r.alt || ''} ${r.id} ${r.loc || ''} ${r.zname || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, search, selectedZone, selectedWard, selectedCategory, selectedStatus, onlyWithAccidents]);

  useEffect(() => {
    setPage(1);
  }, [search, selectedZone, selectedWard, selectedCategory, selectedStatus, onlyWithAccidents]);

  const totalPages = Math.max(1, Math.ceil(filteredRoads.length / PAGE_SIZE));
  const pagedRoads = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRoads.slice(start, start + PAGE_SIZE);
  }, [filteredRoads, page]);

  function handleExportCsv() {
    const csv = exportRoadsToCsv(filteredRoads);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gcc-chennai-roads-${selectedZone ? `zone-${selectedZone}` : 'all-zones'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearAllFilters() {
    setSearch('');
    setSelectedZone(null);
    setSelectedWard('');
    setSelectedCategory('All');
    setSelectedStatus('All');
    setOnlyWithAccidents(false);
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="h-[460px] rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-[#DC2626] mx-auto" />
        <h1 className="font-display text-2xl font-bold text-[#071B36]">Unable to Load Road Database</h1>
        <p className="text-sm text-[#64748B]">{error}</p>
      </div>
    );
  }

  return (
    <div className="pb-14">
      {/* Navy Header */}
      <section className="bg-[#071B36] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav className="text-xs text-slate-300 flex items-center gap-2">
              <Link to="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <span className="text-white font-semibold">GCC Road Network Explorer</span>
            </nav>

            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/30 text-[11px] font-semibold">
                Real OpenStreetMap GCC Roads
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30 text-[11px] font-semibold">
                Fictional Demo Accident Links
              </span>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Greater Chennai Corporation Complete Road Explorer
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-3xl">
                Search real-world Chennai roads across all 15 GCC Zones and 200 Wards, inspect road categories,
                explore junctions, and review linked accident statistics.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold shadow-xs transition shrink-0 self-start"
            >
              <Download className="w-4 h-4" />
              Export Filtered Roads CSV ({filteredRoads.length.toLocaleString()})
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Real Roads Loaded</span>
              <Route className="w-4 h-4 text-[#2563EB]" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#071B36] mt-2">
              {data.summary.totalRoads.toLocaleString()}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              {data.summary.totalLengthKm.toLocaleString()} km mapped • {data.summary.totalJunctions} junctions
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Ward-Verified Roads</span>
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#16A34A] mt-2">
              {data.summary.verifiedRoads.toLocaleString()}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Matched across {data.summary.wardsWithBoundaries}/200 GCC ward polygons
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Pending Verification</span>
              <Clock className="w-4 h-4 text-[#EA8A15]" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#EA8A15] mt-2">
              {data.summary.pendingRoads.toLocaleString()}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Missing ward boundary in OSM (Wards {data.summary.wardsMissingBoundaries.join(', ') || 'none'})
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Linked Accident Reports</span>
              <MapPin className="w-4 h-4 text-[#DC2626]" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#071B36] mt-2">
              {data.summary.linkedAccidentsCount.toLocaleString()}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Across {data.summary.roadsWithAccidents.toLocaleString()} distinct road corridors
            </p>
          </div>
        </div>

        {/* Zone Quick Chips (All 15 GCC Zones) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-sm text-[#071B36] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#2563EB]" />
              Select Greater Chennai Corporation Zone (15 Zones • 200 Wards)
            </h2>
            {(selectedZone || selectedWard || search || selectedCategory !== 'All' || selectedStatus !== 'All' || onlyWithAccidents) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:underline"
              >
                <X className="w-3.5 h-3.5" />
                Clear all filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedZone(null);
                setSelectedWard('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                !selectedZone
                  ? 'bg-[#071B36] text-white border-[#071B36]'
                  : 'bg-slate-50 text-[#14213D] border-slate-200 hover:bg-slate-100'
              }`}
            >
              All 15 Zones ({data.summary.totalRoads.toLocaleString()})
            </button>
            {data.zones.map((z) => (
              <button
                key={z.zone_number}
                type="button"
                onClick={() => {
                  setSelectedZone(Number(selectedZone) === z.zone_number ? null : z.zone_number);
                  setSelectedWard('');
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  Number(selectedZone) === z.zone_number
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-[#14213D] border-slate-200 hover:bg-slate-50'
                }`}
              >
                Z{z.zone_number} {z.zone_name} ({z.roadCount})
              </button>
            ))}
          </div>

          {/* Search & Granular Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100">
            <div className="lg:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search road name, Road ID, or locality..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <select
              value={selectedWard}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedWard(val);
                if (val) {
                  const found = availableWards.find((w) => String(w.ward_number) === val);
                  if (found && !selectedZone) setSelectedZone(found.zone_number);
                }
              }}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
              aria-label="Filter by Ward"
            >
              <option value="">All Wards ({availableWards.length})</option>
              {availableWards.map((w) => (
                <option key={w.ward_number} value={w.ward_number}>
                  Ward {w.ward_number} ({w.roadCount} roads){!w.boundary_available ? ' — Pending' : ''}
                </option>
              ))}
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
              aria-label="Filter by Road Category"
            >
              <option value="All">All 9 Categories</option>
              {GCC_ROAD_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
              aria-label="Filter by Verification Status"
            >
              <option value="All">All Statuses</option>
              <option value="verified">Verified Only</option>
              <option value="pending_verification">Pending Verification</option>
            </select>

            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-[#14213D] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyWithAccidents}
                onChange={(e) => setOnlyWithAccidents(e.target.checked)}
                className="rounded text-[#2563EB]"
              />
              <span>With Accidents Only</span>
            </label>
          </div>
        </div>

        {/* Map + Selected Road Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8">
            <ChennaiRoadExplorerMap
              zonesGeoJson={data.zonesGeoJson}
              roads={filteredRoads}
              junctions={data.junctions}
              accidentLocations={data.accidentLocations}
              selectedZone={selectedZone}
              selectedRoad={selectedRoad}
              onSelectRoad={setSelectedRoad}
              onSelectZone={(zn) => {
                setSelectedZone(zn);
                setSelectedWard('');
              }}
              heightClass="h-[480px]"
            />
          </div>

          {/* Right Panel: Selected Road Record */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display font-bold text-base text-[#071B36]">Selected Road Inspector</h2>
              {selectedRoad && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    selectedRoad.status === 'verified'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {selectedRoad.status === 'verified' ? 'Verified' : 'Pending Verification'}
                </span>
              )}
            </div>

            {selectedRoad ? (
              <div className="space-y-4 text-xs">
                <div>
                  <p className="text-[11px] font-mono text-[#64748B]">{selectedRoad.id}</p>
                  <h3 className="font-display font-extrabold text-lg text-[#071B36] mt-0.5 leading-snug">
                    {selectedRoad.name}
                  </h3>
                  {selectedRoad.alt && (
                    <p className="text-xs text-[#64748B] mt-0.5">Alt. Name: {selectedRoad.alt}</p>
                  )}
                  <span
                    className="inline-block mt-2 px-2.5 py-1 rounded-lg text-white text-[11px] font-semibold"
                    style={{ backgroundColor: CATEGORY_COLORS[selectedRoad.cat] || '#2563EB' }}
                  >
                    {selectedRoad.cat}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-center">
                    <p className="text-lg font-extrabold text-[#071B36]">{selectedRoad.accidentCount || 0}</p>
                    <p className="text-[11px] text-[#64748B]">Accidents</p>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 text-center">
                    <p className="text-lg font-extrabold text-[#DC2626]">{selectedRoad.fatalityCount || 0}</p>
                    <p className="text-[11px] text-[#DC2626]">Fatalities</p>
                  </div>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-center">
                    <p className="text-lg font-extrabold text-[#EA8A15]">{selectedRoad.injuredCount || 0}</p>
                    <p className="text-[11px] text-amber-800">Injured</p>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 pt-2 border-t border-slate-100">
                  <div>
                    <dt className="text-[#64748B] text-[11px]">GCC Zone</dt>
                    <dd className="font-semibold text-[#071B36]">
                      {selectedRoad.zn ? `Zone ${selectedRoad.zn} – ${selectedRoad.zname}` : 'Unassigned'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] text-[11px]">Ward Number</dt>
                    <dd className="font-semibold text-[#071B36]">
                      {selectedRoad.wn ? `Ward ${selectedRoad.wn}` : 'Pending boundary'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] text-[11px]">Road Length</dt>
                    <dd className="font-semibold text-[#071B36]">
                      {selectedRoad.len ? `${Math.round(selectedRoad.len).toLocaleString()} m` : 'Not available'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] text-[11px]">Verified Lanes</dt>
                    <dd className="font-semibold text-[#071B36]">
                      {selectedRoad.lanes ? `${selectedRoad.lanes} lanes` : 'Not recorded'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#64748B] text-[11px]">Coordinates (Midpoint)</dt>
                    <dd className="font-mono text-[11px] text-[#071B36]">
                      {selectedRoad.lat && selectedRoad.lng ? `${selectedRoad.lat}, ${selectedRoad.lng}` : 'No coordinates'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#64748B] text-[11px]">Start → End Points</dt>
                    <dd className="text-[11px] text-[#14213D]">
                      {selectedRoad.start || 'N/A'} → {selectedRoad.end || 'N/A'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#64748B] text-[11px]">Data Source</dt>
                    <dd className="font-semibold text-[#0D9488]">{selectedRoad.srcName || selectedRoad.src}</dd>
                  </div>
                </dl>

                {selectedRoad.linkedAccidents?.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <p className="font-semibold text-[#071B36] text-xs">
                      Recent Linked Demo Incidents ({selectedRoad.linkedAccidents.length})
                    </p>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                      {selectedRoad.linkedAccidents.slice(0, 6).map((acc) => (
                        <div
                          key={acc.id}
                          className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
                        >
                          <div>
                            <p className="font-mono font-semibold text-[#071B36]">{acc.accidentCode}</p>
                            <p className="text-[10px] text-[#64748B]">
                              {acc.accidentDate} • {acc.generalLocation}
                            </p>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              acc.severity === 'Fatal'
                                ? 'bg-red-100 text-[#DC2626]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {acc.severity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">Click any road on the map or table below to inspect details.</p>
            )}
          </div>
        </div>

        {/* Road Directory Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-base text-[#071B36]">
                GCC Road Directory ({filteredRoads.length.toLocaleString()} matching roads)
              </h2>
              <p className="text-xs text-[#64748B]">
                Click any row to highlight the centerline on the map and inspect linked accident statistics.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Road Name & ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Zone & Ward</th>
                  <th className="py-3 px-4">Length / Lanes</th>
                  <th className="py-3 px-4 text-center">Accidents</th>
                  <th className="py-3 px-4">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRoads.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedRoad(r)}
                    className={`cursor-pointer transition ${
                      selectedRoad?.id === r.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#071B36]">{r.name}</p>
                      <p className="font-mono text-[10px] text-[#64748B]">{r.id}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className="inline-block px-2 py-0.5 rounded text-white text-[11px] font-semibold"
                        style={{ backgroundColor: CATEGORY_COLORS[r.cat] || '#2563EB' }}
                      >
                        {r.cat}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#14213D]">
                      <p className="font-semibold">
                        {r.zn ? `Zone ${r.zn} (${r.zname})` : 'Unassigned'}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {r.wn ? `Ward ${r.wn}` : 'Ward pending'}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-[#14213D]">
                      <p>{r.len ? `${Math.round(r.len).toLocaleString()} m` : '—'}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {r.lanes ? `${r.lanes} lanes` : 'Lanes unverified'}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full font-bold ${
                          r.accidentCount > 0
                            ? 'bg-red-50 text-[#DC2626] border border-red-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.accidentCount || 0}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          r.status === 'verified'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {r.status === 'verified' ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {pagedRoads.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRoad(r)}
                className={`w-full text-left p-4 space-y-2 ${
                  selectedRoad?.id === r.id ? 'bg-blue-50/70' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-[#071B36]">{r.name}</p>
                    <p className="font-mono text-[10px] text-[#64748B]">{r.id}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-[#071B36]">
                    {r.accidentCount || 0} acc.
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                  <span className="font-semibold text-[#2563EB]">{r.cat}</span>
                  <span>•</span>
                  <span>{r.zn ? `Zone ${r.zn}` : 'Zone N/A'}</span>
                  <span>•</span>
                  <span>{r.wn ? `Ward ${r.wn}` : 'Ward Pending'}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Data Sources & Honesty Notice */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0D9488]" />
            <h3 className="font-display font-bold text-sm text-[#071B36]">
              Official Data Sources, Completeness & Manual OpenCity Import Workflow
            </h3>
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Currently indexed from real OpenStreetMap Chennai centerlines and GCC zone/ward boundary polygons
            ({data.summary.wardsWithBoundaries}/200 ward polygons closed in OSM; Wards{' '}
            {data.summary.wardsMissingBoundaries.join(', ')} are missing polygon rings in OSM and roads inside those gaps
            remain tagged <span className="font-semibold text-[#071B36]">pending_verification</span> rather than guessed).
            Lane counts and unrecorded street attributes are never fabricated. Authorized police administrators can upload
            official CSV & KML files in the{' '}
            <Link to="/police/roads" className="text-[#2563EB] font-semibold hover:underline">
              Police Road Database Panel
            </Link>.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {data.dataSources.map((src) => (
              <a
                key={src.id}
                href={src.source_url}
                target="_blank"
                rel="noreferrer"
                className="bg-white rounded-xl border border-slate-200 p-3 hover:border-[#2563EB] transition block"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-xs text-[#071B36]">{src.name}</p>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
                <p className="text-[11px] text-[#64748B] mt-1">
                  Status: <span className="font-semibold text-[#0D9488]">{src.import_status}</span>
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Records: <span className="font-semibold text-[#071B36]">{(src.records_imported || 0).toLocaleString()}</span>
                </p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
