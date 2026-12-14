import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  ArcElement,
  Legend,
  LinearScale,
  Tooltip as ChartTooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Layers,
  Map as MapIcon,
  RefreshCw,
  Route,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ChennaiRoadExplorerMap, { CATEGORY_COLORS } from '../../components/maps/ChennaiRoadExplorerMap';
import {
  clearLocalRoadImports,
  fetchGccRoadDatabase,
  importGccRoadBatch,
  updateGccRoadRecord,
} from '../../services/gccRoadService';
import {
  exportRoadsToCsv,
  GCC_ROAD_CATEGORIES,
  normalizeRoadName,
  parseKmlDataset,
  parseRoadCsvDataset,
} from '../../utils/gccImportParsers';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, ChartTooltip, Legend);

const PAGE_SIZE = 20;

export default function PoliceRoadDatabasePage() {
  const { user } = useAuth();
  const canEditRoads = ['state_admin', 'district_admin'].includes(user?.role);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  // Filters & Management state
  const [search, setSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState(null);
  const [selectedWard, setSelectedWard] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedRoad, setSelectedRoad] = useState(null);
  const [page, setPage] = useState(1);

  // Edit panel form state
  const [editForm, setEditForm] = useState({
    cat: '',
    status: 'verified',
    wn: '',
    alt: '',
    lanes: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Import wizard state
  const [importPreview, setImportPreview] = useState(null);
  const [importFileName, setImportFileName] = useState('');
  const [importType, setImportType] = useState('csv');
  const [importing, setImporting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchGccRoadDatabase({ includeUnpublishedAccidents: true });
      setData(res);
      setSelectedRoad((prev) => {
        if (prev) {
          const updated = res.roads.find((r) => r.id === prev.id);
          if (updated) return updated;
        }
        return res.roads.find((r) => (r.accidentCount || 0) > 0) || res.roads[0] || null;
      });
    } catch (err) {
      setError(err.message || 'Failed to load GCC road database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (selectedRoad) {
      setEditForm({
        cat: selectedRoad.cat || 'Corporation Roads',
        status: selectedRoad.status || 'pending_verification',
        wn: selectedRoad.wn ? String(selectedRoad.wn) : '',
        alt: selectedRoad.alt || '',
        lanes: selectedRoad.lanes ? String(selectedRoad.lanes) : '',
      });
    }
  }, [selectedRoad]);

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
      if (q) {
        const hay = `${r.name} ${r.alt || ''} ${r.id} ${r.loc || ''} ${r.zname || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, search, selectedZone, selectedWard, selectedCategory, selectedStatus]);

  useEffect(() => {
    setPage(1);
  }, [search, selectedZone, selectedWard, selectedCategory, selectedStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredRoads.length / PAGE_SIZE));
  const pagedRoads = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRoads.slice(start, start + PAGE_SIZE);
  }, [filteredRoads, page]);

  const accidentProneRoads = useMemo(() => {
    if (!data?.roads) return [];
    return [...data.roads]
      .filter((r) => (r.accidentCount || 0) > 0)
      .sort((a, b) => (b.accidentCount || 0) - (a.accidentCount || 0) || (b.fatalityCount || 0) - (a.fatalityCount || 0))
      .slice(0, 15);
  }, [data]);

  const zoneChartData = useMemo(() => {
    if (!data?.zones) return null;
    return {
      labels: data.zones.map((z) => `Z${z.zone_number} ${z.zone_name}`),
      datasets: [
        {
          label: 'Verified Roads',
          data: data.zones.map((z) => z.verifiedCount),
          backgroundColor: '#123B70',
          borderRadius: 4,
        },
        {
          label: 'Pending Verification',
          data: data.zones.map((z) => z.pendingCount),
          backgroundColor: '#EA8A15',
          borderRadius: 4,
        },
      ],
    };
  }, [data]);

  const categoryChartData = useMemo(() => {
    if (!data?.categoryStats) return null;
    const activeCats = data.categoryStats.filter((c) => c.count > 0);
    return {
      labels: activeCats.map((c) => c.category),
      datasets: [
        {
          data: activeCats.map((c) => c.count),
          backgroundColor: activeCats.map((c) => CATEGORY_COLORS[c.category] || '#2563EB'),
          borderWidth: 1,
        },
      ],
    };
  }, [data]);

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!selectedRoad || !canEditRoads) return;
    setSavingEdit(true);
    setToast('');
    try {
      const res = await updateGccRoadRecord(
        selectedRoad,
        {
          cat: editForm.cat,
          status: editForm.status,
          wn: editForm.wn ? Number(editForm.wn) : null,
          alt: editForm.alt.trim() || null,
          lanes: editForm.lanes ? Number(editForm.lanes) : null,
        },
        user
      );
      setToast(
        res.persistedToSupabase
          ? `Updated ${selectedRoad.name} in live Supabase database.`
          : `Updated ${selectedRoad.name} in local session overlay.`
      );
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update road record.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file || !data) return;
    setImportFileName(file.name);
    const text = await file.text();
    const isKml = file.name.toLowerCase().endsWith('.kml') || text.trim().startsWith('<?xml') || text.includes('<kml');
    setImportType(isKml ? 'kml' : 'csv');

    const existingKeys = new Set(
      data.roads.map((r) => `${normalizeRoadName(r.name)}::${r.zn || 0}::${r.wn || 0}`)
    );

    const parsed = isKml
      ? parseKmlDataset(text, { zonesGeoJson: data.zonesGeoJson, existingKeys })
      : parseRoadCsvDataset(text, { zonesGeoJson: data.zonesGeoJson, existingKeys });

    setImportPreview(parsed);
  }

  async function handleCommitImport() {
    if (!importPreview?.records?.length || !canEditRoads) return;
    setImporting(true);
    setToast('');
    try {
      const sourceMeta =
        importType === 'kml'
          ? {
              id: 'opencity-road-centerline-kml',
              name: 'OpenCity Chennai Road Centerline KML (Manual Import)',
              sourceType: 'kml',
              sourceUrl: 'https://data.opencity.in/dataset/chennai-road-centerline',
            }
          : {
              id: 'opencity-street-names-csv',
              name: 'OpenCity Chennai Street Names CSV (Manual Import)',
              sourceType: 'csv',
              sourceUrl: 'https://data.opencity.in/dataset/chennai-street-names',
            };

      const res = await importGccRoadBatch(importPreview.records, sourceMeta, user);
      setToast(
        `Imported ${res.insertedCount} new GCC road records (${res.persistedToSupabase ? 'synced to Supabase' : 'saved in local cache'}).`
      );
      setImportPreview(null);
      setImportFileName('');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to import road batch.');
    } finally {
      setImporting(false);
    }
  }

  function handleExportCsv() {
    const csv = exportRoadsToCsv(filteredRoads);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `police-gcc-road-database-${selectedZone ? `zone-${selectedZone}` : 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl bg-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-[#DC2626] mx-auto" />
        <h2 className="font-display font-bold text-lg text-[#071B36]">GCC Road Database Error</h2>
        <p className="text-sm text-[#64748B]">{error}</p>
        <button
          type="button"
          onClick={loadData}
          className="px-4 py-2 rounded-lg bg-[#071B36] text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#071B36] text-white rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-200 border border-teal-400/30 text-[11px] font-semibold">
              Greater Chennai Corporation (15 Zones • 200 Wards)
            </span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-slate-200 text-[11px] font-mono">
              Source: {data.dbSource}
            </span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold">
            GCC Complete Road Database & Management Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Monitor real Chennai roads across zones and wards, inspect road-wise accident hotspots, verify records,
            and import official OpenCity CSV/KML datasets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white text-xs font-semibold transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV ({filteredRoads.length.toLocaleString()})
          </button>
        </div>
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="text-emerald-700 underline">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#64748B] font-semibold">
            <span>TOTAL ROADS IMPORTED</span>
            <Route className="w-4 h-4 text-[#2563EB]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#071B36] mt-2">
            {data.summary.totalRoads.toLocaleString()}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {data.summary.totalLengthKm.toLocaleString()} km • {data.summary.totalJunctions} junctions
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#64748B] font-semibold">
            <span>TOTAL VERIFIED ROADS</span>
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#16A34A] mt-2">
            {data.summary.verifiedRoads.toLocaleString()}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Matched to 15 zones & {data.summary.wardsWithBoundaries}/200 ward boundaries
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#64748B] font-semibold">
            <span>PENDING VERIFICATION</span>
            <Clock className="w-4 h-4 text-[#EA8A15]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#EA8A15] mt-2">
            {data.summary.pendingRoads.toLocaleString()}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Missing ward polygons in OSM: Wards {data.summary.wardsMissingBoundaries.join(', ') || 'None'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#64748B] font-semibold">
            <span>ACCIDENT-PRONE ROADS</span>
            <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#071B36] mt-2">
            {data.summary.roadsWithAccidents.toLocaleString()}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {data.summary.linkedAccidentsCount.toLocaleString()} demo accidents spatially matched
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'overview', label: 'Zone, Ward & Category Analytics', icon: BarChart3 },
          { id: 'map-manage', label: 'Interactive Map & Road Verification Panel', icon: MapIcon },
          { id: 'import', label: 'CSV / KML Data Import & Sources', icon: Upload },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-[#071B36] text-white shadow-xs'
                  : 'bg-white text-[#14213D] border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS & ACCIDENT-PRONE ROADS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <h2 className="font-display font-bold text-base text-[#071B36] mb-1">
                Roads by Greater Chennai Corporation Zone (Zones 1–15)
              </h2>
              <p className="text-xs text-[#64748B] mb-4">
                Comparison of ward-verified vs. pending-verification real road segments per zone.
              </p>
              <div className="h-[300px]">
                {zoneChartData && (
                  <Bar
                    data={zoneChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        x: { stacked: true, ticks: { font: { size: 10 } } },
                        y: { stacked: true, beginAtZero: true },
                      },
                      plugins: { legend: { position: 'bottom' } },
                    }}
                  />
                )}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <h2 className="font-display font-bold text-base text-[#071B36] mb-1">
                Road Category Distribution (9 Classifications)
              </h2>
              <p className="text-xs text-[#64748B] mb-4">
                Normalized from real OSM highway classifications.
              </p>
              <div className="h-[300px]">
                {categoryChartData && (
                  <Doughnut
                    data={categoryChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'right', labels: { boxWidth: 12, font: { size: 11 } } } },
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Accident-Prone Roads Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base text-[#071B36]">
                  Top Accident-Prone Road Corridors (Demo Accidents Matched to Real Roads)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Click "Inspect on Map" to open any corridor in the interactive verification manager.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Road Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Zone & Ward</th>
                    <th className="py-3 px-4 text-center">Accidents</th>
                    <th className="py-3 px-4 text-center">Fatalities</th>
                    <th className="py-3 px-4 text-center">Injured</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accidentProneRoads.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#071B36]">{r.name}</p>
                        <p className="font-mono text-[10px] text-[#64748B]">{r.id}</p>
                      </td>
                      <td className="py-3 px-4">{r.cat}</td>
                      <td className="py-3 px-4">
                        Zone {r.zn} ({r.zname}) • {r.wn ? `Ward ${r.wn}` : 'Pending'}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#071B36]">{r.accidentCount}</td>
                      <td className="py-3 px-4 text-center font-bold text-[#DC2626]">{r.fatalityCount}</td>
                      <td className="py-3 px-4 text-center font-bold text-[#EA8A15]">{r.injuredCount}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRoad(r);
                            setSelectedZone(r.zn || null);
                            setActiveTab('map-manage');
                          }}
                          className="text-[#2563EB] font-semibold hover:underline"
                        >
                          Inspect on Map →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Zone Summary Matrix */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display font-bold text-base text-[#071B36]">
                All 15 GCC Zones — Road & Accident Coverage Matrix
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4">Zone</th>
                    <th className="py-2.5 px-4">Ward Range</th>
                    <th className="py-2.5 px-4 text-right">Total Roads</th>
                    <th className="py-2.5 px-4 text-right">Verified</th>
                    <th className="py-2.5 px-4 text-right">Pending</th>
                    <th className="py-2.5 px-4 text-right">Length (km)</th>
                    <th className="py-2.5 px-4 text-right">Accidents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.zones.map((z) => (
                    <tr key={z.zone_number} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-bold text-[#071B36]">
                        Zone {z.zone_number} – {z.zone_name}
                      </td>
                      <td className="py-2.5 px-4 text-[#64748B]">{z.ward_range}</td>
                      <td className="py-2.5 px-4 text-right font-semibold">{z.roadCount.toLocaleString()}</td>
                      <td className="py-2.5 px-4 text-right text-[#16A34A] font-semibold">{z.verifiedCount.toLocaleString()}</td>
                      <td className="py-2.5 px-4 text-right text-[#EA8A15] font-semibold">{z.pendingCount.toLocaleString()}</td>
                      <td className="py-2.5 px-4 text-right">{z.totalLengthKm} km</td>
                      <td className="py-2.5 px-4 text-right font-bold text-[#DC2626]">{z.accidentCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE MAP & ROAD MANAGEMENT PANEL */}
      {activeTab === 'map-manage' && (
        <div className="space-y-5">
          {/* Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search road name or ID..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <select
              value={selectedZone || ''}
              onChange={(e) => {
                setSelectedZone(e.target.value ? Number(e.target.value) : null);
                setSelectedWard('');
              }}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="">All 15 GCC Zones</option>
              {data.zones.map((z) => (
                <option key={z.zone_number} value={z.zone_number}>
                  Zone {z.zone_number} – {z.zone_name} ({z.roadCount})
                </option>
              ))}
            </select>
            <select
              value={selectedWard}
              onChange={(e) => setSelectedWard(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="">All Wards ({availableWards.length})</option>
              {availableWards.map((w) => (
                <option key={w.ward_number} value={w.ward_number}>
                  Ward {w.ward_number} ({w.roadCount})
                </option>
              ))}
            </select>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="All">All Categories</option>
              {GCC_ROAD_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="All">All Verification Statuses</option>
              <option value="verified">Verified</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="needs_review">Needs Review</option>
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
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
                heightClass="h-[460px]"
              />
            </div>

            {/* Right: Road Verification & Edit Panel */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-display font-bold text-sm text-[#071B36] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#2563EB]" />
                  Road Management Panel
                </h3>
                {!canEditRoads && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                    Read-Only
                  </span>
                )}
              </div>

              {selectedRoad ? (
                <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
                  <div>
                    <p className="font-mono text-[10px] text-[#64748B]">{selectedRoad.id}</p>
                    <p className="font-display font-bold text-base text-[#071B36]">{selectedRoad.name}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {selectedRoad.zn ? `Zone ${selectedRoad.zn} – ${selectedRoad.zname}` : 'Zone Unmatched'}
                      {selectedRoad.len ? ` • ${Math.round(selectedRoad.len)} m` : ''}
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#14213D] mb-1">Verification Status</label>
                    <select
                      disabled={!canEditRoads}
                      value={editForm.status}
                      onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-50"
                    >
                      <option value="verified">verified</option>
                      <option value="pending_verification">pending_verification</option>
                      <option value="needs_review">needs_review</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#14213D] mb-1">Road Category</label>
                    <select
                      disabled={!canEditRoads}
                      value={editForm.cat}
                      onChange={(e) => setEditForm((f) => ({ ...f, cat: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-50"
                    >
                      {GCC_ROAD_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-[#14213D] mb-1">Ward No. (1–200)</label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        disabled={!canEditRoads}
                        value={editForm.wn}
                        onChange={(e) => setEditForm((f) => ({ ...f, wn: e.target.value }))}
                        placeholder="Pending"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#14213D] mb-1">Verified Lanes</label>
                      <input
                        type="number"
                        min={1}
                        max={16}
                        disabled={!canEditRoads}
                        value={editForm.lanes}
                        onChange={(e) => setEditForm((f) => ({ ...f, lanes: e.target.value }))}
                        placeholder="NULL (Unverified)"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 disabled:bg-slate-50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#14213D] mb-1">Alternative / Old Road Name</label>
                    <input
                      type="text"
                      disabled={!canEditRoads}
                      value={editForm.alt}
                      onChange={(e) => setEditForm((f) => ({ ...f, alt: e.target.value }))}
                      placeholder="Optional official alias"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 disabled:bg-slate-50"
                    />
                  </div>

                  {canEditRoads && (
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#071B36] hover:bg-[#123B70] text-white font-semibold transition disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      {savingEdit ? 'Saving Road Record...' : 'Save Road Verification'}
                    </button>
                  )}
                </form>
              ) : (
                <p className="text-xs text-[#64748B]">Select a road from the map or list below.</p>
              )}
            </div>
          </div>

          {/* Filtered Paginated Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between text-xs">
              <span className="font-bold text-[#071B36]">
                Showing {pagedRoads.length} of {filteredRoads.length.toLocaleString()} roads
              </span>
              <div className="flex items-center gap-2">
                <span>Page {page} / {totalPages}</span>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="p-1 rounded border border-slate-200 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1 rounded border border-slate-200 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4">Road Name & ID</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4">Zone & Ward</th>
                    <th className="py-2.5 px-4">Accidents</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedRoads.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedRoad(r)}
                      className={`cursor-pointer ${selectedRoad?.id === r.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'}`}
                    >
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-[#071B36]">{r.name}</p>
                        <p className="font-mono text-[10px] text-[#64748B]">{r.id}</p>
                      </td>
                      <td className="py-2.5 px-4">{r.cat}</td>
                      <td className="py-2.5 px-4">
                        {r.zn ? `Z${r.zn} ${r.zname}` : 'Z—'} • {r.wn ? `Ward ${r.wn}` : 'Pending'}
                      </td>
                      <td className="py-2.5 px-4 font-bold">{r.accidentCount || 0}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            r.status === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CSV/KML IMPORT WORKFLOW & DATA SOURCES */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          {/* Manual Download Guide for OpenCity */}
          <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-display font-bold text-base text-[#071B36] flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-amber-700" />
              Official Dataset & Manual OpenCity CSV / KML Import Workflow
            </h2>
            <p className="text-xs text-[#14213D] leading-relaxed">
              <strong>Why manual upload for OpenCity?</strong> <code className="bg-white px-1 rounded">data.opencity.in</code> uses
              browser anti-bot protection, so automated server scripts do not bypass it. Open either official link in your browser,
              download the <code className="bg-white px-1 rounded">.csv</code> or <code className="bg-white px-1 rounded">.kml</code> file,
              and upload it below. The importer automatically normalizes names, strips duplicates, matches coordinates to the 15 GCC Zone polygons,
              and marks unverified rows as <code className="bg-white px-1 rounded">pending_verification</code>.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  title: 'Chennai Street Names (CSV)',
                  url: 'https://data.opencity.in/dataset/chennai-street-names',
                  note: 'Download CSV and upload below',
                },
                {
                  title: 'Chennai Road Centerline (KML)',
                  url: 'https://data.opencity.in/dataset/chennai-road-centerline',
                  note: 'Download KML and upload below',
                },
                {
                  title: 'GCC Roads Department',
                  url: 'https://chennaicorporation.gov.in/departments/roads/index.htm',
                  note: 'Official GCC BRR & Ward references',
                },
                {
                  title: 'Geofabrik Tamil Nadu OSM',
                  url: 'https://download.geofabrik.de/asia/india/tamil-nadu.html',
                  note: 'Full OSM extract source',
                },
              ].map((item) => (
                <a
                  key={item.url}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white border border-amber-200 hover:border-[#2563EB] rounded-xl p-3 flex flex-col justify-between transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-xs text-[#071B36]">{item.title}</p>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-1">{item.note}</p>
                </a>
              ))}
            </div>
          </div>

          {/* File Upload Box */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-[#071B36]">
                  Upload Official Road CSV or KML File
                </h3>
                <p className="text-xs text-[#64748B]">
                  Validates Chennai coordinates (12.75–13.35 N, 80.05–80.40 E), deduplicates existing roads, and preserves missing lane/ward fields as NULL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearLocalRoadImports();
                  setToast('Cleared browser-local road imports/edits. Reloaded verified base database.');
                  loadData();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset Local Session Overlays
              </button>
            </div>

            {canEditRoads ? (
              <label className="block border-2 border-dashed border-slate-300 hover:border-[#2563EB] rounded-2xl p-8 text-center cursor-pointer bg-slate-50/50 transition">
                <Upload className="w-8 h-8 text-[#2563EB] mx-auto mb-2" />
                <p className="text-sm font-bold text-[#071B36]">
                  {importFileName ? `Selected: ${importFileName}` : 'Choose a .csv or .kml file to parse and validate'}
                </p>
                <p className="text-xs text-[#64748B] mt-1">
                  Supports OpenCity Street Names CSV, Road Centerline KML, and RFC-4180 GCC Road CSV exports.
                </p>
                <input
                  type="file"
                  accept=".csv,.kml,text/csv,application/vnd.google-earth.kml+xml"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#64748B]">
                Only authenticated District Administrators or State Administrators can commit bulk CSV/KML road imports.
              </div>
            )}

            {importPreview && (
              <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display font-bold text-sm text-[#071B36]">
                    Import Validation Preview ({importType.toUpperCase()})
                  </h4>
                  <button
                    type="button"
                    disabled={importing || importPreview.records.length === 0}
                    onClick={handleCommitImport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <Database className="w-4 h-4" />
                    {importing
                      ? 'Importing Batch...'
                      : `Commit ${importPreview.records.length.toLocaleString()} Unique Roads`}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
                  <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                    <p className="text-[#64748B] text-[10px]">Rows Read</p>
                    <p className="font-bold text-[#071B36] text-base">{importPreview.stats.totalRowsRead}</p>
                  </div>
                  <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                    <p className="text-[#64748B] text-[10px]">Ready to Import</p>
                    <p className="font-bold text-[#2563EB] text-base">{importPreview.stats.importedCount}</p>
                  </div>
                  <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                    <p className="text-[#64748B] text-[10px]">Verified</p>
                    <p className="font-bold text-[#16A34A] text-base">{importPreview.stats.verifiedCount}</p>
                  </div>
                  <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                    <p className="text-[#64748B] text-[10px]">Pending Verif.</p>
                    <p className="font-bold text-[#EA8A15] text-base">{importPreview.stats.pendingCount}</p>
                  </div>
                  <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                    <p className="text-[#64748B] text-[10px]">Duplicates Skipped</p>
                    <p className="font-bold text-slate-700 text-base">{importPreview.stats.duplicatesSkipped}</p>
                  </div>
                  <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                    <p className="text-[#64748B] text-[10px]">Bad Coords Flagged</p>
                    <p className="font-bold text-[#DC2626] text-base">{importPreview.stats.invalidCoordsSkipped}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Tracked Data Sources Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-[#071B36]">
                Registered Road Data Sources (`road_data_sources`)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4">Source</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Import Status</th>
                    <th className="py-2.5 px-4 text-right">Records</th>
                    <th className="py-2.5 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.dataSources.map((src) => (
                    <tr key={src.id}>
                      <td className="py-3 px-4 font-semibold text-[#071B36]">
                        <a href={src.source_url} target="_blank" rel="noreferrer" className="hover:text-[#2563EB] inline-flex items-center gap-1">
                          {src.name}
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </a>
                      </td>
                      <td className="py-3 px-4 uppercase font-mono text-[11px]">{src.source_type}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-[#0D9488] border border-teal-200">
                          {src.import_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold">{(src.records_imported || 0).toLocaleString()}</td>
                      <td className="py-3 px-4 text-[#64748B] max-w-md">{src.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
