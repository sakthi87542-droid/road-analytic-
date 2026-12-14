/**
 * Greater Chennai Corporation (GCC) Road Import Parsers, Spatial Matchers & CSV Exporter
 * Supports OpenCity Chennai Street Names CSV, Chennai Road Centerline KML, and custom GCC CSVs.
 * Never invents missing coordinates, lane counts, or ward boundaries.
 */

export const GCC_ROAD_CATEGORIES = [
  'National Highways',
  'State Highways',
  'Bus Route Roads',
  'Corporation Roads',
  'Interior Roads',
  'Main Roads',
  'Residential Streets',
  'Service Roads',
  'Junctions',
];

export const GCC_ZONES_META = [
  { zone_number: 1, zone_name: 'Thiruvottiyur', ward_range: 'Wards 1–14', ward_start: 1, ward_end: 14 },
  { zone_number: 2, zone_name: 'Manali', ward_range: 'Wards 15–22', ward_start: 15, ward_end: 22 },
  { zone_number: 3, zone_name: 'Madhavaram', ward_range: 'Wards 23–33', ward_start: 23, ward_end: 33 },
  { zone_number: 4, zone_name: 'Tondiarpet', ward_range: 'Wards 34–48', ward_start: 34, ward_end: 48 },
  { zone_number: 5, zone_name: 'Royapuram', ward_range: 'Wards 49–63', ward_start: 49, ward_end: 63 },
  { zone_number: 6, zone_name: 'Thiru-Vi-Ka Nagar', ward_range: 'Wards 64–78', ward_start: 64, ward_end: 78 },
  { zone_number: 7, zone_name: 'Ambattur', ward_range: 'Wards 79–93', ward_start: 79, ward_end: 93 },
  { zone_number: 8, zone_name: 'Anna Nagar', ward_range: 'Wards 94–108', ward_start: 94, ward_end: 108 },
  { zone_number: 9, zone_name: 'Teynampet', ward_range: 'Wards 109–126', ward_start: 109, ward_end: 126 },
  { zone_number: 10, zone_name: 'Kodambakkam', ward_range: 'Wards 127–142', ward_start: 127, ward_end: 142 },
  { zone_number: 11, zone_name: 'Valasaravakkam', ward_range: 'Wards 143–155', ward_start: 143, ward_end: 155 },
  { zone_number: 12, zone_name: 'Alandur', ward_range: 'Wards 156–167', ward_start: 156, ward_end: 167 },
  { zone_number: 13, zone_name: 'Adyar', ward_range: 'Wards 168–180', ward_start: 168, ward_end: 180 },
  { zone_number: 14, zone_name: 'Perungudi', ward_range: 'Wards 181–191', ward_start: 181, ward_end: 191 },
  { zone_number: 15, zone_name: 'Sholinganallur', ward_range: 'Wards 192–200', ward_start: 192, ward_end: 200 },
];

export const CHENNAI_BOUNDS = {
  minLat: 12.75,
  maxLat: 13.35,
  minLng: 80.05,
  maxLng: 80.40,
};

export function isValidChennaiCoord(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    nLat >= CHENNAI_BOUNDS.minLat &&
    nLat <= CHENNAI_BOUNDS.maxLat &&
    nLng >= CHENNAI_BOUNDS.minLng &&
    nLng <= CHENNAI_BOUNDS.maxLng
  );
}

