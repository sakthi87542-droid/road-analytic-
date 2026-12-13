import { ADMIN_DISTRICTS, POLICE_STATIONS, TAMIL_NADU_STATE } from './tamilNaduHierarchy';

export const VEHICLE_CATEGORIES = [
  'Two-Wheeler',
  'Car / Sedan / SUV',
  'Bus (MTC / TNSTC / Private)',
  'Heavy Truck / Lorry',
  'Auto-Rickshaw / Three-Wheeler',
  'Light Commercial Vehicle (LCV)',
  'Pedestrian / Bicycle',
];

export const ACCIDENT_TYPES = [
  'Head-on Collision',
  'Rear-end Collision',
  'Side-impact / T-bone',
  'Pedestrian Hit',
  'Hit and Run',
  'Skidding / Loss of Control',
  'Multi-vehicle Pile-up',
];

export const WEATHER_CONDITIONS = [
  'Clear / Dry',
  'Light Rain',
  'Heavy Monsoon Rain',
  'Fog / Low Visibility',
  'Overcast / Humid',
  'High Wind',
];

export const ROAD_CONDITIONS = [
  'Dry & Paved',
  'Wet / Slippery',
  'Potholes / Uneven Surface',
  'Under Construction / Diversion',
  'Poor Street Lighting',
  'Sharp Curve / Ghat Section',
];

export const REPORT_STATUSES = ['Draft', 'Submitted', 'Under Review', 'Verified', 'Closed'];

const CHENNAI_CORRIDORS = [
  { stationId: 'ps-chn-guindy', location: 'Kathipara Flyover Loop, Guindy' },
  { stationId: 'ps-chn-guindy', location: 'GST Road near Guindy Industrial Estate' },
  { stationId: 'ps-chn-anna-nagar', location: 'Anna Nagar Roundtana, 2nd Avenue' },
  { stationId: 'ps-chn-anna-nagar', location: 'Thirumangalam Flyover Junction' },
  { stationId: 'ps-chn-koyambedu', location: 'Koyambedu CMBT 100 Feet Road Signal' },
  { stationId: 'ps-chn-koyambedu', location: 'Poonamallee High Road near Rohini Theatre' },
  { stationId: 'ps-chn-adyar', location: 'Sardar Patel Road, Madhya Kailash Junction' },
  { stationId: 'ps-chn-adyar', location: 'LB Road near Adyar Depot' },
  { stationId: 'ps-chn-tnagar', location: 'Anna Salai near Nandanam Signal' },
  { stationId: 'ps-chn-tnagar', location: 'Usman Road Flyover Approach, T. Nagar' },
  { stationId: 'ps-chn-kilpauk', location: 'Poonamallee High Road near Kilpauk Medical College' },
  { stationId: 'ps-chn-triplicane', location: 'Kamarajar Salai near Marina Lighthouse' },
  { stationId: 'ps-chn-washermenpet', location: 'Ennore High Road near Thiruvottiyur Toll' },
  { stationId: 'ps-chn-madhavaram', location: 'Madhavaram Milk Colony Bypass NH-16' },
  { stationId: 'ps-chn-sholinganallur', location: 'OMR Rajiv Gandhi Salai, Sholinganallur Signal' },
];

const DISTRICT_HIGHWAY_SPOTS = {
  'dist-coimbatore': ['Avinashi Road Hopes College Junction', 'L&T Bypass Neelambur Interchange', 'Ukkadam Sungam Bypass'],
  'dist-madurai': ['Mattuthavani Ring Road Junction', 'Thirumangalam NH-44 Toll Approach', 'Goripalayam Junction'],
  'dist-tiruchirappalli': ['Trichy-Chennai NH-38 Samayapuram Toll', 'Central Bus Stand Roundabout', 'Thuvakudi BHEL Highway'],
  'dist-salem': ['Salem Five Roads Junction', 'Omalur NH-44 Bypass', 'Kondalampatti Roundabout'],
  'dist-chengalpattu': ['Tambaram Perungalathur GST Road', 'Paranur Toll Plaza NH-32', 'OMR Kelambakkam Junction'],
  'dist-kancheepuram': ['Sriperumbudur NH-48 Industrial Corridor', 'Walajabad Bypass Junction'],
  'dist-tiruppur': ['Avinashi NH-544 Chengapalli Stretch', 'Kangeyam Road Cross'],
  'dist-erode': ['Perundurai NH-544 Bypass', 'Bhavani Sagar Main Road'],
  'dist-vellore': ['Katpadi Chittor Bus Stand Junction', 'Pallikonda NH-48 Toll Stretch'],
  'dist-krishnagiri': ['Hosur SIPCOT NH-44 Flyover', 'Krishnagiri Rayakottai Bypass'],
  'dist-tirunelveli': ['Vannarpettai Junction', 'Nanguneri NH-44 Four-Lane'],
  'dist-thoothukkudi': ['Harbour Express Road Korampallam', 'Ettayapuram Road Junction'],
  'dist-viluppuram': ['Tindivanam NH-32 Bypass', 'Vikravandi Toll Approach'],
  'dist-thanjavur': ['Medical College Road Junction', 'Vallam Bypass NH-83'],
  'dist-dindigul': ['Dindigul-Madurai NH-44 Bypass', 'Oddanchatram Highway Cross'],
  'dist-nilgiris': ['Coonoor-Mettupalayam Ghat Hairpin Bend 6', 'Ooty Charring Cross'],
};

