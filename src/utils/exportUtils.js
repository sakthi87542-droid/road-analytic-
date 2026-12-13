import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getDistrictName, getStationById } from '../data/tamilNaduHierarchy';

function escapeCsv(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAccidentsToCSV(records, filenamePrefix = 'tn_accident_report') {
  const headers = [
    'Accident ID',
    'State',
    'District',
    'Police Station',
    'Date',
    'Time',
    'Location',
    'Vehicle Category',
    'Accident Type',
    'Weather',
    'Road Conditions',
    'Vehicles Involved',
    'Injured',
    'Fatalities',
    'Status',
    'Reporting Officer',
    'Demo Data',
  ];

  const rows = records.map((r) => [
    r.accidentId,
    'Tamil Nadu',
    getDistrictName(r.adminDistrictId),
    getStationById(r.policeStationId)?.name || r.policeStationId,
    r.accidentDate,
    r.accidentTime,
    r.accidentLocation,
    r.vehicleCategory,
    r.accidentType,
    r.weatherConditions,
    r.roadConditions,
    r.vehiclesInvolved,
    r.injuredCount,
    r.fatalityCount,
    r.reportStatus,
    r.reportingOfficer,
    r.isDemoData ? 'YES (DEMO)' : 'NO',
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAccidentsToPDF(records, options = {}) {
  const {
    title = 'Tamil Nadu Road Accident Analysis Report',
    scopeLabel = 'Statewide — Tamil Nadu',
    generatedBy = 'Authorized Officer',
  } = options;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Official Navy Header Banner
  doc.setFillColor(11, 23, 51);
  doc.rect(0, 0, pageWidth, 74, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('TAMIL NADU ROAD ACCIDENT ANALYSIS & POLICE MONITORING SYSTEM', 32, 30);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`${title}  |  Scope: ${scopeLabel}`, 32, 48);
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}  |  Officer: ${generatedBy}  |  Fictional Demo Dataset`, 32, 62);

  // Summary Stats Strip
  const totalAccidents = records.length;
  const totalFatalities = records.reduce((s, r) => s + (r.fatalityCount || 0), 0);
  const totalInjured = records.reduce((s, r) => s + (r.injuredCount || 0), 0);
  const verifiedCount = records.filter((r) => r.reportStatus === 'Verified' || r.reportStatus === 'Closed').length;

  doc.setFillColor(241, 245, 249);
  doc.rect(32, 88, pageWidth - 64, 40, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Accidents: ${totalAccidents}`, 48, 112);
  doc.text(`Total Fatalities: ${totalFatalities}`, 210, 112);
  doc.text(`Total Injured: ${totalInjured}`, 375, 112);
  doc.text(`Verified / Closed: ${verifiedCount}`, 530, 112);

  autoTable(doc, {
    startY: 142,
    head: [[
      'Accident ID',
      'Date & Time',
      'District',
      'Police Station',
      'Location',
      'Vehicle',
      'Fatal',
      'Injured',
      'Status',
    ]],
    body: records.map((r) => [
      r.accidentId,
      `${r.accidentDate} ${r.accidentTime}`,
      getDistrictName(r.adminDistrictId),
      getStationById(r.policeStationId)?.name || r.policeStationId,
      r.accidentLocation,
      r.vehicleCategory,
      String(r.fatalityCount),
      String(r.injuredCount),
      r.reportStatus,
    ]),
    styles: {
      fontSize: 8,
      cellPadding: 5,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [19, 36, 74],
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 32, right: 32 },
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Tamil Nadu Police Traffic Monitoring Portal (Demo Data) — Page ${i} of ${pageCount}`,
      32,
      doc.internal.pageSize.getHeight() - 18
    );
  }

  doc.save(`tn_road_accident_report_${new Date().toISOString().slice(0, 10)}.pdf`);
}
