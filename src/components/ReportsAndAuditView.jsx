import React, { useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  History,
  ShieldAlert,
} from 'lucide-react';
import { getDistrictName, getStationById } from '../data/tamilNaduHierarchy';
import { ROLE_LABELS } from '../data/demoUsers';
import { exportAccidentsToCSV, exportAccidentsToPDF } from '../utils/exportUtils';

export function ReportsView({ user, records }) {
  const [reportType, setReportType] = useState('comprehensive');

  const scopeLabel =
    user.role === 'state_admin'
      ? 'Tamil Nadu Statewide (All 38 Districts)'
      : user.role === 'district_admin'
      ? `${getDistrictName(user.adminDistrictId)} District`
      : getStationById(user.policeStationId)?.name || 'Police Station';

  const targetRecords =
    reportType === 'fatal_only'
      ? records.filter((r) => r.fatalityCount > 0)
      : reportType === 'pending_only'
      ? records.filter((r) => r.reportStatus === 'Draft' || r.reportStatus === 'Submitted' || r.reportStatus === 'Under Review')
      : records;

  const reportTitles = {
    comprehensive: 'Comprehensive Road Accident Statistical Report',
    fatal_only: 'Fatal Accidents & High-Severity Incident Report',
    pending_only: 'Pending Review & Station Submission Status Report',
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg sm:text-xl font-display font-bold text-navy-950 flex items-center gap-2">
              <FileText className="w-5 h-5 text-navy-700" />
              Official Report Generator (CSV &amp; PDF)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Export authorized accident statistics for {scopeLabel} &bull; Fictional Demo Data
            </p>
          </div>
          <span className="px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
            {targetRecords.length} Records Ready for Export
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              id: 'comprehensive',
              title: 'Comprehensive Incident Report',
              desc: 'All filtered accident records, casualties, weather, road conditions, and station details.',
            },
            {
              id: 'fatal_only',
              title: 'Fatal & High-Risk Report',
              desc: 'Only incidents with 1 or more fatalities for blackspot and enforcement reviews.',
            },
            {
              id: 'pending_only',
              title: 'Station Submission Status Report',
              desc: 'Draft, Submitted, and Under Review records requiring supervisory verification.',
            },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setReportType(preset.id)}
              className={`text-left p-4 rounded-xl border transition ${
                reportType === preset.id
                  ? 'border-navy-700 bg-navy-50/70 ring-2 ring-navy-600/20'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <p className="font-semibold text-sm text-navy-950">{preset.title}</p>
              <p className="text-xs text-slate-500 mt-1">{preset.desc}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-slate-200">
          <div className="text-xs text-slate-600">
            <p>
              <strong>Selected Preset:</strong> {reportTitles[reportType]}
            </p>
            <p className="mt-0.5">
              <strong>Matching Records:</strong> {targetRecords.length} &bull;{' '}
              <strong>Fatalities:</strong> {targetRecords.reduce((s, r) => s + r.fatalityCount, 0)} &bull;{' '}
              <strong>Injured:</strong> {targetRecords.reduce((s, r) => s + r.injuredCount, 0)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={targetRecords.length === 0}
              onClick={() => exportAccidentsToCSV(targetRecords, `tn_${reportType}_report`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs sm:text-sm font-semibold text-slate-800"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              Download CSV Spreadsheet
            </button>
            <button
              type="button"
              disabled={targetRecords.length === 0}
              onClick={() =>
                exportAccidentsToPDF(targetRecords, {
                  title: reportTitles[reportType],
                  scopeLabel,
                  generatedBy: user.fullName,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 disabled:opacity-40 text-xs sm:text-sm font-semibold text-white"
            >
              <Download className="w-4 h-4" />
              Download Official PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuditHistoryView({ auditLogs }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-display font-bold text-navy-950 flex items-center gap-2">
            <History className="w-5 h-5 text-navy-700" />
            Accident Record Audit History ({auditLogs.length} events)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Immutable trail recording every CREATE and UPDATE action within your authorized scope
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-50 text-navy-800 border border-navy-200 text-xs font-semibold">
          <ShieldAlert className="w-3.5 h-3.5" />
          Audit Logging Enabled
        </span>
      </div>

      {auditLogs.length === 0 ? (
        <p className="text-sm text-slate-500 py-8 text-center">No audit events recorded in your scope yet.</p>
      ) : (
        <div className="space-y-3">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-slate-200 p-4 hover:bg-slate-50/70 transition flex flex-wrap items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      log.action === 'CREATE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-sky-100 text-sky-800'
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="font-mono text-xs font-bold text-navy-900">{log.accidentId}</span>
                  <span className="text-xs text-slate-500">
                    {getDistrictName(log.adminDistrictId)} &bull;{' '}
                    {getStationById(log.policeStationId)?.name || log.policeStationId}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-800">{log.summary}</p>
                <p className="text-[11px] text-slate-500">
                  Actor: <strong>{log.actorName}</strong> ({ROLE_LABELS[log.actorRole] || log.actorRole})
                </p>
              </div>
              <div className="text-[11px] text-slate-500 whitespace-nowrap">
                {new Date(log.createdAt).toLocaleString('en-IN')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
