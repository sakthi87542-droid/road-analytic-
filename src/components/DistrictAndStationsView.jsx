import React, { useMemo, useState } from 'react';
import { Building2, ChevronRight, GitBranch, MapPin, Shield } from 'lucide-react';
import {
  ADMIN_DISTRICTS,
  POLICE_STATIONS,
  POLICE_UNITS,
  getDistrictName,
  getPoliceHierarchyChain,
} from '../data/tamilNaduHierarchy';

export function DistrictAnalysisView({ user, records, onFilterByDistrict }) {
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [searchDistrict, setSearchDistrict] = useState('');

  const scopedDistricts = useMemo(() => {
    const base =
      user.role === 'state_admin'
        ? ADMIN_DISTRICTS
        : ADMIN_DISTRICTS.filter((d) => d.id === user.adminDistrictId);

    return base
      .filter((d) => (regionFilter === 'ALL' ? true : d.region.includes(regionFilter)))
      .filter((d) => d.name.toLowerCase().includes(searchDistrict.trim().toLowerCase()))
      .map((d) => {
        const dRecords = records.filter((r) => r.adminDistrictId === d.id);
        const stations = POLICE_STATIONS.filter((s) => s.adminDistrictId === d.id);
        return {
          ...d,
          accidents: dRecords.length,
          fatalities: dRecords.reduce((s, r) => s + (r.fatalityCount || 0), 0),
          injured: dRecords.reduce((s, r) => s + (r.injuredCount || 0), 0),
          stationCount: stations.length,
        };
      });
  }, [user, records, regionFilter, searchDistrict]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-display font-bold text-navy-950 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-navy-700" />
              {user.role === 'state_admin'
                ? 'Tamil Nadu — All 38 Administrative Districts Analysis'
                : `${getDistrictName(user.adminDistrictId)} District Detailed Analysis`}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              District-level accident counts, fatalities, injuries, and mapped police stations (Fictional Demo Data)
            </p>
          </div>

          {user.role === 'state_admin' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={searchDistrict}
                onChange={(e) => setSearchDistrict(e.target.value)}
                placeholder="Search district..."
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-navy-600"
              />
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white outline-none focus:border-navy-600"
              >
                <option value="ALL">All Regions</option>
                <option value="North">North</option>
                <option value="Central">Central</option>
                <option value="West">West</option>
                <option value="South">South</option>
              </select>
            </div>
          )}
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Administrative District</th>
                <th className="py-3 px-4">Code / Region</th>
                <th className="py-3 px-4">Headquarters</th>
                <th className="py-3 px-4">Mapped Stations</th>
                <th className="py-3 px-4">Accidents</th>
                <th className="py-3 px-4">Fatalities</th>
                <th className="py-3 px-4">Injured</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedDistricts.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 text-slate-500 font-medium">{d.number}</td>
                  <td className="py-2.5 px-4 font-semibold text-navy-950">{d.name}</td>
                  <td className="py-2.5 px-4 text-slate-600">
                    <span className="font-mono font-semibold">{d.code}</span> &bull; {d.region}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{d.headquarters}</td>
                  <td className="py-2.5 px-4 font-medium">{d.stationCount}</td>
                  <td className="py-2.5 px-4 font-bold text-navy-900">{d.accidents}</td>
                  <td className="py-2.5 px-4 font-semibold text-red-600">{d.fatalities}</td>
                  <td className="py-2.5 px-4 font-semibold text-amber-700">{d.injured}</td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onFilterByDistrict(d.id)}
                      className="text-navy-800 font-semibold hover:underline"
                    >
                      View Records
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function PoliceStationsView({ user, records }) {
  const [selectedZone, setSelectedZone] = useState('ALL');
  const [stationSearch, setStationSearch] = useState('');

  const zones = POLICE_UNITS.filter((u) => u.unitType === 'zone');

  const scopedStations = useMemo(() => {
    const base =
      user.role === 'state_admin'
        ? POLICE_STATIONS
        : POLICE_STATIONS.filter((s) => s.adminDistrictId === user.adminDistrictId);

    return base
      .map((s) => {
        const chain = getPoliceHierarchyChain(s.circleId);
        const zone = chain.find((c) => c.unitType === 'zone');
        const rangeOrComm = chain.find((c) => c.unitType === 'commissionerate' || c.unitType === 'range');
        const policeDistrict = chain.find((c) => c.unitType === 'police_district');
        const subdivision = chain.find((c) => c.unitType === 'subdivision');
        const circle = chain.find((c) => c.unitType === 'circle');

        const stRecords = records.filter((r) => r.policeStationId === s.id);
        const pending = stRecords.filter((r) => r.reportStatus === 'Draft' || r.reportStatus === 'Submitted').length;
        const verified = stRecords.filter((r) => r.reportStatus === 'Verified' || r.reportStatus === 'Closed').length;

        return {
          ...s,
          zone,
          rangeOrComm,
          policeDistrict,
          subdivision,
          circle,
          totalReports: stRecords.length,
          pending,
          verified,
          fatalities: stRecords.reduce((sum, r) => sum + (r.fatalityCount || 0), 0),
        };
      })
      .filter((s) => (selectedZone === 'ALL' ? true : s.zone?.id === selectedZone))
      .filter((s) =>
        `${s.name} ${s.stationCode} ${getDistrictName(s.adminDistrictId)} ${s.rangeOrComm?.name || ''}`
          .toLowerCase()
          .includes(stationSearch.trim().toLowerCase())
      );
  }, [user, records, selectedZone, stationSearch]);

  return (
    <div className="space-y-6">
      {/* Flexible Hierarchy Explainer */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <h2 className="text-lg font-display font-bold text-navy-950 flex items-center gap-2">
          <GitBranch className="w-5 h-5 text-navy-700" />
          Flexible Tamil Nadu Police Administrative Hierarchy
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Administrative districts and police jurisdictions do <strong>not</strong> follow a strict 1:1 mapping. For
          example, Chennai administrative district includes stations policed by <strong>Greater Chennai</strong>,{' '}
          <strong>Avadi</strong>, and <strong>Tambaram</strong> Police Commissionerates.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          {[
            'Tamil Nadu State',
            'Police Zone',
            'Range / Commissionerate',
            'Police District',
            'Subdivision',
            'Circle',
            'Police Station',
          ].map((tier, idx, arr) => (
            <React.Fragment key={tier}>
              <span className="px-3 py-1.5 rounded-lg bg-navy-50 text-navy-900 border border-navy-200 font-semibold flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-navy-700" />
                {tier}
              </span>
              {idx < arr.length - 1 && <ChevronRight className="w-4 h-4 text-slate-400" />}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Station Reporting Performance Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display font-bold text-base text-navy-950 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-navy-700" />
              Police Station Reporting Status ({scopedStations.length} stations)
            </h3>
            <p className="text-xs text-slate-500">
              Monitor submissions, pending reviews, and police command mappings
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={stationSearch}
              onChange={(e) => setStationSearch(e.target.value)}
              placeholder="Search station or commissionerate..."
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-navy-600"
            />
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white outline-none focus:border-navy-600"
            >
              <option value="ALL">All Police Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="py-3 px-4">Station &amp; Code</th>
                <th className="py-3 px-4">Admin District</th>
                <th className="py-3 px-4">Range / Commissionerate</th>
                <th className="py-3 px-4">Police District &rarr; Circle</th>
                <th className="py-3 px-4">Reports</th>
                <th className="py-3 px-4">Verified / Pending</th>
                <th className="py-3 px-4">Fatalities</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedStations.map((st) => (
                <tr key={st.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <span className="font-semibold text-navy-950 block">{st.name}</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {st.stationCode} &bull; {st.stationType}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    {getDistrictName(st.adminDistrictId)}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-medium text-slate-800 block">{st.rangeOrComm?.name}</span>
                    {st.jurisdictionNote?.includes('Non-1:1') && (
                      <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                        Cross-Jurisdiction Overlap
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {st.policeDistrict?.name} &rarr; {st.subdivision?.name} &rarr; {st.circle?.name}
                  </td>
                  <td className="py-3 px-4 font-bold text-navy-900">{st.totalReports}</td>
                  <td className="py-3 px-4">
                    <span className="text-emerald-700 font-semibold">{st.verified} Verified</span> /{' '}
                    <span className="text-amber-700 font-semibold">{st.pending} Pending</span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-red-600">{st.fatalities}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
