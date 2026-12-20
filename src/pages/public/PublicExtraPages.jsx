import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  Lock,
  PhoneCall,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { CHENNAI_GENERAL_AREAS } from '../../data/tamilNaduHierarchy';
import { usePublicData } from '../../context/PublicDataContext';
import {
  exportRecordsToCSV,
  exportRecordsToExcel,
  exportRecordsToPDF,
} from '../../utils/exportUtils';

export function PublicReportsPage() {
  const { records, loading } = usePublicData();
  const [areaName, setAreaName] = useState('ALL');
  const [year, setYear] = useState('ALL');
  const [reportPreset, setReportPreset] = useState('chennai_summary');

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (areaName !== 'ALL' && r.generalLocation !== areaName) return false;
      if (year !== 'ALL' && !r.accidentDate.startsWith(year)) return false;
      if (reportPreset === 'fatal_summary' && (r.fatalityCount || 0) === 0) return false;
      return true;
    });
  }, [records, areaName, year, reportPreset]);

  const areaLabel = areaName === 'ALL' ? 'All Chennai Areas (10 Zones)' : `${areaName}, Chennai`;

  const presetTitles = {
    chennai_summary: 'Chennai Road Accident Statistical Summary',
    area_summary: 'Chennai Area-Wise Road Accident Report',
    monthly_report: 'Chennai Monthly Road Accident Trend Report',
    yearly_report: 'Chennai Yearly Road Accident Analysis Report',
    vehicle_report: 'Chennai Vehicle Category Involvement Report',
    fatal_summary: 'Chennai Fatal Incidents Safety Awareness Report',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6"
    >
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36] flex items-center gap-2">
          <FileText className="w-6 h-6 text-[#2563EB]" />
          Chennai Public Statistical Reports
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Download sanitized Chennai public reports in PDF, CSV, or Excel format, or print a clean summary.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase text-[#64748B] mb-1">Report Type</label>
            <select value={reportPreset} onChange={(e) => setReportPreset(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
              <option value="chennai_summary">Chennai Accident Summary</option>
              <option value="area_summary">Chennai Area-Wise Summary</option>
              <option value="monthly_report">Monthly Accident Report</option>
              <option value="yearly_report">Yearly Accident Report</option>
              <option value="vehicle_report">Vehicle Category Report</option>
              <option value="fatal_summary">Fatal Accidents Summary</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-[#64748B] mb-1">Chennai Area Filter</label>
            <select value={areaName} onChange={(e) => setAreaName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
              <option value="ALL">All Chennai Areas</option>
              {CHENNAI_GENERAL_AREAS.map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-[#64748B] mb-1">Year Filter</label>
            <select value={year} onChange={(e) => setYear(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
              <option value="ALL">All Years (2023–2026)</option>
              {['2026', '2025', '2024', '2023'].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>

        <div className="bg-[#F4F7FB] rounded-xl p-4 border border-slate-200 text-xs sm:text-sm flex flex-wrap justify-between gap-4">
          {loading ? (
            <span className="text-[#64748B]">Loading Chennai published statistics...</span>
          ) : (
            <>
              <span><strong>Filtered Published Records:</strong> {filtered.length.toLocaleString('en-IN')}</span>
              <span><strong>Fatalities:</strong> {filtered.reduce((s, r) => s + r.fatalityCount, 0).toLocaleString('en-IN')}</span>
              <span><strong>Injuries:</strong> {filtered.reduce((s, r) => s + r.injuredCount, 0).toLocaleString('en-IN')}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => exportRecordsToPDF(filtered, { title: presetTitles[reportPreset], selectedDistrict: areaLabel, dateRange: year === 'ALL' ? '2023–2026' : year })} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#071B36] hover:bg-[#123B70] text-white text-xs sm:text-sm font-semibold">
            <Download className="w-4 h-4" /> Download Official PDF
          </button>
          <button type="button" onClick={() => exportRecordsToCSV(filtered, { filenamePrefix: `chennai_${reportPreset}` })} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold">
            <FileSpreadsheet className="w-4 h-4 text-[#16A34A]" /> Download CSV
          </button>
          <button type="button" onClick={() => exportRecordsToExcel(filtered, { filenamePrefix: `chennai_${reportPreset}` })} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold">
            <FileSpreadsheet className="w-4 h-4 text-[#0D9488]" /> Download Excel (.xlsx)
          </button>
          <button type="button" onClick={() => window.print()} className="no-print inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold">
            <Printer className="w-4 h-4" /> Print Page
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export function RoadSafetyPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">
        Chennai Road Safety &amp; Emergency Awareness
      </h1>
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
        <PhoneCall className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" />
        <div className="text-sm text-[#14213D] space-y-1">
          <p className="font-bold text-[#DC2626]">Verified Indian Emergency Helplines</p>
          <p><strong>112</strong> — National Emergency Response Support System (Police, Fire &amp; Medical)</p>
          <p><strong>108</strong> — Emergency Medical Ambulance Service</p>
          <p><strong>1033</strong> — NHAI National Highway 24/7 Road Accident &amp; Breakdown Helpline</p>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4 text-sm">
        {[
          ['Two-Wheeler Helmets', 'Wear BIS/ISI-certified helmets with chin straps fastened; ensure pillion riders also wear helmets.'],
          ['Seat Belts & Child Safety', 'All front and rear passengers should wear seat belts on Chennai arterial roads and highways.'],
          ['Monsoon & Night Driving', 'Reduce speed on wet Chennai roads, use low-beam headlights in rain/fog, and maintain safe braking distance.'],
          ['Zero Distraction & Fatigue', 'Do not use handheld phones or drive drowsy; stop safely off the carriageway.'],
        ].map(([title, body]) => (
          <div key={title} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="font-display font-bold text-base text-[#071B36]">{title}</h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1.5 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
        <span className="px-3 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
          Academic Demonstration Project — Fictional Data
        </span>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">
          About Chennai Road Safety &amp; Accident Intelligence Portal
        </h1>
        <p className="text-sm text-[#14213D] leading-relaxed">
          Developed as a full-stack college internship project focused on Chennai, this platform separates a public
          road safety information portal from a role-restricted Chennai police workflow portal backed by PostgreSQL Row Level Security (RLS).
        </p>
        <div className="bg-[#F4F7FB] rounded-xl p-4 border border-slate-200 text-xs space-y-1.5 text-[#64748B]">
          <p><strong className="text-[#071B36]">Technology Stack:</strong> React, Vite, Tailwind CSS, React Router, Chart.js, Leaflet / React-Leaflet, React Hook Form + Zod, jsPDF, SheetJS (xlsx), and Supabase (PostgreSQL + Auth + RLS).</p>
          <p><strong className="text-[#071B36]">Map Boundary Attribution:</strong> Chennai district boundary derived from community open shapefile data (<code>datta07/INDIAN-SHAPEFILES</code>) and OpenStreetMap tiles via Leaflet.</p>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
        <h1 className="text-2xl font-display font-bold text-[#071B36] flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#0D9488]" />
          Public Data Privacy &amp; Security Architecture
        </h1>
        <p className="text-sm text-[#14213D] leading-relaxed">
          Public visitors only query the sanitized <code>published_accident_records</code> table for Chennai. Internal officer notes,
          station assignments, unpublished drafts, and personal identifiers are strictly excluded and protected by PostgreSQL RLS.
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#64748B] space-y-1.5">
          <li>No victim names, phone numbers, Aadhaar IDs, residential addresses, or vehicle registration plates are collected.</li>
          <li>Chennai maps display generalized public area centroids rather than exact sensitive coordinates.</li>
          <li>Only authorized Chennai Police Administrators can approve and publish sanitized summaries.</li>
        </ul>
      </div>
    </div>
  );
}

export function UnauthorizedPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border border-red-200 p-8 max-w-md w-full text-center space-y-4 shadow-sm">
        <ShieldAlert className="w-12 h-12 text-[#DC2626] mx-auto" />
        <h1 className="text-2xl font-display font-bold text-[#071B36]">Unauthorized Access</h1>
        <p className="text-sm text-[#64748B]">Your authenticated role does not permit viewing or modifying this resource.</p>
        <div className="flex justify-center gap-3">
          <Link to="/" className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold">Public Home</Link>
          <Link to="/police/login" className="px-4 py-2 rounded-lg bg-[#071B36] text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Police Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4 shadow-sm">
        <Info className="w-12 h-12 text-[#2563EB] mx-auto" />
        <h1 className="text-2xl font-display font-bold text-[#071B36]">404 — Page Not Found</h1>
        <p className="text-sm text-[#64748B]">The page you requested does not exist on this portal.</p>
        <Link to="/" className="inline-block px-5 py-2.5 rounded-lg bg-[#071B36] text-white text-sm font-semibold">
          Return to Public Homepage
        </Link>
      </div>
    </div>
  );
}
