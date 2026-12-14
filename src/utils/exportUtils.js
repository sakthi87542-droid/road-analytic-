import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { getDistrictName, getStationById } from '../data/tamilNaduHierarchy';

function escapeCsv(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRecordsToCSV(records, options = {}) {
  const { isPoliceMode = false, filenamePrefix = 'tn_road_safety_report' } = options;

  const headers = isPoliceMode
    ? [
        'Accident ID',
        'Public ID',
        'District',
        'Police Station',
        'Date',
        'Time',
        'General Location',
        'Road Name',
        'Vehicles',
        'Accident Type',
        'Weather',
        'Road Condition',
        'Injured',
        'Fatalities',
        'Severity',
        'Workflow Status',
        'Reporting Officer',
      ]
    : [
        'Public ID',
        'District',
        'Date',
        'Time Period',
        'General Location',
        'Vehicle Categories',
        'Accident Type',
        'Weather',
        'Road Condition',
        'Vehicles Involved',
        'Injured',
        'Fatalities',
        'Severity',
        'Public Summary',
        'Data Notice',
      ];

  const rows = records.map((r) =>
    isPoliceMode
      ? [
          r.accidentId,
          r.publicId,
          getDistrictName(r.adminDistrictId),
          getStationById(r.policeStationId)?.name || r.policeStationId,
          r.accidentDate,
          r.accidentTime,
          r.generalLocation,
          r.roadName,
          r.vehicleCategory,
          r.accidentType,
          r.weatherConditions,
          r.roadConditions,
          r.injuredCount,
          r.fatalityCount,
          r.severity,
          r.workflowStatus,
          r.reportingOfficerName,
        ]
      : [
          r.publicId,
          getDistrictName(r.adminDistrictId),
          r.accidentDate,
          r.timePeriod,
          r.generalLocation,
          r.vehicleCategory,
          r.accidentType,
          r.weatherConditions,
          r.roadConditions,
          r.vehiclesInvolved,
          r.injuredCount,
          r.fatalityCount,
          r.severity,
          r.publicSummary,
          'Fictional Academic Demo Data',
        ]
  );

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

export function exportRecordsToExcel(records, options = {}) {
  const { isPoliceMode = false, filenamePrefix = 'tn_road_safety_report' } = options;
  const rows = records.map((r) =>
    isPoliceMode
      ? {
          'Accident ID': r.accidentId,
          District: getDistrictName(r.adminDistrictId),
          'Police Station': getStationById(r.policeStationId)?.name || r.policeStationId,
          Date: r.accidentDate,
          Time: r.accidentTime,
          Location: r.generalLocation,
          Vehicles: r.vehicleCategory,
          Type: r.accidentType,
          Injured: r.injuredCount,
          Fatalities: r.fatalityCount,
          Severity: r.severity,
          Status: r.workflowStatus,
        }
      : {
          'Public ID': r.publicId,
          District: getDistrictName(r.adminDistrictId),
          Date: r.accidentDate,
          'Time Period': r.timePeriod,
          'General Location': r.generalLocation,
          Vehicles: r.vehicleCategory,
          Type: r.accidentType,
          Weather: r.weatherConditions,
          'Road Condition': r.roadConditions,
          Injured: r.injuredCount,
          Fatalities: r.fatalityCount,
          Severity: r.severity,
        }
  );

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Accident Report');
  XLSX.writeFile(wb, `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportRecordsToPDF(records, options = {}) {
  const {
    title = 'Tamil Nadu Road Safety & Accident Summary Report',
    selectedDistrict = 'All 38 Districts (Tamil Nadu)',
    dateRange = 'All Recorded Periods',
    generatedBy = 'Public Information Portal',
    isPoliceMode = false,
  } = options;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header Banner
  doc.setFillColor(7, 27, 54);
  doc.rect(0, 0, pageWidth, 80, 'F');

  // Original shield emblem drawn directly in PDF vector primitives
  doc.setFillColor(13, 148, 136);
  doc.circle(48, 40, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('TN', 40, 44);

  doc.setFontSize(15);
  doc.text('TN ROAD SAFETY — ROAD ACCIDENT INTELLIGENCE PORTAL', 76, 30);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`${title}  |  District Scope: ${selectedDistrict}`, 76, 48);
  doc.text(`Date Range: ${dateRange}  |  Generated: ${new Date().toLocaleString('en-IN')}  |  Source: ${generatedBy}`, 76, 64);

  // Summary Metrics Strip
  const totalAcc = records.length;
  const totalFat = records.reduce((s, r) => s + (r.fatalityCount || 0), 0);
  const totalInj = records.reduce((s, r) => s + (r.injuredCount || 0), 0);
  const fatalAcc = records.filter((r) => (r.fatalityCount || 0) > 0).length;

  doc.setFillColor(244, 247, 251);
  doc.rect(32, 94, pageWidth - 64, 42, 'F');
  doc.setTextColor(20, 33, 61);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Accidents: ${totalAcc.toLocaleString('en-IN')}`, 48, 119);
  doc.text(`Fatal Accidents: ${fatalAcc.toLocaleString('en-IN')}`, 220, 119);
  doc.text(`Total Fatalities: ${totalFat.toLocaleString('en-IN')}`, 395, 119);
  doc.text(`Total Injured: ${totalInj.toLocaleString('en-IN')}`, 565, 119);

  // Simple Vehicle Distribution Bar drawn in PDF
  const vehCounts = new Map();
  records.forEach((r) => {
    const v = r.vehicleCategories?.[0] || 'Other';
    vehCounts.set(v, (vehCounts.get(v) || 0) + 1);
  });
  const topVehs = Array.from(vehCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (topVehs.length > 0) {
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('Top Vehicle Categories:', 32, 154);
    let xCursor = 150;
    topVehs.forEach(([v, cnt]) => {
      const pct = ((cnt / (totalAcc || 1)) * 100).toFixed(0);
      doc.setFillColor(216, 227, 244);
      doc.roundedRect(xCursor, 142, 122, 18, 3, 3, 'F');
      doc.setTextColor(7, 27, 54);
      doc.text(`${v.slice(0, 14)}: ${pct}%`, xCursor + 6, 154);
      xCursor += 130;
    });
  }

  // Export up to 300 rows in PDF for crisp performance
  const tableRecords = records.slice(0, 300);

  autoTable(doc, {
    startY: 172,
    head: [
      isPoliceMode
        ? ['Accident ID', 'Date', 'District', 'Station', 'Location', 'Vehicles', 'Fatal', 'Injured', 'Status']
        : ['Public ID', 'Date', 'District', 'General Location', 'Vehicles', 'Type', 'Fatal', 'Injured', 'Severity'],
    ],
    body: tableRecords.map((r) =>
      isPoliceMode
        ? [
            r.accidentId,
            r.accidentDate,
            getDistrictName(r.adminDistrictId),
            getStationById(r.policeStationId)?.name || '',
            r.generalLocation,
            r.vehicleCategory,
            String(r.fatalityCount),
            String(r.injuredCount),
            r.workflowStatus,
          ]
        : [
            r.publicId,
            r.accidentDate,
            getDistrictName(r.adminDistrictId),
            r.generalLocation,
            r.vehicleCategory,
            r.accidentType,
            String(r.fatalityCount),
            String(r.injuredCount),
            r.severity,
          ]
    ),
    styles: { fontSize: 7.5, cellPadding: 4 },
    headStyles: { fillColor: [7, 27, 54], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 32, right: 32 },
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    // Academic Demonstration Watermark Footer
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `ACADEMIC DEMONSTRATION PROJECT — FICTIONAL DATA  |  Showing ${tableRecords.length} of ${records.length} filtered records  |  Page ${i} of ${pageCount}`,
      32,
      pageHeight - 16
    );
  }

  doc.save(`tn_road_safety_report_${new Date().toISOString().slice(0, 10)}.pdf`);
}
