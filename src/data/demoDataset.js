import {
  ADMIN_DISTRICTS,
  CHENNAI_GENERAL_AREAS,
  POLICE_STATIONS,
  TAMIL_NADU_STATE,
  getPoliceHierarchyChain,
} from './tamilNaduHierarchy';

export const VEHICLE_CATEGORIES = [
  'Two-Wheeler',
  'Car',
  'Auto Rickshaw',
  'Bus',
  'Truck',
  'Van',
  'Bicycle',
  'Pedestrian Involvement',
  'Other',
];

export const ACCIDENT_TYPES = [
  'Head-on Collision',
  'Rear-end Collision',
  'Side Collision',
  'Vehicle Overturn',
  'Pedestrian Accident',
  'Hit and Run',
  'Collision with Stationary Object',
  'Other',
];

export const WEATHER_CONDITIONS = ['Clear', 'Rainy', 'Foggy', 'Cloudy', 'Other'];

export const ROAD_CONDITIONS = [
  'Dry',
  'Wet',
  'Damaged',
  'Under Construction',
  'Poor Visibility',
  'Other',
];

export const ROAD_TYPES = [
  'National Highway',
  'State Highway',
  'Urban Arterial',
  'Urban Ring Road',
  'District Major Road',
  'Rural / Feeder Road',
];

export const SEVERITY_LEVELS = ['Fatal', 'Grievous Injury', 'Minor Injury', 'No Injury'];

export const WORKFLOW_STATUSES = [
  'Draft',
  'Submitted',
  'Under Review',
  'Returned for Correction',
  'Approved',
  'Published',
  'Rejected',
];

export const TIME_PERIODS = ['Morning', 'Afternoon', 'Evening', 'Night'];
export const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const ROLE_LABELS = {
  public: 'Public Visitor',
  station_officer: 'Police Station Officer',
  zone_officer: 'Authorized Zone Officer',
  district_admin: 'District Administrator',
  state_admin: 'State Administrator',
};

// Demo accounts for local demonstration ONLY (SHA-256 digests only; NO plaintext passwords in frontend JS)
export const INITIAL_DEMO_USERS = [
  {
    id: 'usr-chennai-admin',
    username: 'chennai',
    email: 'chennai@tnpolice.demo',
    fullName: 'Chennai Administrator',
    designation: 'District Administrator — Chennai',
    badgeNumber: 'TN-DA-CHN-01',
    role: 'district_admin',
    stateId: 'state-tn',
    adminDistrictId: 'dist-chennai',
    policeZoneId: 'unit-zone-metro',
    policeStationId: null,
    permissions: { canCreate: true, canEdit: true, canApprove: true, canPublish: true },
    isDemoAccount: true,
    isActive: true,
    passwordSha256: 'ef797c8118f02dfb649607dd5d3f8c7623048c9c063d532cc95c5ed7a898a64f',
  },
  {
    id: 'usr-state-admin',
    username: 'tn_state_admin',
    email: 'tn_state_admin@tnpolice.demo',
    fullName: 'State Administrator (TN)',
    designation: 'Additional DGP — State Road Safety & Traffic Wing',
    badgeNumber: 'TN-HQ-001',
    role: 'state_admin',
    stateId: 'state-tn',
    adminDistrictId: null,
    policeZoneId: null,
    policeStationId: null,
    permissions: { canCreate: false, canEdit: false, canApprove: true, canPublish: true },
    isDemoAccount: true,
    isActive: true,
    passwordSha256: '82b436506fdb1ac24a57d22d8d927f9c64d431bd787816a38582cf396c34d12d',
  },
  {
    id: 'usr-zone-metro',
    username: 'metro_zone_cmd',
    email: 'metro_zone_cmd@tnpolice.demo',
    fullName: 'Metropolitan Zone Officer',
    designation: 'Joint Commissioner — Metro Traffic Zone',
    badgeNumber: 'TN-ZN-MTR-04',
    role: 'zone_officer',
    stateId: 'state-tn',
    adminDistrictId: 'dist-chennai',
    policeZoneId: 'unit-zone-metro',
    policeStationId: null,
    permissions: { canCreate: true, canEdit: true, canApprove: true, canPublish: false },
    isDemoAccount: true,
    isActive: true,
    passwordSha256: '82b436506fdb1ac24a57d22d8d927f9c64d431bd787816a38582cf396c34d12d',
  },
  {
    id: 'usr-station-anna-nagar',
    username: 'anna_nagar_tiw',
    email: 'anna_nagar_tiw@tnpolice.demo',
    fullName: 'Insp. R. Karthikeyan',
    designation: 'Station Officer — Anna Nagar TIW',
    badgeNumber: 'TN-TIW-ANR-14',
    role: 'station_officer',
    stateId: 'state-tn',
    adminDistrictId: 'dist-chennai',
    policeZoneId: 'unit-zone-metro',
    policeStationId: 'ps-chn-anna-nagar',
    permissions: { canCreate: true, canEdit: true, canApprove: false, canPublish: false },
    isDemoAccount: true,
    isActive: true,
    passwordSha256: 'c2eee1472b6a319fe4c63a6f722a717555e315a1b4126e0745f2fa278803eb4b',
  },
  {
    id: 'usr-station-guindy',
    username: 'guindy_tiw',
    email: 'guindy_tiw@tnpolice.demo',
    fullName: 'Insp. M. Priya Dharshini',
    designation: 'Station Officer — Guindy & Velachery TIW',
    badgeNumber: 'TN-TIW-GND-09',
    role: 'station_officer',
    stateId: 'state-tn',
    adminDistrictId: 'dist-chennai',
    policeZoneId: 'unit-zone-metro',
    policeStationId: 'ps-chn-guindy',
    permissions: { canCreate: true, canEdit: true, canApprove: false, canPublish: false },
    isDemoAccount: true,
    isActive: true,
    passwordSha256: 'c2eee1472b6a319fe4c63a6f722a717555e315a1b4126e0745f2fa278803eb4b',
  },
];