export function normalizeRoadName(name) {
  if (!name || typeof name !== 'string') return '';
  return name
    .trim()
    .toLowerCase()
    .replace(/\brd\.?\b/g, 'road')
    .replace(/\bst\.?\b/g, 'street')
    .replace(/\bave\.?\b/g, 'avenue')
    .replace(/\bjn\.?\b/g, 'junction')
    .replace(/\bsalai\b/g, 'salai')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function polylineLengthMeters(coords) {
  if (!Array.isArray(coords) || coords.length < 2) return null;
  let total = 0;
  for (let i = 1; i < coords.length; i += 1) {
    const [lat1, lng1] = coords[i - 1];
    const [lat2, lng2] = coords[i];
    if (Number.isFinite(lat1) && Number.isFinite(lng1) && Number.isFinite(lat2) && Number.isFinite(lng2)) {
      total += haversineMeters(lat1, lng1, lat2, lng2);
    }
  }
  return total > 0 ? Math.round(total * 10) / 10 : null;
}

export function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pointInGeoJSONGeometry(lng, lat, geometry) {
  if (!geometry || !geometry.coordinates) return false;
  if (geometry.type === 'Polygon') {
    const [outer, ...holes] = geometry.coordinates;
    if (!outer || !pointInRing(lng, lat, outer)) return false;
    return !holes.some((h) => pointInRing(lng, lat, h));
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((poly) => {
      const [outer, ...holes] = poly;
      if (!outer || !pointInRing(lng, lat, outer)) return false;
      return !holes.some((h) => pointInRing(lng, lat, h));
    });
  }
  return false;
}

export function matchZoneFromGeoJSON(lat, lng, zonesGeoJson) {
  if (!isValidChennaiCoord(lat, lng) || !zonesGeoJson?.features) return null;
  for (const feat of zonesGeoJson.features) {
    if (pointInGeoJSONGeometry(Number(lng), Number(lat), feat.geometry)) {
      const zn = Number(feat.properties?.zone_number || 0);
      const zname = feat.properties?.zone_name || GCC_ZONES_META.find((z) => z.zone_number === zn)?.zone_name || null;
      if (zn >= 1 && zn <= 15) {
        return { zone_number: zn, zone_name: zname };
      }
    }
  }
  return null;
}

export function inferZoneFromWard(wardNumber) {
  const wn = Number(wardNumber);
  if (!Number.isInteger(wn) || wn < 1 || wn > 200) return null;
  return GCC_ZONES_META.find((z) => wn >= z.ward_start && wn <= z.ward_end) || null;
}

export function parseZoneNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number' && val >= 1 && val <= 15) return Math.trunc(val);
  const str = String(val).trim();
  const numMatch = str.match(/\b(1[0-5]|[1-9])\b/);
  if (numMatch) return Number(numMatch[1]);
  const lower = str.toLowerCase();
  const matched = GCC_ZONES_META.find((z) => lower.includes(z.zone_name.toLowerCase()));
  return matched ? matched.zone_number : null;
}

export function parseWardNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(String(val).replace(/[^0-9]/g, ''));
  if (Number.isInteger(num) && num >= 1 && num <= 200) return num;
  return null;
}

export function classifyRoadCategory(rawCat, roadName = '') {
  const raw = String(rawCat || '').trim();
  if (GCC_ROAD_CATEGORIES.includes(raw)) return raw;
  const text = `${raw} ${roadName}`.toLowerCase();
  if (/\bnh[-\s]?\d|national highway|trunk\b/.test(text)) return 'National Highways';
  if (/\bsh[-\s]?\d|state highway|gst road|omr|ecr|mount road|anna salai\b/.test(text)) return 'State Highways';
  if (/\bbus route|brr|primary\b/.test(text)) return 'Bus Route Roads';
  if (/\bjunction|roundabout|circle|intersection|flyover\b/.test(text)) return 'Junctions';
  if (/\bservice\b/.test(text)) return 'Service Roads';
  if (/\binterior|lane|cross street\b/.test(text)) return 'Interior Roads';
  if (/\bmain road|arterial|secondary|avenue\b/.test(text)) return 'Main Roads';
  if (/\bcorporation|gcc|tertiary|municipal\b/.test(text)) return 'Corporation Roads';
  return 'Residential Streets';
}

export function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCsvRows(csvText) {
  const lines = String(csvText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, '').trim());
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvLine(lines[i]);
    if (values.every((v) => !v)) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = values[idx] !== undefined ? values[idx] : '';
    });
    rows.push(obj);
  }
  return rows;
}

function pickField(row, candidates) {
  const keys = Object.keys(row);
  for (const cand of candidates) {
    const exact = keys.find((k) => k.toLowerCase().trim() === cand.toLowerCase());
    if (exact && String(row[exact] ?? '').trim() !== '') return String(row[exact]).trim();
  }
  for (const cand of candidates) {
    const partial = keys.find((k) => k.toLowerCase().includes(cand.toLowerCase()));
    if (partial && String(row[partial] ?? '').trim() !== '') return String(row[partial]).trim();
  }
  return '';
}

/**
 * Parse CSV rows (OpenCity Chennai Street Names CSV or generic GCC CSV)
 * Returns { records, stats }
 */
