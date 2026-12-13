import React, { useState } from 'react';
import {
  CheckCircle,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Send,
  X,
} from 'lucide-react';
import { getDistrictName, getPoliceHierarchyChain, getStationById } from '../data/tamilNaduHierarchy';
import { exportAccidentsToCSV, exportAccidentsToPDF } from '../utils/exportUtils';

const STATUS_BADGE = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Submitted: 'bg-sky-50 text-sky-800 border-sky-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  Verified: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Closed: 'bg-navy-50 text-navy-800 border-navy-200',
};

export default function AccidentRecordsTable({
  records,
  user,
  onEditRecord,
  onQuickStatusUpdate,
}) {
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const totalPages = Math.max(1, Math.ceil(records.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = records.slice((safePage - 1) * pageSize, safePage * pageSize);

  const scopeLabel =
    user.role === 'state_admin'
      ? 'Tamil Nadu Statewide'
      : user.role === 'district_admin'
      ? `${getDistrictName(user.adminDistrictId)} District`
      : getStationById(user.policeStationId)?.name || 'Police Station';

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base text-navy-950">
            Road Accident Registry ({records.length} records)
          </h3>
          <p className="text-xs text-slate-500">
            Showing records authorized for your role scope &bull; Fictional Demo Data
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportAccidentsToCSV(records)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportAccidentsToPDF(records, {
                scopeLabel,
                generatedBy: user.fullName,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
            <tr>
              <th className="py-3 px-4">Accident ID</th>
              <th className="py-3 px-4">Date &amp; Time</th>
              <th className="py-3 px-4">District &amp; Station</th>
              <th className="py-3 px-4">Location &amp; Type</th>
              <th className="py-3 px-4">Vehicle</th>
              <th className="py-3 px-4">Casualties</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-500">
                  No matching accident records found.
                </td>
              </tr>
            ) : (
              pageRows.map((rec) => {
                const station = getStationById(rec.policeStationId);
                return (
                  <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-mono font-semibold text-navy-900 whitespace-nowrap">
                      {rec.accidentId}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                      <span className="font-medium block">{rec.accidentDate}</span>
                      <span className="text-[11px] text-slate-500">{rec.accidentTime} hrs</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800 block">
                        {getDistrictName(rec.adminDistrictId)}
                      </span>
                      <span className="text-[11px] text-slate-500 block truncate max-w-[200px]">
                        {station?.name || rec.policeStationId}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-slate-800 block truncate max-w-[220px]">
                        {rec.accidentLocation}
                      </span>
                      <span className="text-[11px] text-slate-500">{rec.accidentType}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{rec.vehicleCategory}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            rec.fatalityCount > 0 ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {rec.fatalityCount} Fatal
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold">
                          {rec.injuredCount} Inj
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                          STATUS_BADGE[rec.reportStatus] || STATUS_BADGE.Submitted
                        }`}
                      >
                        {rec.reportStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(rec)}
                          title="View Details"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditRecord(rec)}
                          title="Edit Record"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-navy-50 hover:text-navy-900"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {rec.reportStatus === 'Draft' && (
                          <button
                            type="button"
                            onClick={() => onQuickStatusUpdate(rec, 'Submitted')}
                            title="Submit Report"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold"
                          >
                            <Send className="w-3 h-3" />
                            Submit
                          </button>
                        )}
                        {user.role !== 'station_officer' && rec.reportStatus === 'Submitted' && (
                          <button
                            type="button"
                            onClick={() => onQuickStatusUpdate(rec, 'Verified')}
                            title="Verify Report"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                          >
                            <CheckCircle className="w-3 h-3" />
                            Verify
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40 hover:bg-slate-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-navy-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-navy-200">
                  Tamil Nadu Road Accident Case File
                </p>
                <h4 className="font-display font-bold text-lg">{selectedRecord.accidentId}</h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs sm:text-sm max-h-[75vh] overflow-y-auto">
              {(() => {
                const st = getStationById(selectedRecord.policeStationId);
                const chain = st ? getPoliceHierarchyChain(st.circleId) : [];
                return (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs">
                    <p className="font-semibold text-navy-900 mb-1">Police Administrative Hierarchy:</p>
                    <p className="text-slate-700">
                      Tamil Nadu &rarr; {chain.map((c) => c.name).join(' → ')} &rarr;{' '}
                      <strong>{st?.name}</strong>
                    </p>
                    {st?.jurisdictionNote && (
                      <p className="text-slate-500 mt-1">{st.jurisdictionNote}</p>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Administrative District</span>
                  <span className="font-semibold text-slate-900">
                    {getDistrictName(selectedRecord.adminDistrictId)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Date &amp; Time</span>
                  <span className="font-semibold text-slate-900">
                    {selectedRecord.accidentDate} at {selectedRecord.accidentTime} hrs
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Accident Location</span>
                  <span className="font-semibold text-slate-900">{selectedRecord.accidentLocation}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Vehicle Category</span>
                  <span className="font-semibold text-slate-900">{selectedRecord.vehicleCategory}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Accident Type</span>
                  <span className="font-semibold text-slate-900">{selectedRecord.accidentType}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Weather / Road</span>
                  <span className="font-semibold text-slate-900">
                    {selectedRecord.weatherConditions} / {selectedRecord.roadConditions}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Vehicles / Injured / Fatalities</span>
                  <span className="font-semibold text-slate-900">
                    {selectedRecord.vehiclesInvolved} Vehicles &bull; {selectedRecord.injuredCount} Injured &bull;{' '}
                    <span className="text-red-600">{selectedRecord.fatalityCount} Fatal</span>
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Reporting Officer</span>
                  <span className="font-semibold text-slate-900">{selectedRecord.reportingOfficer}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Report Status</span>
                  <span className="font-semibold text-navy-900">{selectedRecord.reportStatus}</span>
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-500 block mb-1">Incident Description</span>
                <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  {selectedRecord.description}
                </p>
              </div>
            </div>
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const rec = selectedRecord;
                  setSelectedRecord(null);
                  onEditRecord(rec);
                }}
                className="px-4 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
              >
                Edit This Record
              </button>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