// Fast deterministic integer PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

export function getTimePeriodFromHour(hour) {
  if (hour >= 5 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  if (hour >= 17 && hour < 21) return 'Evening';
  return 'Night';
}

export function computeSeverity(fatalityCount, injuredCount) {
  if (fatalityCount > 0) return 'Fatal';
  if (injuredCount >= 3) return 'Grievous Injury';
  if (injuredCount >= 1) return 'Minor Injury';
  return 'No Injury';
}

// Reproducible 5,040+ fictional accident records across 2023-01-01 to 2026-12-13 (never future-dated!)
export function buildInitialDemoDataset() {
  const rand = mulberry32(20261214);
  const records = [];
  const auditLogs = [];
  const notifications = [];

  // Reference end date: 2026-12-13 (current local date is 2026-12-14; strictly <= 2026-12-13)
  const startMs = Date.UTC(2023, 0, 1);
  const endMs = Date.UTC(2026, 11, 13);
  const daySpan = Math.floor((endMs - startMs) / 86400000);

  // Weighted district counts totaling 5,040 records (Chennai richer ~580 records)
  const HIGH_TRAFFIC = new Set([
    'dist-coimbatore',
    'dist-madurai',
    'dist-chengalpattu',
    'dist-salem',
    'dist-tiruchirappalli',
    'dist-tiruppur',
    'dist-kancheepuram',
    'dist-erode',
    'dist-vellore',
    'dist-krishnagiri',
    'dist-thiruvallur',
  ]);

  let seq = 1;

  ADMIN_DISTRICTS.forEach((district) => {
    const stations = POLICE_STATIONS.filter((s) => s.adminDistrictId === district.id);
    const countForDistrict =
      district.id === 'dist-chennai' ? 580 : HIGH_TRAFFIC.has(district.id) ? 160 : 104;

    for (let i = 0; i < countForDistrict; i++) {
      const r1 = rand();
      // Bias slightly towards recent years (2025-2026) for realistic trend monitoring
      const dayOffset = Math.floor(Math.pow(r1, 0.85) * daySpan);
      const dt = new Date(startMs + dayOffset * 86400000);
      const year = dt.getUTCFullYear();
      const month = dt.getUTCMonth() + 1;
      const day = dt.getUTCDate();
      const dateStr = `${year}-${pad2(month)}-${pad2(day)}`;
      const dayOfWeek = DAYS_OF_WEEK[dt.getUTCDay()];

      const hour = Math.floor(rand() * 24);
      const minute = Math.floor(rand() * 12) * 5;
      const timeStr = `${pad2(hour)}:${pad2(minute)}`;
      const timePeriod = getTimePeriodFromHour(hour);

      let station = stations[Math.floor(rand() * stations.length)] || POLICE_STATIONS[0];
      let generalLocation = `${district.headquarters} Central`;
      let roadName = `${district.name} Main Highway`;
      let roadType = ROAD_TYPES[Math.floor(rand() * ROAD_TYPES.length)];
      let approxLat = district.lat + (rand() - 0.5) * 0.08;
      let approxLng = district.lng + (rand() - 0.5) * 0.08;

      if (district.id === 'dist-chennai') {
        const area = CHENNAI_GENERAL_AREAS[Math.floor(rand() * CHENNAI_GENERAL_AREAS.length)];
        generalLocation = area.name;
        roadName = area.road;
        roadType = area.roadType;
        approxLat = area.lat + (rand() - 0.5) * 0.012;
        approxLng = area.lng + (rand() - 0.5) * 0.012;
        station = POLICE_STATIONS.find((s) => s.id === area.stationId) || station;
      } else {
        const subAreas = [
          `${district.headquarters} Town`,
          `${district.name} Bypass Corridor`,
          `${district.name} Bus Terminus Zone`,
          `${district.name} Outer Ring`,
        ];
        generalLocation = subAreas[Math.floor(rand() * subAreas.length)];
      }

      // Weighted vehicle categories (Two-Wheeler & Car prominent)
      const vRoll = rand();
      const primaryVeh =
        vRoll < 0.42
          ? 'Two-Wheeler'
          : vRoll < 0.64
          ? 'Car'
          : vRoll < 0.75
          ? 'Truck'
          : vRoll < 0.84
          ? 'Bus'
          : vRoll < 0.91
          ? 'Auto Rickshaw'
          : vRoll < 0.96
          ? 'Van'
          : 'Pedestrian Involvement';

      const vehiclesInvolved = rand() < 0.14 ? 3 : rand() < 0.72 ? 2 : 1;
      const secondaryVeh =
        vehiclesInvolved > 1
          ? VEHICLE_CATEGORIES[Math.floor(rand() * 6)]
          : null;
      const vehicleCategories =
        secondaryVeh && secondaryVeh !== primaryVeh ? [primaryVeh, secondaryVeh] : [primaryVeh];

      const accidentType =
        primaryVeh === 'Pedestrian Involvement'
          ? 'Pedestrian Accident'
          : ACCIDENT_TYPES[Math.floor(rand() * ACCIDENT_TYPES.length)];

      // Monsoon season (Oct-Dec) higher rainy probability
      const isMonsoon = month >= 10 && month <= 12;
      const weatherRoll = rand();
      const weatherConditions =
        isMonsoon && weatherRoll < 0.42
          ? 'Rainy'
          : weatherRoll < 0.68
          ? 'Clear'
          : weatherRoll < 0.82
          ? 'Cloudy'
          : weatherRoll < 0.92
          ? 'Rainy'
          : 'Foggy';

      const roadConditions =
        weatherConditions === 'Rainy'
          ? rand() < 0.75
            ? 'Wet'
            : 'Damaged'
          : rand() < 0.72
          ? 'Dry'
          : ROAD_CONDITIONS[Math.floor(rand() * ROAD_CONDITIONS.length)];

      const fatRoll = rand();
      const fatalityCount = fatRoll < 0.88 ? 0 : fatRoll < 0.97 ? 1 : 2;
      const injuredCount =
        fatalityCount > 0
          ? 1 + Math.floor(rand() * 3)
          : rand() < 0.12
          ? 0
          : 1 + Math.floor(rand() * 4);
      const severity = computeSeverity(fatalityCount, injuredCount);

      // Workflow status: ~92% Published (so public portal has rich 4,600+ records), ~8% in active police workflow
      let workflowStatus = 'Published';
      const stRoll = rand();
      if (dateStr >= '2026-11-15') {
        workflowStatus =
          stRoll < 0.18
            ? 'Draft'
            : stRoll < 0.38
            ? 'Submitted'
            : stRoll < 0.52
            ? 'Under Review'
            : stRoll < 0.60
            ? 'Returned for Correction'
            : stRoll < 0.68
            ? 'Approved'
            : 'Published';
      } else if (stRoll < 0.02) {
        workflowStatus = 'Submitted';
      }

      const isPublished = workflowStatus === 'Published';
      const idStr = String(seq++).padStart(6, '0');
      const accidentId = `TN-${district.code}-${year}-${idStr}`;
      const publicId = `PUB-${district.code}-${year}-${idStr}`;

      const chain = getPoliceHierarchyChain(station.circleId);
      const policeZoneId = chain.find((c) => c.unitType === 'zone')?.id || 'unit-zone-metro';

      const publicSummary = `[Fictional Demo Summary] ${vehiclesInvolved} vehicle(s) (${vehicleCategories.join(
        ' and '
      )}) involved in a ${accidentType.toLowerCase()} in ${generalLocation}, ${
        district.name
      } during ${weatherConditions.toLowerCase()} weather on ${roadConditions.toLowerCase()} road conditions.`;

      const internalDescription = `[POLICE INTERNAL DEMO NOTE] Station: ${station.name}. Corridor: ${roadName}. Responder log filed; traffic flow restored and site clearance documented. (No personal PII stored.)`;

      const ts = `${dateStr}T${timeStr}:00.000Z`;

      records.push({
        id: `rec-${idStr}`,
        accidentId,
        publicId,
        stateId: TAMIL_NADU_STATE.id,
        adminDistrictId: district.id,
        policeZoneId,
        policeStationId: station.id,
        accidentDate: dateStr,
        accidentTime: timeStr,
        timePeriod,
        dayOfWeek,
        generalLocation,
        roadName,
        roadType,
        approxLat: Number(approxLat.toFixed(4)),
        approxLng: Number(approxLng.toFixed(4)),
        vehicleCategories,
        vehicleCategory: vehicleCategories.join(' & '),
        accidentType,
        weatherConditions,
        roadConditions,
        vehiclesInvolved,
        injuredCount,
        fatalityCount,
        severity,
        publicSummary,
        internalDescription,
        workflowStatus,
        isPublished,
        publishedAt: isPublished ? ts : null,
        reportingOfficerName: `Duty Officer (${station.stationCode})`,
        reportingOfficerId:
          station.id === 'ps-chn-anna-nagar'
            ? 'usr-station-anna-nagar'
            : station.id === 'ps-chn-guindy'
            ? 'usr-station-guindy'
            : 'usr-chennai-admin',
        version: 1,
        correctionReason: null,
        revisions: [],
        createdAt: ts,
        updatedAt: ts,
        isDemoData: true,
      });
    }
  });

  // Sort newest first
  records.sort((a, b) =>
    `${b.accidentDate}T${b.accidentTime}`.localeCompare(`${a.accidentDate}T${a.accidentTime}`)
  );

  // Seed initial audit logs & notifications from latest 18 records
  records.slice(0, 18).forEach((rec, idx) => {
    auditLogs.push({
      id: `audit-seed-${idx + 1}`,
      accidentRecordId: rec.id,
      accidentId: rec.accidentId,
      adminDistrictId: rec.adminDistrictId,
      policeZoneId: rec.policeZoneId,
      policeStationId: rec.policeStationId,
      action: rec.isPublished ? 'PUBLISH' : rec.workflowStatus === 'Draft' ? 'CREATE' : 'SUBMIT',
      actorName: rec.reportingOfficerName,
      actorRole: 'station_officer',
      summary: rec.isPublished
        ? `Published sanitized summary for ${rec.accidentId} (${rec.generalLocation})`
        : `Logged ${rec.accidentId} with status "${rec.workflowStatus}"`,
      previousValues: null,
      newValues: { workflowStatus: rec.workflowStatus, severity: rec.severity },
      createdAt: rec.updatedAt,
    });
  });

  records
    .filter((r) => r.workflowStatus === 'Submitted' || r.workflowStatus === 'Returned for Correction')
    .slice(0, 10)
    .forEach((rec, idx) => {
      notifications.push({
        id: `notif-seed-${idx + 1}`,
        adminDistrictId: rec.adminDistrictId,
        policeStationId: rec.policeStationId,
        accidentRecordId: rec.id,
        accidentId: rec.accidentId,
        title:
          rec.workflowStatus === 'Returned for Correction'
            ? `Returned for Correction: ${rec.accidentId}`
            : `Pending Approval: ${rec.accidentId}`,
        message: `${rec.generalLocation} — ${rec.accidentType} (${rec.severity})`,
        isRead: false,
        createdAt: rec.updatedAt,
      });
    });

  return { records, auditLogs, notifications };
}