export function parseRoadCsvDataset(csvText, options = {}) {
  const {
    sourceId = 'opencity-street-names-csv',
    sourceName = 'OpenCity Chennai Street Names CSV (Manual Import)',
    zonesGeoJson = null,
    existingKeys = new Set(),
  } = options;

  const rawRows = parseCsvRows(csvText);
  const seenKeys = new Set(existingKeys);
  const records = [];
  let duplicatesSkipped = 0;
  let invalidCoordsSkipped = 0;
  let missingNameSkipped = 0;

  rawRows.forEach((row, index) => {
    const roadName = pickField(row, [
      'Road Name', 'Street Name', 'street_name', 'road_name', 'Name', 'STREET', 'ROAD',
    ]);
    if (!roadName) {
      missingNameSkipped += 1;
      return;
    }

    const wardNumber = parseWardNumber(
      pickField(row, ['Ward Number', 'Ward No', 'ward_number', 'ward_no', 'WARD', 'Ward'])
    );
    let zoneNumber = parseZoneNumber(
      pickField(row, ['Zone Number', 'Zone No', 'zone_number', 'zone_no', 'ZONE', 'Zone Name', 'zone_name'])
    );

    if (!zoneNumber && wardNumber) {
      const zMeta = inferZoneFromWard(wardNumber);
      if (zMeta) zoneNumber = zMeta.zone_number;
    }

    const rawLat = pickField(row, ['Latitude', 'lat', 'latitude', 'Y']);
    const rawLng = pickField(row, ['Longitude', 'lng', 'lon', 'longitude', 'X']);
    let lat = null;
    let lng = null;
    if (rawLat !== '' || rawLng !== '') {
      if (isValidChennaiCoord(rawLat, rawLng)) {
        lat = Number(Number(rawLat).toFixed(6));
        lng = Number(Number(rawLng).toFixed(6));
      } else {
        invalidCoordsSkipped += 1;
      }
    }

    if (!zoneNumber && lat !== null && lng !== null && zonesGeoJson) {
      const matched = matchZoneFromGeoJSON(lat, lng, zonesGeoJson);
      if (matched) zoneNumber = matched.zone_number;
    }

    const zoneMeta = GCC_ZONES_META.find((z) => z.zone_number === zoneNumber) || null;
    const norm = normalizeRoadName(roadName);
    const dedupKey = `${norm}::${zoneNumber || 0}::${wardNumber || 0}`;
    if (seenKeys.has(dedupKey)) {
      duplicatesSkipped += 1;
      return;
    }
    seenKeys.add(dedupKey);

    const altName = pickField(row, ['Alternative Road Name', 'alt_name', 'alternative_road_name', 'Old Name']) || null;
    const rawCat = pickField(row, ['Road Category', 'Category', 'road_category', 'Type', 'road_type']);
    const roadCategory = classifyRoadCategory(rawCat, roadName);
    const locality = pickField(row, ['Locality', 'locality', 'Suburb', 'Neighbourhood']) || null;
    const area = pickField(row, ['Area', 'area', 'Division', 'zone_name']) || locality || (zoneMeta ? zoneMeta.zone_name : null);
    const startLoc = pickField(row, ['Starting Location', 'start_location', 'starting_location', 'From']) || null;
    const endLoc = pickField(row, ['Ending Location', 'end_location', 'ending_location', 'To']) || null;

    const rawLen = Number(pickField(row, ['Road Length', 'length_m', 'road_length_m', 'Length']));
    const roadLengthM = Number.isFinite(rawLen) && rawLen > 0 ? Math.round(rawLen * 10) / 10 : null;
    const rawLanes = Number(pickField(row, ['Number of Lanes', 'lanes', 'number_of_lanes']));
    const lanes = Number.isInteger(rawLanes) && rawLanes > 0 && rawLanes <= 16 ? rawLanes : null;

    const uniqueId = pickField(row, ['Unique Road ID', 'unique_road_id', 'Road ID', 'ID']) ||
      `GCC-IMP-${zoneNumber ? `Z${String(zoneNumber).padStart(2, '0')}` : 'Z00'}-${String(index + 1).padStart(5, '0')}`;

    // Verify status: only 'verified' if matched to zone & ward AND has valid coordinates
    const verificationStatus = zoneNumber && wardNumber && lat !== null && lng !== null
      ? 'verified'
      : 'pending_verification';

    records.push({
      id: uniqueId,
      unique_road_id: uniqueId,
      name: roadName,
      normalized_name: norm,
      alt: altName,
      cat: roadCategory,
      zn: zoneNumber,
      zname: zoneMeta ? zoneMeta.zone_name : null,
      wn: wardNumber,
      loc: locality,
      area,
      start: startLoc,
      end: endLoc,
      lat,
      lng,
      len: roadLengthM,
      lanes,
      src: sourceId,
      srcName: sourceName,
      status: verificationStatus,
      coords: lat !== null && lng !== null ? [[lat, lng]] : [],
      imported_at: new Date().toISOString(),
    });
  });

  return {
    records,
    stats: {
      totalRowsRead: rawRows.length,
      importedCount: records.length,
      verifiedCount: records.filter((r) => r.status === 'verified').length,
      pendingCount: records.filter((r) => r.status === 'pending_verification').length,
      duplicatesSkipped,
      invalidCoordsSkipped,
      missingNameSkipped,
    },
  };
}

