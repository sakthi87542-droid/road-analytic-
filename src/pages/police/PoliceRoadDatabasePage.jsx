import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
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
  Table,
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
        <div className="h-24 rounded-2xl bg-[#101C18] border border-[#263D34] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-[#101C18] border border-[#263D34] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full flex-1 flex flex-col items-center justify-center bg-[#101C18] rounded-2xl border border-red-500/40 p-6 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-[#F87171] mx-auto" />
        <h2 className="font-display font-bold text-lg text-[#F5F7F6]">GCC Road Database Error</h2>
        <p className="text-sm text-[#A5B5AE]">{error}</p>
        <button
          type="button"
          onClick={loadData}
          className="px-4 py-2 rounded-lg bg-[#00C99A] text-[#050B09] text-xs font-bold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex-1 flex flex-col space-y-5">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#0B1713] via-[#101C18] to-[#081F18] text-[#F5F7F6] rounded-2xl border border-[#263D34] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 rounded bg-[#00C99A]/15 text-[#A6FFE0] border border-[#00C99A]/35 text-[11px] font-semibold">
              Greater Chennai Corporation (15 Zones • 200 Wards)
            </span>
            <span className="px-2 py-0.5 rounded bg-[#050B09] border border-[#263D34] text-[#A5B5AE] text-[11px] font-mono">
              Source: {data.dbSource}
            </span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#F5F7F6]">
            GCC Complete Road Database & Management Console
          </h1>
          <p className="text-xs sm:text-sm text-[#A5B5AE] mt-1">
            Monitor real Chennai roads across zones and wards, inspect road-wise accident hotspots, verify records,
            and import official OpenCity CSV/KML datasets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B1713] border border-[#263D34] hover:border-[#00C99A] text-[#F5F7F6] text-xs font-semibold transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#00C99A]" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs font-bold transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV ({filteredRoads.length.toLocaleString()})
          </button>
        </div>
      </div>

      {toast && (
        <div className="bg-[#00C99A]/15 border border-[#00C99A]/40 text-[#A6FFE0] px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="text-[#00C99A] underline">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-md">
          <div className="flex items-center justify-between text-xs text-[#A5B5AE] font-semibold">
            <span>TOTAL ROADS IMPORTED</span>
            <Route className="w-4 h-4 text-[#00C99A]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#F5F7F6] mt-2">
            {data.summary.totalRoads.toLocaleString()}
          </p>
          <p className="text-xs text-[#A5B5AE] mt-1">
            {data.summary.totalLengthKm.toLocaleString()} km • {data.summary.totalJunctions} junctions
          </p>
        </div>

        <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-md">
          <div className="flex items-center justify-between text-xs text-[#A5B5AE] font-semibold">
            <span>TOTAL VERIFIED ROADS</span>
            <CheckCircle2 className="w-4 h-4 text-[#00C99A]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#00C99A] mt-2">
            {data.summary.verifiedRoads.toLocaleString()}
          </p>
          <p className="text-xs text-[#A5B5AE] mt-1">
            Matched to 15 zones & {data.summary.wardsWithBoundaries}/200 ward boundaries
          </p>
        </div>

        <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-md">
          <div className="flex items-center justify-between text-xs text-[#A5B5AE] font-semibold">
            <span>PENDING VERIFICATION</span>
            <Clock className="w-4 h-4 text-[#FBBF24]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#FBBF24] mt-2">
            {data.summary.pendingRoads.toLocaleString()}
          </p>
          <p className="text-xs text-[#A5B5AE] mt-1">
            Missing ward polygons in OSM: Wards {data.summary.wardsMissingBoundaries.join(', ') || 'None'}
          </p>
        </div>

        <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-md">
          <div className="flex items-center justify-between text-xs text-[#A5B5AE] font-semibold">
            <span>ACCIDENT-PRONE ROADS</span>
            <ShieldAlert className="w-4 h-4 text-[#F87171]" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#F5F7F6] mt-2">
            {data.summary.roadsWithAccidents.toLocaleString()}
          </p>
          <p className="text-xs text-[#A5B5AE] mt-1">
            {data.summary.linkedAccidentsCount.toLocaleString()} demo accidents spatially matched
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#263D34] pb-2">
        {[
          { id: 'overview', label: 'Zone, Ward & Category Summary', icon: Table },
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
                  ? 'bg-[#00C99A] text-[#050B09] font-bold shadow-xs'
                  : 'bg-[#101C18] text-[#A5B5AE] border border-[#263D34] hover:border-[#00C99A] hover:text-[#F5F7F6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ZONE, CATEGORY & ACCIDENT-PRONE ROADS SUMMARY */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Road Category Breakdown Summary */}
          <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-lg space-y-3">
            <h2 className="font-display font-bold text-base text-[#F5F7F6]">
              Road Category Summary (9 Classifications)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {data.categoryStats.filter((c) => c.count > 0).map((cat) => (
                <div key={cat.category} className="rounded-xl border border-[#263D34] bg-[#0B1713] p-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[cat.category] || '#00C99A' }}
                    />
                    <span className="font-semibold text-[#F5F7F6] truncate">{cat.category}</span>
                  </div>
                  <p className="font-display font-extrabold text-lg text-[#A6FFE0] mt-1">
                    {cat.count.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-[#A5B5AE]">{cat.lengthKm} km &bull; {cat.accidents} acc.</p>
                </div>
              ))}
            </div>
          </div>

          {/* Accident-Prone Roads Table */}
          <div className="bg-[#101C18] rounded-2xl border border-[#263D34] shadow-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#263D34] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base text-[#F5F7F6]">
                  Top Accident-Prone Road Corridors (Demo Accidents Matched to Real Roads)
                </h2>
                <p className="text-xs text-[#A5B5AE]">
                  Click "Inspect on Map" to open any corridor in the interactive verification manager.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1713] border-b border-[#263D34] text-[#A5B5AE] uppercase text-[11px]">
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
                <tbody className="divide-y divide-[#263D34] text-[#F5F7F6]">
                  {accidentProneRoads.map((r) => (
                    <tr key={r.id} className="hover:bg-[#0B1713]">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#F5F7F6]">{r.name}</p>
                        <p className="font-mono text-[10px] text-[#A5B5AE]">{r.id}</p>
                      </td>
                      <td className="py-3 px-4 text-[#A5B5AE]">{r.cat}</td>
                      <td className="py-3 px-4 text-[#A5B5AE]">
                        Zone {r.zn} ({r.zname}) • {r.wn ? `Ward ${r.wn}` : 'Pending'}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#A6FFE0]">{r.accidentCount}</td>
                      <td className="py-3 px-4 text-center font-bold text-[#F87171]">{r.fatalityCount}</td>
                      <td className="py-3 px-4 text-center font-bold text-[#FBBF24]">{r.injuredCount}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRoad(r);
                            setSelectedZone(r.zn || null);
                            setActiveTab('map-manage');
                          }}
                          className="text-[#00C99A] hover:text-[#A6FFE0] font-semibold hover:underline"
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
          <div className="bg-[#101C18] rounded-2xl border border-[#263D34] shadow-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#263D34]">
              <h2 className="font-display font-bold text-base text-[#F5F7F6]">
                All 15 GCC Zones — Road & Accident Coverage Matrix
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1713] border-b border-[#263D34] text-[#A5B5AE] uppercase text-[11px]">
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
                <tbody className="divide-y divide-[#263D34] text-[#F5F7F6]">
                  {data.zones.map((z) => (
                    <tr key={z.zone_number} className="hover:bg-[#0B1713]">
                      <td className="py-2.5 px-4 font-bold text-[#F5F7F6]">
                        Zone {z.zone_number} – {z.zone_name}
                      </td>
                      <td className="py-2.5 px-4 text-[#A5B5AE]">{z.ward_range}</td>
                      <td className="py-2.5 px-4 text-right font-semibold">{z.roadCount.toLocaleString()}</td>
                      <td className="py-2.5 px-4 text-right text-[#00C99A] font-semibold">{z.verifiedCount.toLocaleString()}</td>
                      <td className="py-2.5 px-4 text-right text-[#FBBF24] font-semibold">{z.pendingCount.toLocaleString()}</td>
                      <td className="py-2.5 px-4 text-right">{z.totalLengthKm} km</td>
                      <td className="py-2.5 px-4 text-right font-bold text-[#F87171]">{z.accidentCount}</td>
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
          <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-4 shadow-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#A5B5AE] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search road name or ID..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] placeholder-[#A5B5AE]/60 text-xs focus:border-[#00C99A] outline-none"
              />
            </div>
            <select
              value={selectedZone || ''}
              onChange={(e) => {
                setSelectedZone(e.target.value ? Number(e.target.value) : null);
                setSelectedWard('');
              }}
              className="px-3 py-2 rounded-xl border border-[#263D34] text-xs bg-[#0B1713] text-[#F5F7F6] focus:border-[#00C99A] outline-none"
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
              className="px-3 py-2 rounded-xl border border-[#263D34] text-xs bg-[#0B1713] text-[#F5F7F6] focus:border-[#00C99A] outline-none"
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
              className="px-3 py-2 rounded-xl border border-[#263D34] text-xs bg-[#0B1713] text-[#F5F7F6] focus:border-[#00C99A] outline-none"
            >
              <option value="All">All Categories</option>
              {GCC_ROAD_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#263D34] text-xs bg-[#0B1713] text-[#F5F7F6] focus:border-[#00C99A] outline-none"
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
            <div className="lg:col-span-4 bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-lg space-y-4">
              <div className="flex items-center justify-between border-b border-[#263D34] pb-3">
                <h3 className="font-display font-bold text-sm text-[#F5F7F6] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#00C99A]" />
                  Road Management Panel
                </h3>
                {!canEditRoads && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#0B1713] border border-[#263D34] text-[#A5B5AE] font-semibold">
                    Read-Only
                  </span>
                )}
              </div>

              {selectedRoad ? (
                <form onSubmit={handleSaveEdit} className="space-y-3 text-xs text-[#F5F7F6]">
                  <div>
                    <p className="font-mono text-[10px] text-[#A5B5AE]">{selectedRoad.id}</p>
                    <p className="font-display font-bold text-base text-[#A6FFE0]">{selectedRoad.name}</p>
                    <p className="text-[11px] text-[#A5B5AE]">
                      {selectedRoad.zn ? `Zone ${selectedRoad.zn} – ${selectedRoad.zname}` : 'Zone Unmatched'}
                      {selectedRoad.len ? ` • ${Math.round(selectedRoad.len)} m` : ''}
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#A5B5AE] mb-1">Verification Status</label>
                    <select
                      disabled={!canEditRoads}
                      value={editForm.status}
                      onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] disabled:bg-[#050B09]"
                    >
                      <option value="verified">verified</option>
                      <option value="pending_verification">pending_verification</option>
                      <option value="needs_review">needs_review</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#A5B5AE] mb-1">Road Category</label>
                    <select
                      disabled={!canEditRoads}
                      value={editForm.cat}
                      onChange={(e) => setEditForm((f) => ({ ...f, cat: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] disabled:bg-[#050B09]"
                    >
                      {GCC_ROAD_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-[#A5B5AE] mb-1">Ward No. (1–200)</label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        disabled={!canEditRoads}
                        value={editForm.wn}
                        onChange={(e) => setEditForm((f) => ({ ...f, wn: e.target.value }))}
                        placeholder="Pending"
                        className="w-full px-3 py-2 rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] disabled:bg-[#050B09]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#A5B5AE] mb-1">Verified Lanes</label>
                      <input
                        type="number"
                        min={1}
                        max={16}
                        disabled={!canEditRoads}
                        value={editForm.lanes}
                        onChange={(e) => setEditForm((f) => ({ ...f, lanes: e.target.value }))}
                        placeholder="NULL (Unverified)"
                        className="w-full px-3 py-2 rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] disabled:bg-[#050B09]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#A5B5AE] mb-1">Alternative / Old Road Name</label>
                    <input
                      type="text"
                      disabled={!canEditRoads}
                      value={editForm.alt}
                      onChange={(e) => setEditForm((f) => ({ ...f, alt: e.target.value }))}
                      placeholder="Optional official alias"
                      className="w-full px-3 py-2 rounded-xl border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] disabled:bg-[#050B09]"
                    />
                  </div>

                  {canEditRoads && (
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] font-bold transition disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      {savingEdit ? 'Saving Road Record...' : 'Save Road Verification'}
                    </button>
                  )}
                </form>
              ) : (
                <p className="text-xs text-[#A5B5AE]">Select a road from the map or list below.</p>
              )}
            </div>
          </div>

          {/* Filtered Paginated Table */}
          <div className="bg-[#101C18] rounded-2xl border border-[#263D34] shadow-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-[#263D34] flex items-center justify-between text-xs text-[#A5B5AE]">
              <span className="font-bold text-[#F5F7F6]">
                Showing {pagedRoads.length} of {filteredRoads.length.toLocaleString()} roads
              </span>
              <div className="flex items-center gap-2">
                <span>Page {page} / {totalPages}</span>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="p-1 rounded border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1 rounded border border-[#263D34] bg-[#0B1713] text-[#F5F7F6] disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1713] border-b border-[#263D34] text-[#A5B5AE] uppercase text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4">Road Name & ID</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4">Zone & Ward</th>
                    <th className="py-2.5 px-4">Accidents</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263D34] text-[#F5F7F6]">
                  {pagedRoads.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedRoad(r)}
                      className={`cursor-pointer ${selectedRoad?.id === r.id ? 'bg-[#00C99A]/15' : 'hover:bg-[#0B1713]'}`}
                    >
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-[#F5F7F6]">{r.name}</p>
                        <p className="font-mono text-[10px] text-[#A5B5AE]">{r.id}</p>
                      </td>
                      <td className="py-2.5 px-4 text-[#A5B5AE]">{r.cat}</td>
                      <td className="py-2.5 px-4 text-[#A5B5AE]">
                        {r.zn ? `Z${r.zn} ${r.zname}` : 'Z—'} • {r.wn ? `Ward ${r.wn}` : 'Pending'}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-[#A6FFE0]">{r.accidentCount || 0}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            r.status === 'verified' ? 'bg-[#00C99A]/15 text-[#A6FFE0]' : 'bg-amber-500/15 text-amber-300'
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
          <div className="bg-[#101C18] border border-amber-400/35 rounded-2xl p-5 space-y-3 shadow-lg">
            <h2 className="font-display font-bold text-base text-[#F5F7F6] flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#FBBF24]" />
              Official Dataset & Manual OpenCity CSV / KML Import Workflow
            </h2>
            <p className="text-xs text-[#A5B5AE] leading-relaxed">
              <strong className="text-[#F5F7F6]">Why manual upload for OpenCity?</strong> <code className="bg-[#0B1713] text-[#A6FFE0] px-1 rounded">data.opencity.in</code> uses
              browser anti-bot protection, so automated server scripts do not bypass it. Open either official link in your browser,
              download the <code className="bg-[#0B1713] text-[#A6FFE0] px-1 rounded">.csv</code> or <code className="bg-[#0B1713] text-[#A6FFE0] px-1 rounded">.kml</code> file,
              and upload it below. The importer automatically normalizes names, strips duplicates, matches coordinates to the 15 GCC Zone polygons,
              and marks unverified rows as <code className="bg-[#0B1713] text-[#A6FFE0] px-1 rounded">pending_verification</code>.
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
                  className="bg-[#0B1713] border border-[#263D34] hover:border-[#00C99A] rounded-xl p-3 flex flex-col justify-between transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-xs text-[#F5F7F6]">{item.title}</p>
                    <ExternalLink className="w-3.5 h-3.5 text-[#00C99A] shrink-0" />
                  </div>
                  <p className="text-[11px] text-[#A5B5AE] mt-1">{item.note}</p>
                </a>
              ))}
            </div>
          </div>

          {/* File Upload Box */}
          <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-6 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-[#F5F7F6]">
                  Upload Official Road CSV or KML File
                </h3>
                <p className="text-xs text-[#A5B5AE]">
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#263D34] bg-[#0B1713] text-xs font-semibold text-[#A5B5AE] hover:text-[#F5F7F6] hover:border-[#00C99A]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset Local Session Overlays
              </button>
            </div>

            {canEditRoads ? (
              <label className="block border-2 border-dashed border-[#263D34] hover:border-[#00C99A] rounded-2xl p-8 text-center cursor-pointer bg-[#0B1713] transition">
                <Upload className="w-8 h-8 text-[#00C99A] mx-auto mb-2" />
                <p className="text-sm font-bold text-[#F5F7F6]">
                  {importFileName ? `Selected: ${importFileName}` : 'Choose a .csv or .kml file to parse and validate'}
                </p>
                <p className="text-xs text-[#A5B5AE] mt-1">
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
              <div className="p-4 rounded-xl bg-[#0B1713] border border-[#263D34] text-xs text-[#A5B5AE]">
                Only authenticated District Administrators or State Administrators can commit bulk CSV/KML road imports.
              </div>
            )}

            {importPreview && (
              <div className="bg-[#0B1713] border border-[#00C99A]/40 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display font-bold text-sm text-[#A6FFE0]">
                    Import Validation Preview ({importType.toUpperCase()})
                  </h4>
                  <button
                    type="button"
                    disabled={importing || importPreview.records.length === 0}
                    onClick={handleCommitImport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs font-bold disabled:opacity-50"
                  >
                    <Database className="w-4 h-4" />
                    {importing
                      ? 'Importing Batch...'
                      : `Commit ${importPreview.records.length.toLocaleString()} Unique Roads`}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
                  <div className="bg-[#101C18] rounded-xl p-2.5 border border-[#263D34]">
                    <p className="text-[#A5B5AE] text-[10px]">Rows Read</p>
                    <p className="font-bold text-[#F5F7F6] text-base">{importPreview.stats.totalRowsRead}</p>
                  </div>
                  <div className="bg-[#101C18] rounded-xl p-2.5 border border-[#263D34]">
                    <p className="text-[#A5B5AE] text-[10px]">Ready to Import</p>
                    <p className="font-bold text-[#A6FFE0] text-base">{importPreview.stats.importedCount}</p>
                  </div>
                  <div className="bg-[#101C18] rounded-xl p-2.5 border border-[#263D34]">
                    <p className="text-[#A5B5AE] text-[10px]">Verified</p>
                    <p className="font-bold text-[#00C99A] text-base">{importPreview.stats.verifiedCount}</p>
                  </div>
                  <div className="bg-[#101C18] rounded-xl p-2.5 border border-[#263D34]">
                    <p className="text-[#A5B5AE] text-[10px]">Pending Verif.</p>
                    <p className="font-bold text-[#FBBF24] text-base">{importPreview.stats.pendingCount}</p>
                  </div>
                  <div className="bg-[#101C18] rounded-xl p-2.5 border border-[#263D34]">
                    <p className="text-[#A5B5AE] text-[10px]">Duplicates Skipped</p>
                    <p className="font-bold text-[#A5B5AE] text-base">{importPreview.stats.duplicatesSkipped}</p>
                  </div>
                  <div className="bg-[#101C18] rounded-xl p-2.5 border border-[#263D34]">
                    <p className="text-[#A5B5AE] text-[10px]">Bad Coords Flagged</p>
                    <p className="font-bold text-[#F87171] text-base">{importPreview.stats.invalidCoordsSkipped}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Tracked Data Sources Table */}
          <div className="bg-[#101C18] rounded-2xl border border-[#263D34] shadow-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#263D34]">
              <h3 className="font-display font-bold text-base text-[#F5F7F6]">
                Registered Road Data Sources (`road_data_sources`)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1713] border-b border-[#263D34] text-[#A5B5AE] uppercase text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4">Source</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Import Status</th>
                    <th className="py-2.5 px-4 text-right">Records</th>
                    <th className="py-2.5 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263D34] text-[#F5F7F6]">
                  {data.dataSources.map((src) => (
                    <tr key={src.id}>
                      <td className="py-3 px-4 font-semibold text-[#F5F7F6]">
                        <a href={src.source_url} target="_blank" rel="noreferrer" className="hover:text-[#A6FFE0] inline-flex items-center gap-1">
                          {src.name}
                          <ExternalLink className="w-3 h-3 text-[#00C99A]" />
                        </a>
                      </td>
                      <td className="py-3 px-4 uppercase font-mono text-[11px] text-[#A5B5AE]">{src.source_type}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#00C99A]/15 text-[#A6FFE0] border border-[#00C99A]/35">
                          {src.import_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold">{(src.records_imported || 0).toLocaleString()}</td>
                      <td className="py-3 px-4 text-[#A5B5AE] max-w-md">{src.notes}</td>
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
