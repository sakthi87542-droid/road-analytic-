import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { ADMIN_DISTRICTS, POLICE_STATIONS } from '../data/tamilNaduHierarchy';
import { REPORT_STATUSES, VEHICLE_CATEGORIES } from '../data/demoAccidents';

export const DEFAULT_FILTERS = {
  year: 'ALL',
  dateFrom: '',
  dateTo: '',
  districtId: 'ALL',
  stationId: 'ALL',
  vehicleCategory: 'ALL',
  status: 'ALL',
};

export function applyFilters(records, filters, globalSearch = '') {
  const q = (globalSearch || '').trim().toLowerCase();
  return records.filter((r) => {
    if (filters.year !== 'ALL' && !r.accidentDate.startsWith(filters.year)) return false;
    if (filters.dateFrom && r.accidentDate < filters.dateFrom) return false;
    if (filters.dateTo && r.accidentDate > filters.dateTo) return false;
    if (filters.districtId !== 'ALL' && r.adminDistrictId !== filters.districtId) return false;
    if (filters.stationId !== 'ALL' && r.policeStationId !== filters.stationId) return false;
    if (filters.vehicleCategory !== 'ALL' && r.vehicleCategory !== filters.vehicleCategory) return false;
    if (filters.status !== 'ALL' && r.reportStatus !== filters.status) return false;

    if (q) {
      const stationName = POLICE_STATIONS.find((s) => s.id === r.policeStationId)?.name || '';
      const districtName = ADMIN_DISTRICTS.find((d) => d.id === r.adminDistrictId)?.name || '';
      const haystack = `${r.accidentId} ${r.accidentLocation} ${r.vehicleCategory} ${r.accidentType} ${r.reportingOfficer} ${stationName} ${districtName}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export default function FilterBar({ user, filters, onChange, onReset }) {
  const canPickDistrict = user.role === 'state_admin';
  const canPickStation = user.role !== 'station_officer';

  const effectiveDistrictId =
    user.role === 'state_admin' ? filters.districtId : user.adminDistrictId;

  const availableStations = POLICE_STATIONS.filter((s) =>
    effectiveDistrictId && effectiveDistrictId !== 'ALL' ? s.adminDistrictId === effectiveDistrictId : true
  );

  function updateField(field, value) {
    const next = { ...filters, [field]: value };
    if (field === 'districtId') {
      next.stationId = 'ALL';
    }
    onChange(next);
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-navy-900 font-semibold text-sm">
          <Filter className="w-4 h-4 text-navy-700" />
          <span>Interactive Analytics &amp; Record Filters</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">Year</label>
          <select
            value={filters.year}
            onChange={(e) => updateField('year', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:border-navy-600 outline-none"
          >
            <option value="ALL">All Years (2023–2026)</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
            <option value="2023">2023</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">From Date</label>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => updateField('dateFrom', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:border-navy-600 outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">To Date</label>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => updateField('dateTo', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:border-navy-600 outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">District</label>
          <select
            value={canPickDistrict ? filters.districtId : user.adminDistrictId}
            disabled={!canPickDistrict}
            onChange={(e) => updateField('districtId', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white disabled:bg-slate-100 disabled:text-slate-600 focus:border-navy-600 outline-none"
          >
            {canPickDistrict && <option value="ALL">All 38 Districts</option>}
            {ADMIN_DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.number}. {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">Police Station</label>
          <select
            value={canPickStation ? filters.stationId : user.policeStationId}
            disabled={!canPickStation}
            onChange={(e) => updateField('stationId', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white disabled:bg-slate-100 disabled:text-slate-600 focus:border-navy-600 outline-none"
          >
            {canPickStation && <option value="ALL">All Stations in Scope</option>}
            {availableStations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">Vehicle Category</label>
          <select
            value={filters.vehicleCategory}
            onChange={(e) => updateField('vehicleCategory', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:border-navy-600 outline-none"
          >
            <option value="ALL">All Vehicle Types</option>
            {VEHICLE_CATEGORIES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">Status</label>
          <select
            value={filters.status}
            onChange={(e) => updateField('status', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:border-navy-600 outline-none"
          >
            <option value="ALL">All Statuses</option>
            {REPORT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