function extractPlacemarksFallback(kmlText) {
  const placemarks = [];
  const blocks = String(kmlText || '').match(/<Placemark[\s\S]*?<\/Placemark>/gi) || [];
  blocks.forEach((block) => {
    const nameMatch = block.match(/<name>([\s\S]*?)<\/name>/i);
    const descMatch = block.match(/<description>([\s\S]*?)<\/description>/i);
    const coordMatch = block.match(/<coordinates>([\s\S]*?)<\/coordinates>/i);
    const extended = {};
    const dataRegex = /<Data\s+name=["']([^"']+)["'][^>]*>[\s\S]*?<value>([\s\S]*?)<\/value>[\s\S]*?<\/Data>/gi;
    let m;
    while ((m = dataRegex.exec(block)) !== null) {
      extended[m[1]] = m[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim();
    }
    const clean = (s) => (s ? s.replace(/<!\[CDATA\[|\]\]>/g, '').trim() : '');
    placemarks.push({
      name: clean(nameMatch?.[1] || ''),
      description: clean(descMatch?.[1] || ''),
      coordinatesText: clean(coordMatch?.[1] || ''),
      extended,
    });
  });
  return placemarks;
}

/**
 * Parse KML XML (OpenCity Chennai Road Centerline KML or OSM KML export)
 */
export function parseKmlDataset(kmlText, options = {}) {
  const {
    sourceId = 'opencity-road-centerline-kml',
    sourceName = 'OpenCity Chennai Road Centerline KML (Manual Import)',
    zonesGeoJson = null,
    existingKeys = new Set(),
  } = options;

  let items = [];
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(String(kmlText || ''), 'application/xml');
    const nodes = Array.from(doc.getElementsByTagName('Placemark'));
    items = nodes.map((node) => {
      const name = node.getElementsByTagName('name')[0]?.textContent?.trim() || '';
      const description = node.getElementsByTagName('description')[0]?.textContent?.trim() || '';
      const coordNode = node.getElementsByTagName('coordinates')[0];
      const coordinatesText = coordNode?.textContent?.trim() || '';
      const extended = {};
      Array.from(node.getElementsByTagName('Data')).forEach((d) => {
        const key = d.getAttribute('name');
        const val = d.getElementsByTagName('value')[0]?.textContent?.trim();
        if (key && val) extended[key] = val;
      });
      Array.from(node.getElementsByTagName('SimpleData')).forEach((d) => {
        const key = d.getAttribute('name');
        const val = d.textContent?.trim();
        if (key && val) extended[key] = val;
      });
      return { name, description, coordinatesText, extended };
    });
  } else {
    items = extractPlacemarksFallback(kmlText);
  }

  const seenKeys = new Set(existingKeys);
  const records = [];
  let duplicatesSkipped = 0;
  let invalidCoordsSkipped = 0;

  items.forEach((pm, idx) => {
    const roadName =
      pm.name ||
      pm.extended.road_name ||
      pm.extended.STREET_NAME ||
      pm.extended.NAME ||
      '';
    if (!roadName) return;

    // KML coordinates are "lng,lat[,alt] lng,lat[,alt] ..."
    const rawPairs = pm.coordinatesText
      .split(/\s+/)
      .map((pair) => pair.split(',').map(Number))
      .filter((parts) => parts.length >= 2 && isValidChennaiCoord(parts[1], parts[0]))
      .map(([lng, lat]) => [Number(lat.toFixed(6)), Number(lng.toFixed(6))]);

    if (rawPairs.length === 0) {
      invalidCoordsSkipped += 1;
      return;
    }

    const mid = rawPairs[Math.floor(rawPairs.length / 2)];
    const lat = mid[0];
    const lng = mid[1];
    const len = polylineLengthMeters(rawPairs);

    const wardNumber = parseWardNumber(pm.extended.ward || pm.extended.WARD || pm.extended.ward_no || '');
    let zoneNumber = parseZoneNumber(pm.extended.zone || pm.extended.ZONE || pm.extended.zone_no || '');
    if (!zoneNumber && wardNumber) {
      zoneNumber = inferZoneFromWard(wardNumber)?.zone_number || null;
    }
    if (!zoneNumber && zonesGeoJson) {
      zoneNumber = matchZoneFromGeoJSON(lat, lng, zonesGeoJson)?.zone_number || null;
    }

    const zoneMeta = GCC_ZONES_META.find((z) => z.zone_number === zoneNumber) || null;
    const norm = normalizeRoadName(roadName);
    const dedupKey = `${norm}::${zoneNumber || 0}::${wardNumber || 0}`;
    if (seenKeys.has(dedupKey)) {
      duplicatesSkipped += 1;
      return;
    }
    seenKeys.add(dedupKey);

    const uniqueId = `GCC-KML-${zoneNumber ? `Z${String(zoneNumber).padStart(2, '0')}` : 'Z00'}-${String(idx + 1).padStart(5, '0')}`;
    const verificationStatus = zoneNumber && wardNumber ? 'verified' : 'pending_verification';

    records.push({
      id: uniqueId,
      unique_road_id: uniqueId,
      name: roadName,
      normalized_name: norm,
      alt: pm.extended.alt_name || null,
      cat: classifyRoadCategory(pm.extended.category || pm.extended.highway || '', roadName),
      zn: zoneNumber,
      zname: zoneMeta ? zoneMeta.zone_name : null,
      wn: wardNumber,
      loc: pm.extended.locality || null,
      area: pm.extended.area || (zoneMeta ? zoneMeta.zone_name : null),
      start: `${rawPairs[0][0]}, ${rawPairs[0][1]}`,
      end: rawPairs.length > 1 ? `${rawPairs[rawPairs.length - 1][0]}, ${rawPairs[rawPairs.length - 1][1]}` : null,
      lat,
      lng,
      len,
      lanes: Number(pm.extended.lanes) > 0 ? Number(pm.extended.lanes) : null,
      src: sourceId,
      srcName: sourceName,
      status: verificationStatus,
      coords: rawPairs,
      imported_at: new Date().toISOString(),
    });
  });

  return {
    records,
    stats: {
      totalRowsRead: items.length,
      importedCount: records.length,
      verifiedCount: records.filter((r) => r.status === 'verified').length,
      pendingCount: records.filter((r) => r.status === 'pending_verification').length,
      duplicatesSkipped,
      invalidCoordsSkipped,
      missingNameSkipped: 0,
    },
  };
}