const OFFICER_NAMES = [
  'Insp. R. Karthikeyan',
  'Insp. M. Priya Dharshini',
  'SI V. Senthilkumar',
  'SI T. Nithya',
  'Insp. S. Balasubramanian',
  'SI K. Rajendran',
  'Insp. A. Kavitha',
  'SI P. Muruganandam',
];

// Deterministic pseudo-random helper so demo data stays consistent across reloads
function seededRand(seed) {
  let x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function pick(arr, seed) {
  return arr[Math.floor(seededRand(seed) * arr.length)];
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function buildInitialDemoAccidents() {
  const records = [];
  let seq = 1;

  // 1. Handcrafted & rich Chennai records (2024 - 2026) so Chennai District Admin dashboard is super realistic
  const chennaiDates = [
    '2026-12-11', '2026-12-08', '2026-12-03', '2026-11-26', '2026-11-19', '2026-11-12', '2026-11-04',
    '2026-10-28', '2026-10-17', '2026-10-09', '2026-09-24', '2026-09-14', '2026-09-02', '2026-08-21',
    '2026-08-11', '2026-07-29', '2026-07-15', '2026-06-19', '2026-06-06', '2026-05-22', '2026-05-08',
    '2026-04-25', '2026-04-10', '2026-03-27', '2026-03-11', '2026-02-19', '2026-02-04', '2026-01-23',
    '2026-01-09', '2025-12-18', '2025-11-25', '2025-10-14', '2025-09-07', '2025-08-19', '2025-07-11',
    '2025-05-29', '2025-04-14', '2025-02-20', '2024-11-28', '2024-09-15', '2024-06-10', '2024-03-04',
    '2023-11-12', '2023-07-22', '2023-02-18',
  ];

  chennaiDates.forEach((dateStr, idx) => {
    const corridor = CHENNAI_CORRIDORS[idx % CHENNAI_CORRIDORS.length];
    const station = POLICE_STATIONS.find((s) => s.id === corridor.stationId);
    const vehicleCategory = pick(VEHICLE_CATEGORIES, idx * 7 + 3);
    const accidentType = pick(ACCIDENT_TYPES, idx * 11 + 5);
    const isMonsoon = dateStr.slice(5, 7) === '10' || dateStr.slice(5, 7) === '11' || dateStr.slice(5, 7) === '12';
    const weather = isMonsoon && seededRand(idx + 9) > 0.45 ? pick(['Light Rain', 'Heavy Monsoon Rain', 'Overcast / Humid'], idx + 2) : pick(WEATHER_CONDITIONS, idx * 3 + 1);
    const roadCondition = weather.includes('Rain') ? 'Wet / Slippery' : pick(ROAD_CONDITIONS, idx * 5 + 2);
    const fatalities = seededRand(idx + 31) > 0.72 ? (seededRand(idx + 41) > 0.85 ? 2 : 1) : 0;
    const injured = fatalities > 0 ? 1 + Math.floor(seededRand(idx + 53) * 3) : 1 + Math.floor(seededRand(idx + 59) * 4);
    const vehiclesInvolved = accidentType === 'Multi-vehicle Pile-up' ? 3 + Math.floor(seededRand(idx + 17) * 2) : accidentType === 'Pedestrian Hit' ? 1 : 2;
    const hour = 6 + Math.floor(seededRand(idx + 71) * 16);
    const min = Math.floor(seededRand(idx + 73) * 12) * 5;
    const status = idx < 4 ? 'Submitted' : idx < 8 ? 'Under Review' : idx % 9 === 0 ? 'Draft' : 'Verified';
    const year = dateStr.slice(0, 4);
    const accidentId = `TN-ACC-${year}-CHN-${String(seq++).padStart(4, '0')}`;

    records.push({
      id: `rec-${seq}`,
      accidentId,
      stateId: TAMIL_NADU_STATE.id,
      adminDistrictId: 'dist-chennai',
      policeStationId: station.id,
      accidentDate: dateStr,
      accidentTime: `${pad2(hour)}:${pad2(min)}`,
      accidentLocation: corridor.location,
      vehicleCategory,
      accidentType,
      weatherConditions: weather,
      roadConditions: roadCondition,
      vehiclesInvolved,
      injuredCount: injured,
      fatalityCount: fatalities,
      description: `[DEMO DATA] ${accidentType} involving ${vehicleCategory.toLowerCase()} reported near ${corridor.location}. Traffic team cleared carriageway and logged FIR/CSR details.`,
      reportStatus: status,
      reportingOfficer: OFFICER_NAMES[idx % OFFICER_NAMES.length],
      createdAt: `${dateStr}T${pad2(hour)}:${pad2(min)}:00.000Z`,
      updatedAt: `${dateStr}T${pad2(Math.min(23, hour + 1))}:${pad2(min)}:00.000Z`,
      isDemoData: true,
    });
  });

  // 2. Generate 3-4 realistic records for EVERY remaining district (37 districts) across 2023-2026
  const years = ['2023', '2024', '2025', '2026'];
  ADMIN_DISTRICTS.filter((d) => d.id !== 'dist-chennai').forEach((district, dIdx) => {
    const station = POLICE_STATIONS.find((s) => s.adminDistrictId === district.id) || POLICE_STATIONS[0];
    const spots = DISTRICT_HIGHWAY_SPOTS[district.id] || [
      `${district.headquarters} Bypass NH Junction`,
      `${district.name} Bus Stand Main Road`,
      `${district.name} Outer Ring Crossing`,
    ];

    const recordCount = ['dist-coimbatore', 'dist-madurai', 'dist-chengalpattu', 'dist-salem', 'dist-tiruchirappalli', 'dist-tiruppur'].includes(district.id)
      ? 5
      : 3;

    for (let j = 0; j < recordCount; j++) {
      const seed = dIdx * 17 + j * 13 + 7;
      const year = years[(dIdx + j) % years.length];
      const month = 1 + Math.floor(seededRand(seed + 1) * 12);
      const day = 1 + Math.floor(seededRand(seed + 2) * 27);
      const dateStr = `${year}-${pad2(month)}-${pad2(day)}`;
      const hour = 5 + Math.floor(seededRand(seed + 3) * 18);
      const min = Math.floor(seededRand(seed + 4) * 12) * 5;
      const location = spots[j % spots.length];
      const vehicleCategory = pick(VEHICLE_CATEGORIES, seed + 5);
      const accidentType = pick(ACCIDENT_TYPES, seed + 6);
      const weather = pick(WEATHER_CONDITIONS, seed + 7);
      const roadCondition = pick(ROAD_CONDITIONS, seed + 8);
      const fatalities = seededRand(seed + 9) > 0.65 ? (seededRand(seed + 10) > 0.85 ? 2 : 1) : 0;
      const injured = 1 + Math.floor(seededRand(seed + 11) * 4);
      const vehiclesInvolved = accidentType === 'Pedestrian Hit' ? 1 : 2;
      const status = year === '2026' && j === 0 ? 'Submitted' : year === '2026' && j === 1 ? 'Under Review' : 'Verified';
      const accidentId = `TN-ACC-${year}-${district.code}-${String(seq++).padStart(4, '0')}`;

      records.push({
        id: `rec-${seq}`,
        accidentId,
        stateId: TAMIL_NADU_STATE.id,
        adminDistrictId: district.id,
        policeStationId: station.id,
        accidentDate: dateStr,
        accidentTime: `${pad2(hour)}:${pad2(min)}`,
        accidentLocation: location,
        vehicleCategory,
        accidentType,
        weatherConditions: weather,
        roadConditions: roadCondition,
        vehiclesInvolved,
        injuredCount: injured,
        fatalityCount: fatalities,
        description: `[DEMO DATA] ${accidentType} involving ${vehicleCategory.toLowerCase()} at ${location}, ${district.name} district. Initial site inspection completed.`,
        reportStatus: status,
        reportingOfficer: OFFICER_NAMES[(dIdx + j) % OFFICER_NAMES.length],
        createdAt: `${dateStr}T${pad2(hour)}:${pad2(min)}:00.000Z`,
        updatedAt: `${dateStr}T${pad2(Math.min(23, hour + 1))}:${pad2(min)}:00.000Z`,
        isDemoData: true,
      });
    }
  });

  // Sort newest first
  return records.sort((a, b) => `${b.accidentDate}T${b.accidentTime}`.localeCompare(`${a.accidentDate}T${a.accidentTime}`));
}

export function buildInitialAuditLogs(records) {
  return records.slice(0, 12).map((r, i) => ({
    id: `audit-init-${i + 1}`,
    accidentRecordId: r.id,
    accidentId: r.accidentId,
    adminDistrictId: r.adminDistrictId,
    policeStationId: r.policeStationId,
    action: i % 3 === 0 ? 'UPDATE' : 'CREATE',
    actorName: r.reportingOfficer,
    actorRole: 'station_officer',
    summary:
      i % 3 === 0
        ? `Updated status to "${r.reportStatus}" and verified casualty counts (${r.fatalityCount} fatal, ${r.injuredCount} injured)`
        : `Registered new accident record ${r.accidentId} at ${r.accidentLocation}`,
    changedFields: i % 3 === 0 ? ['reportStatus', 'injuredCount'] : ['all'],
    createdAt: r.updatedAt,
  }));
}