function escapeCsvCell(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRoadsToCsv(roads) {
  const headers = [
    'Unique Road ID',
    'Road Name',
    'Alternative Road Name',
    'Road Category',
    'Zone Number',
    'Zone Name',
    'Ward Number',
    'Locality',
    'Area',
    'Starting Location',
    'Ending Location',
    'Latitude',
    'Longitude',
    'Road Length (m)',
    'Number of Lanes',
    'Accident Count',
    'Fatalities',
    'Injured',
    'Data Source',
    'Verification Status',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];
  roads.forEach((r) => {
    lines.push(
      [
        r.id || r.unique_road_id,
        r.name || r.road_name,
        r.alt || r.alternative_road_name,
        r.cat || r.road_category,
        r.zn ?? r.zone_number ?? '',
        r.zname || r.zone_name || '',
        r.wn ?? r.ward_number ?? '',
        r.loc || r.locality || '',
        r.area || r.loc || '',
        r.start || r.starting_location || '',
        r.end || r.ending_location || '',
        r.lat ?? r.latitude ?? '',
        r.lng ?? r.longitude ?? '',
        r.len ?? r.road_length_m ?? '',
        r.lanes ?? r.number_of_lanes ?? '',
        r.accidentCount ?? 0,
        r.fatalityCount ?? 0,
        r.injuredCount ?? 0,
        r.src || r.data_source_id || '',
        r.status || r.verification_status || 'pending_verification',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });
  return lines.join('\r\n');
}
