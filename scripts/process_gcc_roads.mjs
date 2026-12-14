import fs from 'fs';
import path from 'path';

const SCRATCH_DIR = 'C:/Users/vijay/.gemini/antigravity/brain/0971eabd-ffba-4bf9-abee-e70a1d98336d/scratch/gcc_data';
const BOUNDARIES_FILE = path.join(SCRATCH_DIR, 'osm_chennai_boundaries.json');
const ROADS_FILE = path.join(SCRATCH_DIR, 'osm_chennai_roads.json');
const SQL_OUT_DIR = path.join(SCRATCH_DIR, 'sql_seed');
const PUBLIC_DATA_DIR = path.resolve('public/data');

fs.mkdirSync(SQL_OUT_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DATA_DIR, { recursive: true });

// Official 15 Greater Chennai Corporation Zones & Ward Ranges (prompt section 2)
const GCC_ZONES = [
  { zone_number: 1, zone_name: 'Thiruvottiyur', ward_start: 1, ward_end: 14 },
  { zone_number: 2, zone_name: 'Manali', ward_start: 15, ward_end: 22 },
  { zone_number: 3, zone_name: 'Madhavaram', ward_start: 23, ward_end: 33 },
  { zone_number: 4, zone_name: 'Tondiarpet', ward_start: 34, ward_end: 48 },
  { zone_number: 5, zone_name: 'Royapuram', ward_start: 49, ward_end: 63 },
  { zone_number: 6, zone_name: 'Thiru-Vi-Ka Nagar', ward_start: 64, ward_end: 78 },
  { zone_number: 7, zone_name: 'Ambattur', ward_start: 79, ward_end: 93 },
  { zone_number: 8, zone_name: 'Anna Nagar', ward_start: 94, ward_end: 108 },
  { zone_number: 9, zone_name: 'Teynampet', ward_start: 109, ward_end: 126 },
  { zone_number: 10, zone_name: 'Kodambakkam', ward_start: 127, ward_end: 142 },
  { zone_number: 11, zone_name: 'Valasaravakkam', ward_start: 143, ward_end: 155 },
  { zone_number: 12, zone_name: 'Alandur', ward_start: 156, ward_end: 167 },
  { zone_number: 13, zone_name: 'Adyar', ward_start: 180 >= 168 ? 168 : 168, ward_end: 180 },
  { zone_number: 14, zone_name: 'Perungudi', ward_start: 181, ward_end: 191 },
  { zone_number: 15, zone_name: 'Sholinganallur', ward_start: 192, ward_end: 200 },
];

function getZoneForWard(wardNumber) {
  return GCC_ZONES.find((z) => wardNumber >= z.ward_start && wardNumber <= z.ward_end) || null;
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function polylineLengthMeters(coordsLngLat) {
  let len = 0;
  for (let i = 1; i < coordsLngLat.length; i++) {
    len += haversineMeters(coordsLngLat[i - 1][1], coordsLngLat[i - 1][0], coordsLngLat[i][1], coordsLngLat[i][0]);
  }
  return len;
}

function pointKey(pt) {
  return `${pt[0].toFixed(6)},${pt[1].toFixed(6)}`;
}

// Stitch OSM way segments into closed outer rings ([lng, lat])
function stitchRelationRings(relation) {
  const outerWays = (relation.members || [])
    .filter((m) => m.type === 'way' && (!m.role || m.role === 'outer') && Array.isArray(m.geometry) && m.geometry.length >= 2)
    .map((m) => m.geometry.map((g) => [Number(g.lon.toFixed(6)), Number(g.lat.toFixed(6))]));

  if (!outerWays.length) return [];

  const unused = outerWays.map((coords, idx) => ({ idx, coords }));
  const rings = [];

  while (unused.length > 0) {
    let current = unused.shift().coords.slice();
    let changed = true;
    while (changed) {
      changed = false;
      const startK = pointKey(current[0]);
      const endK = pointKey(current[current.length - 1]);
      if (startK === endK && current.length >= 4) break;

      for (let i = 0; i < unused.length; i++) {
        const seg = unused[i].coords;
        const s0 = pointKey(seg[0]);
        const s1 = pointKey(seg[seg.length - 1]);
        if (s0 === endK) {
          current = current.concat(seg.slice(1));
          unused.splice(i, 1);
          changed = true;
          break;
        } else if (s1 === endK) {
          current = current.concat(seg.slice(0, -1).reverse());
          unused.splice(i, 1);
          changed = true;
          break;
        } else if (s1 === startK) {
          current = seg.slice(0, -1).concat(current);
          unused.splice(i, 1);
          changed = true;
          break;
        } else if (s0 === startK) {
          current = seg.slice(1).reverse().concat(current);
          unused.splice(i, 1);
          changed = true;
          break;
        }
      }
    }

    if (current.length >= 3) {
      if (pointKey(current[0]) !== pointKey(current[current.length - 1])) {
        current.push(current[0]);
      }
      if (current.length >= 4) rings.push(current);
    }
  }
  return rings;
}

function computeRingBboxAndCentroid(rings) {
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  let sumLng = 0, sumLat = 0, count = 0;
  for (const ring of rings) {
    for (const [lng, lat] of ring) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      sumLng += lng;
      sumLat += lat;
      count++;
    }
  }
  return {
    bbox: [minLng, minLat, maxLng, maxLat],
    centroid: count ? [Number((sumLat / count).toFixed(6)), Number((sumLng / count).toFixed(6))] : null,
  };
}

function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygons(lng, lat, polyObj) {
  if (!polyObj || !polyObj.rings.length) return false;
  const [minLng, minLat, maxLng, maxLat] = polyObj.bbox;
  if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) return false;
  return polyObj.rings.some((r) => pointInRing(lng, lat, r));
}

function simplifyCoords(coords, maxPts = 14) {
  if (coords.length <= maxPts) return coords;
  const step = (coords.length - 1) / (maxPts - 1);
  const out = [];
  for (let i = 0; i < maxPts - 1; i++) {
    out.push(coords[Math.round(i * step)]);
  }
  out.push(coords[coords.length - 1]);
  return out;
}

function normalizeRoadName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\b(rd|road)\b/g, 'road')
    .replace(/\b(st|street)\b/g, 'street')
    .replace(/\b(ave|avenue)\b/g, 'avenue')
    .replace(/\b(ln|lane)\b/g, 'lane')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyRoadCategory(tags) {
  const hw = String(tags.highway || '').toLowerCase();
  const ref = String(tags.ref || '').toUpperCase();
  const name = String(tags.name || '').toLowerCase();
  const junction = String(tags.junction || '').toLowerCase();

  if (junction === 'roundabout' || junction === 'circular' || hw.endsWith('_link')) {
    return 'Junctions';
  }
  if (/\bNH[-\s]?\d+/i.test(ref) || /\bnational highway\b|\bgst road\b|\bgrand southern trunk\b|\bnh\s?\d+/i.test(name)) {
    return 'National Highways';
  }
  if (/\bSH[-\s]?\d+/i.test(ref) || /\bstate highway\b|\beast coast road\b|\bold mahabalipuram road\b|\brajiv gandhi salai\b|\bomr\b|\becr\b/i.test(name)) {
    return 'State Highways';
  }
  if (hw === 'primary') return 'Bus Route Roads';
  if (hw === 'secondary' || hw === 'trunk' || hw === 'motorway') return 'Main Roads';
  if (hw === 'tertiary') return 'Corporation Roads';
  if (hw === 'unclassified') return 'Interior Roads';
  if (hw === 'service') return 'Service Roads';
  if (hw === 'residential') return 'Residential Streets';
  return 'Corporation Roads';
}

function sqlStr(val) {
  if (val === null || val === undefined) return 'NULL';
  return "'" + String(val).replace(/'/g, "''") + "'";
}

function sqlJson(obj) {
  return "'" + JSON.stringify(obj).replace(/'/g, "''") + "'::jsonb";
}

console.log('Reading OSM boundaries & roads...');
const boundariesRaw = JSON.parse(fs.readFileSync(BOUNDARIES_FILE, 'utf8'));
const roadsRaw = JSON.parse(fs.readFileSync(ROADS_FILE, 'utf8'));

// 1. Build 15 Zone Polygons
const zonePolygons = new Map();
for (const el of boundariesRaw.elements) {
  if (el.tags?.admin_level !== '9') continue;
  const m = String(el.tags.name || '').match(/Zone\s+(\d+)/i);
  if (!m) continue;
  const zn = Number(m[1]);
  const rings = stitchRelationRings(el);
  if (!rings.length) continue;
  const meta = computeRingBboxAndCentroid(rings);
  zonePolygons.set(zn, {
    zone_number: zn,
    rings,
    bbox: meta.bbox,
    centroid: meta.centroid,
    geojson: rings.length === 1
      ? { type: 'Polygon', coordinates: [rings[0]] }
      : { type: 'MultiPolygon', coordinates: rings.map((r) => [r]) },
  });
}

// 2. Build Ward Polygons (1..200)
const wardPolygons = new Map();
for (const el of boundariesRaw.elements) {
  if (el.tags?.admin_level !== '10') continue;
  const m = String(el.tags.name || '').match(/^Ward\s+(\d+)$/i);
  if (!m) continue;
  const wn = Number(m[1]);
  if (wn < 1 || wn > 200) continue;
  const rings = stitchRelationRings(el);
  if (!rings.length) continue;
  const meta = computeRingBboxAndCentroid(rings);
  wardPolygons.set(wn, {
    ward_number: wn,
    rings,
    bbox: meta.bbox,
    centroid: meta.centroid,
    geojson: rings.length === 1
      ? { type: 'Polygon', coordinates: [rings[0]] }
      : { type: 'MultiPolygon', coordinates: rings.map((r) => [r]) },
  });
}

console.log(`Built ${zonePolygons.size}/15 zone polygons and ${wardPolygons.size}/200 ward polygons.`);

// 3. Process 16,495 real OSM roads & match to GCC Wards and Zones
const dedupMap = new Map();
const nodeRoadIndex = new Map(); // osmNodeId -> Set of road info for intersection detection
const rawJunctionWays = [];
let droppedOutsideGcc = 0;

for (const way of roadsRaw.elements) {
  if (way.type !== 'way' || !Array.isArray(way.geometry) || way.geometry.length < 2) continue;
  const tags = way.tags || {};
  const rawName = String(tags.name || '').trim();
  if (!rawName) continue;

  const coordsLngLat = way.geometry.map((g) => [Number(g.lon.toFixed(6)), Number(g.lat.toFixed(6))]);
  const midPt = coordsLngLat[Math.floor(coordsLngLat.length / 2)];
  const midLng = midPt[0], midLat = midPt[1];

  // Validate Chennai bounds
  if (midLat < 12.75 || midLat > 13.35 || midLng < 80.05 || midLng > 80.40) {
    droppedOutsideGcc++;
    continue;
  }

  // Match Ward polygon first
  let matchedWard = null;
  for (const [wn, wPoly] of wardPolygons.entries()) {
    if (pointInPolygons(midLng, midLat, wPoly)) {
      matchedWard = wn;
      break;
    }
  }

  // Match Zone polygon (either from matched ward's official range or direct polygon check)
  let matchedZone = matchedWard ? getZoneForWard(matchedWard)?.zone_number || null : null;
  if (!matchedZone) {
    for (const [zn, zPoly] of zonePolygons.entries()) {
      if (pointInPolygons(midLng, midLat, zPoly)) {
        matchedZone = zn;
        break;
      }
    }
  }

  // Keep only roads inside Greater Chennai Corporation 15 Zones
  if (!matchedZone) {
    droppedOutsideGcc++;
    continue;
  }

  const zoneMeta = GCC_ZONES.find((z) => z.zone_number === matchedZone);
  const category = classifyRoadCategory(tags);
  const normName = normalizeRoadName(rawName);
  if (!normName) continue;

  // Record node intersection candidates for major roads
  if (['National Highways', 'State Highways', 'Bus Route Roads', 'Main Roads'].includes(category) && Array.isArray(way.nodes)) {
    way.nodes.forEach((nid, nIdx) => {
      const pt = way.geometry[nIdx];
      if (!pt) return;
      if (!nodeRoadIndex.has(nid)) {
        nodeRoadIndex.set(nid, { lat: pt.lat, lng: pt.lon, zone: matchedZone, ward: matchedWard, roads: new Map() });
      }
      nodeRoadIndex.get(nid).roads.set(normName, { name: rawName, category });
    });
  }

  if (tags.junction === 'roundabout' || tags.junction === 'circular') {
    rawJunctionWays.push({
      name: rawName,
      type: 'Roundabout',
      zone: matchedZone,
      ward: matchedWard,
      lat: midLat,
      lng: midLng,
      wayId: way.id,
      roadKey: `${normName}|${category}|${matchedZone}|${matchedWard || 0}`,
    });
  }

  const key = `${normName}|${category}|${matchedZone}|${matchedWard || 0}`;
  const lengthM = polylineLengthMeters(coordsLngLat);
  const lanesParsed = tags.lanes ? parseInt(String(tags.lanes).split(';')[0], 10) : null;
  const validLanes = Number.isInteger(lanesParsed) && lanesParsed > 0 && lanesParsed <= 16 ? lanesParsed : null;
  const altName = tags.alt_name || tags.old_name || tags.ref || tags['name:ta'] || null;
  const locality = tags['addr:suburb'] || tags.suburb || zoneMeta.zone_name;

  if (!dedupMap.has(key)) {
    dedupMap.set(key, {
      road_name: rawName,
      normalized_name: normName,
      alternative_road_name: altName ? String(altName).slice(0, 120) : null,
      road_category: category,
      zone_number: matchedZone,
      zone_name: zoneMeta.zone_name,
      ward_number: matchedWard,
      locality,
      area: zoneMeta.zone_name,
      starting_location: coordsLngLat[0],
      ending_location: coordsLngLat[coordsLngLat.length - 1],
      segments: [coordsLngLat],
      length_m: lengthM,
      number_of_lanes: validLanes,
      external_refs: [String(way.id)],
      verification_status: matchedZone && matchedWard ? 'verified' : 'pending_verification',
    });
  } else {
    const existing = dedupMap.get(key);
    existing.segments.push(coordsLngLat);
    existing.length_m += lengthM;
    existing.ending_location = coordsLngLat[coordsLngLat.length - 1];
    if (!existing.alternative_road_name && altName) existing.alternative_road_name = String(altName).slice(0, 120);
    if (!existing.number_of_lanes && validLanes) existing.number_of_lanes = validLanes;
    if (existing.external_refs.length < 15) existing.external_refs.push(String(way.id));
  }
}

console.log(`Inside GCC zones: ${dedupMap.size} unique road records (excluded ${droppedOutsideGcc} ways outside GCC 15-zone polygons).`);

// 4. Finalize clean road array with deterministic IDs & simplified geometry
const roadsList = [];
let seq = 1;
for (const r of dedupMap.values()) {
  const firstSeg = r.segments[0];
  const midCoord = firstSeg[Math.floor(firstSeg.length / 2)];
  const zPad = String(r.zone_number).padStart(2, '0');
  const wPad = r.ward_number ? String(r.ward_number).padStart(3, '0') : '000';
  const uniqueRoadId = `GCC-Z${zPad}-W${wPad}-R${String(seq).padStart(5, '0')}`;
  seq++;

  // Compute bbox across all segments
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  const simplifiedSegments = r.segments.slice(0, 12).map((seg) => {
    for (const [lng, lat] of seg) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    return simplifyCoords(seg, 12);
  });

  const geojson =
    simplifiedSegments.length === 1
      ? { type: 'LineString', coordinates: simplifiedSegments[0] }
      : { type: 'MultiLineString', coordinates: simplifiedSegments };

  roadsList.push({
    key: `${r.normalized_name}|${r.road_category}|${r.zone_number}|${r.ward_number || 0}`,
    unique_road_id: uniqueRoadId,
    road_name: r.road_name,
    normalized_name: r.normalized_name,
    alternative_road_name: r.alternative_road_name,
    road_category: r.road_category,
    zone_number: r.zone_number,
    zone_name: r.zone_name,
    ward_number: r.ward_number,
    locality: r.locality,
    area: r.area,
    starting_location: `${r.starting_location[1].toFixed(5)}, ${r.starting_location[0].toFixed(5)}`,
    ending_location: `${r.ending_location[1].toFixed(5)}, ${r.ending_location[0].toFixed(5)}`,
    latitude: Number(midCoord[1].toFixed(6)),
    longitude: Number(midCoord[0].toFixed(6)),
    road_length_m: Math.round(r.length_m * 10) / 10,
    number_of_lanes: r.number_of_lanes,
    geometry_summary: `${r.segments.length} segment(s), ${Math.round(r.length_m)} m`,
    data_source_id: 'osm-chennai-overpass',
    data_source_name: 'OpenStreetMap Chennai Road Centerlines & GCC Boundaries',
    external_ref: `osm:way/${r.external_refs.slice(0, 4).join(',')}`,
    verification_status: r.verification_status,
    geojson,
    bbox: [minLng, minLat, maxLng, maxLat],
    vertex_count: simplifiedSegments.reduce((acc, s) => acc + s.length, 0),
  });
}

// 5. Extract Real Junctions (roundabouts + major-road shared OSM nodes, spatially deduplicated within 80m)
const roadByKey = new Map(roadsList.map((r) => [r.key, r]));
const junctionsList = [];
const jctSeenCoords = [];

function isNearExistingJunction(lat, lng) {
  return jctSeenCoords.some((p) => Math.abs(p[0] - lat) < 0.0008 && Math.abs(p[1] - lng) < 0.0008);
}

for (const rb of rawJunctionWays) {
  if (isNearExistingJunction(rb.lat, rb.lng)) continue;
  jctSeenCoords.push([rb.lat, rb.lng]);
  const linkedRoad = roadByKey.get(rb.roadKey);
  junctionsList.push({
    unique_junction_id: `GCC-JCT-${String(junctionsList.length + 1).padStart(4, '0')}`,
    junction_name: rb.name,
    junction_type: rb.type,
    zone_number: rb.zone,
    ward_number: rb.ward,
    linked_road_unique_id: linkedRoad?.unique_road_id || null,
    latitude: Number(rb.lat.toFixed(6)),
    longitude: Number(rb.lng.toFixed(6)),
    data_source_id: 'osm-chennai-overpass',
    verification_status: rb.ward ? 'verified' : 'pending_verification',
  });
}

for (const nodeInfo of nodeRoadIndex.values()) {
  if (nodeInfo.roads.size < 2) continue;
  if (isNearExistingJunction(nodeInfo.lat, nodeInfo.lng)) continue;
  const roadEntries = Array.from(nodeInfo.roads.entries());
  const rA = roadEntries[0][1];
  const rB = roadEntries[1][1];
  if (rA.name === rB.name) continue;
  jctSeenCoords.push([nodeInfo.lat, nodeInfo.lng]);
  const normA = roadEntries[0][0];
  const linkedRoad = roadByKey.get(`${normA}|${rA.category}|${nodeInfo.zone}|${nodeInfo.ward || 0}`);
  junctionsList.push({
    unique_junction_id: `GCC-JCT-${String(junctionsList.length + 1).padStart(4, '0')}`,
    junction_name: `${rA.name} & ${rB.name} Junction`,
    junction_type: 'Major Road Intersection',
    zone_number: nodeInfo.zone,
    ward_number: nodeInfo.ward,
    linked_road_unique_id: linkedRoad?.unique_road_id || null,
    latitude: Number(nodeInfo.lat.toFixed(6)),
    longitude: Number(nodeInfo.lng.toFixed(6)),
    data_source_id: 'osm-chennai-overpass',
    verification_status: nodeInfo.ward ? 'verified' : 'pending_verification',
  });
  if (junctionsList.length >= 600) break;
}

console.log(`Extracted ${junctionsList.length} real Chennai intersections & roundabouts.`);

// 6. Export Public Static JSON / GeoJSON Assets
const zonesGeoJson = {
  type: 'FeatureCollection',
  features: GCC_ZONES.map((z) => {
    const zp = zonePolygons.get(z.zone_number);
    const zRoads = roadsList.filter((r) => r.zone_number === z.zone_number);
    return {
      type: 'Feature',
      properties: {
        zone_number: z.zone_number,
        zone_name: z.zone_name,
        ward_range: `${z.ward_start}-${z.ward_end}`,
        centroid_lat: zp?.centroid?.[0] || null,
        centroid_lng: zp?.centroid?.[1] || null,
        road_count: zRoads.length,
        verified_count: zRoads.filter((r) => r.verification_status === 'verified').length,
      },
      geometry: zp?.geojson || null,
    };
  }),
};

const wardsSummary = [];
for (let wn = 1; wn <= 200; wn++) {
  const z = getZoneForWard(wn);
  const wp = wardPolygons.get(wn);
  const wRoads = roadsList.filter((r) => r.ward_number === wn);
  wardsSummary.push({
    ward_number: wn,
    ward_name: `Ward ${wn}`,
    zone_number: z.zone_number,
    zone_name: z.zone_name,
    boundary_available: Boolean(wp),
    centroid_lat: wp?.centroid?.[0] || null,
    centroid_lng: wp?.centroid?.[1] || null,
    road_count: wRoads.length,
  });
}

// Compact index for public / admin browser map (coordinates rounded, GeoJSON embedded concisely)
const compactRoads = roadsList.map((r) => ({
  id: r.unique_road_id,
  name: r.road_name,
  alt: r.alternative_road_name,
  cat: r.road_category,
  zn: r.zone_number,
  zname: r.zone_name,
  wn: r.ward_number,
  loc: r.locality,
  start: r.starting_location,
  end: r.ending_location,
  lat: r.latitude,
  lng: r.longitude,
  len: r.road_length_m,
  lanes: r.number_of_lanes,
  src: r.data_source_id,
  status: r.verification_status,
  coords:
    r.geojson.type === 'LineString'
      ? r.geojson.coordinates.map(([lng, lat]) => [Number(lat.toFixed(5)), Number(lng.toFixed(5))])
      : r.geojson.coordinates[0].map(([lng, lat]) => [Number(lat.toFixed(5)), Number(lng.toFixed(5))]),
}));

fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'gcc_zones.geojson'), JSON.stringify(zonesGeoJson));
fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'gcc_wards_summary.json'), JSON.stringify(wardsSummary));
fs.writeFileSync(
  path.join(PUBLIC_DATA_DIR, 'gcc_roads_index.json'),
  JSON.stringify({
    generated_at: new Date().toISOString(),
    source: 'OpenStreetMap Chennai Road Centerlines & GCC Ward/Zone Boundaries',
    total_roads: roadsList.length,
    verified_roads: roadsList.filter((r) => r.verification_status === 'verified').length,
    pending_roads: roadsList.filter((r) => r.verification_status !== 'verified').length,
    total_junctions: junctionsList.length,
    wards_with_boundaries: wardPolygons.size,
    wards_missing_boundaries: wardsSummary.filter((w) => !w.boundary_available).map((w) => w.ward_number),
    roads: compactRoads,
    junctions: junctionsList,
  })
);

console.log('Wrote public/data/gcc_zones.geojson, gcc_wards_summary.json, gcc_roads_index.json');

// 7. Generate Chunked SQL Files for Supabase Import
// Clean existing sql_seed directory first
for (const f of fs.readdirSync(SQL_OUT_DIR)) {
  fs.unlinkSync(path.join(SQL_OUT_DIR, f));
}

// 01: Data sources + 15 Zones + 200 Wards
let sql01 = `-- 01: Road Data Sources, 15 GCC Zones, 200 GCC Wards\n`;
sql01 += `INSERT INTO public.road_data_sources (id, name, source_type, source_url, license_note, import_status, records_imported, last_imported_at, notes) VALUES
('osm-chennai-overpass', 'OpenStreetMap Chennai Road Centerlines & GCC Boundaries', 'Overpass API / GeoJSON', 'https://www.openstreetmap.org/#map=11/13.0827/80.2707', 'ODbL (OpenStreetMap Contributors)', 'imported', ${roadsList.length}, NOW(), 'Automated extraction of named Chennai highways inside 15 GCC administrative zones. 197/200 ward polygons matched; wards 124, 126, 156 pending official boundary polygon.'),
('opencity-chennai-streets', 'OpenCity Chennai Street Names CSV', 'CSV Upload', 'https://data.opencity.in/dataset/chennai-street-names', 'Open Government Data / OpenCity', 'manual_upload_required', 0, NULL, 'Automated HTTP fetch blocked by Cloudflare protection. Download CSV in browser and import via Police Admin Road Management panel.'),
('opencity-chennai-centerline', 'OpenCity Chennai Road Centerline KML', 'KML Upload', 'https://data.opencity.in/dataset/chennai-road-centerline', 'Open Government Data / OpenCity', 'manual_upload_required', 0, NULL, 'Automated HTTP fetch blocked by Cloudflare protection. Download KML in browser and import via Police Admin Road Management panel.'),
('gcc-roads-portal', 'Greater Chennai Corporation Roads Department', 'Official Reference', 'https://chennaicorporation.gov.in/departments/roads/index.htm', 'Greater Chennai Corporation', 'reference_verified', 0, NULL, 'Official zone (1-15) and ward (1-200) governance classification reference.')
ON CONFLICT (id) DO UPDATE SET records_imported = EXCLUDED.records_imported, import_status = EXCLUDED.import_status, last_imported_at = EXCLUDED.last_imported_at, notes = EXCLUDED.notes;\n\n`;

for (const z of GCC_ZONES) {
  const zp = zonePolygons.get(z.zone_number);
  sql01 += `INSERT INTO public.zones (zone_number, zone_name, ward_range, centroid_lat, centroid_lng, boundary_geojson) VALUES (${z.zone_number}, ${sqlStr(z.zone_name)}, ${sqlStr(`${z.ward_start}-${z.ward_end}`)}, ${zp?.centroid?.[0] ?? 'NULL'}, ${zp?.centroid?.[1] ?? 'NULL'}, ${zp?.geojson ? sqlJson(zp.geojson) : 'NULL'}) ON CONFLICT (zone_number) DO UPDATE SET zone_name = EXCLUDED.zone_name, ward_range = EXCLUDED.ward_range, centroid_lat = EXCLUDED.centroid_lat, centroid_lng = EXCLUDED.centroid_lng, boundary_geojson = EXCLUDED.boundary_geojson;\n`;
}

sql01 += `\nINSERT INTO public.wards (ward_number, ward_name, zone_number, boundary_available, centroid_lat, centroid_lng) VALUES\n`;
const wardRowsSql = [];
for (let wn = 1; wn <= 200; wn++) {
  const z = getZoneForWard(wn);
  const wp = wardPolygons.get(wn);
  wardRowsSql.push(`(${wn}, ${sqlStr(`Ward ${wn}`)}, ${z.zone_number}, ${wp ? 'TRUE' : 'FALSE'}, ${wp?.centroid?.[0] ?? 'NULL'}, ${wp?.centroid?.[1] ?? 'NULL'})`);
}
sql01 += wardRowsSql.join(',\n') + `\nON CONFLICT (ward_number) DO UPDATE SET ward_name = EXCLUDED.ward_name, zone_number = EXCLUDED.zone_number, boundary_available = EXCLUDED.boundary_available, centroid_lat = EXCLUDED.centroid_lat, centroid_lng = EXCLUDED.centroid_lng;\n`;

fs.writeFileSync(path.join(SQL_OUT_DIR, '01_sources_zones_wards.sql'), sql01);

// 02+: Chunked Roads + Geometry (500 roads per file)
const CHUNK_SIZE = 500;
let fileIdx = 2;
for (let i = 0; i < roadsList.length; i += CHUNK_SIZE) {
  const chunk = roadsList.slice(i, i + CHUNK_SIZE);
  let sql = `-- Roads Batch ${fileIdx - 1} (${i + 1}..${i + chunk.length})\n`;
  sql += `INSERT INTO public.roads (unique_road_id, road_name, normalized_name, alternative_road_name, road_category, zone_number, zone_name, ward_number, locality, area, starting_location, ending_location, latitude, longitude, road_length_m, number_of_lanes, geometry_summary, data_source_id, data_source_name, external_ref, verification_status) VALUES\n`;
  sql += chunk
    .map(
      (r) =>
        `(${sqlStr(r.unique_road_id)}, ${sqlStr(r.road_name)}, ${sqlStr(r.normalized_name)}, ${sqlStr(r.alternative_road_name)}, ${sqlStr(r.road_category)}, ${r.zone_number}, ${sqlStr(r.zone_name)}, ${r.ward_number ?? 'NULL'}, ${sqlStr(r.locality)}, ${sqlStr(r.area)}, ${sqlStr(r.starting_location)}, ${sqlStr(r.ending_location)}, ${r.latitude}, ${r.longitude}, ${r.road_length_m}, ${r.number_of_lanes ?? 'NULL'}, ${sqlStr(r.geometry_summary)}, ${sqlStr(r.data_source_id)}, ${sqlStr(r.data_source_name)}, ${sqlStr(r.external_ref)}, ${sqlStr(r.verification_status)})`
    )
    .join(',\n');
  sql += `\nON CONFLICT (unique_road_id) DO NOTHING;\n\n`;

  // Insert matching road_geometry rows
  sql += `INSERT INTO public.road_geometry (road_id, geojson, vertex_count, bbox)\nSELECT r.id, v.geojson, v.vertex_count, v.bbox\nFROM (VALUES\n`;
  sql += chunk
    .map(
      (r) =>
        `(${sqlStr(r.unique_road_id)}, ${sqlJson(r.geojson)}, ${r.vertex_count}, ARRAY[${r.bbox.join(',')}]::double precision[])`
    )
    .join(',\n');
  sql += `\n) AS v(unique_road_id, geojson, vertex_count, bbox)\nJOIN public.roads r ON r.unique_road_id = v.unique_road_id\nON CONFLICT (road_id) DO NOTHING;\n`;

  const fname = `${String(fileIdx).padStart(2, '0')}_roads_batch.sql`;
  fs.writeFileSync(path.join(SQL_OUT_DIR, fname), sql);
  fileIdx++;
}

// Junctions SQL
let jSql = `-- Real Chennai Junctions & Roundabouts\n`;
jSql += `INSERT INTO public.junctions (unique_junction_id, junction_name, junction_type, zone_number, ward_number, road_id, latitude, longitude, data_source_id, verification_status)\nSELECT v.unique_junction_id, v.junction_name, v.junction_type, v.zone_number, v.ward_number, r.id, v.latitude, v.longitude, v.data_source_id, v.verification_status\nFROM (VALUES\n`;
jSql += junctionsList
  .map(
    (j) =>
      `(${sqlStr(j.unique_junction_id)}, ${sqlStr(j.junction_name)}, ${sqlStr(j.junction_type)}, ${j.zone_number ?? 'NULL'}, ${j.ward_number ?? 'NULL'}, ${sqlStr(j.linked_road_unique_id)}, ${j.latitude}, ${j.longitude}, ${sqlStr(j.data_source_id)}, ${sqlStr(j.verification_status)})`
  )
  .join(',\n');
jSql += `\n) AS v(unique_junction_id, junction_name, junction_type, zone_number, ward_number, road_uid, latitude, longitude, data_source_id, verification_status)\nLEFT JOIN public.roads r ON r.unique_road_id = v.road_uid\nON CONFLICT (unique_junction_id) DO NOTHING;\n`;
fs.writeFileSync(path.join(SQL_OUT_DIR, `${String(fileIdx).padStart(2, '0')}_junctions.sql`), jSql);
fileIdx++;

// Link Chennai police_stations (best centroid / locality zone match) & Chennai accident_records -> accidents & accident_locations
let linkSql = `-- Link existing Chennai accident_records -> public.accidents & public.accident_locations (nearest real GCC road)\n`;
linkSql += `INSERT INTO public.accidents (source_accident_record_id, accident_code, police_station_id, accident_date, severity, fatality_count, injured_count, is_published, is_demo_data)\n`;
linkSql += `SELECT ar.id, ar.accident_id, ar.police_station_id, ar.accident_date, ar.severity, ar.fatality_count, ar.injured_count, ar.is_published, ar.is_demo_data\n`;
linkSql += `FROM public.accident_records ar\nJOIN public.admin_districts ad ON ad.id = ar.admin_district_id\nWHERE ad.slug = 'chennai'\nON CONFLICT (source_accident_record_id) DO UPDATE SET severity = EXCLUDED.severity, fatality_count = EXCLUDED.fatality_count, injured_count = EXCLUDED.injured_count, is_published = EXCLUDED.is_published;\n\n`;

linkSql += `INSERT INTO public.accident_locations (accident_id, road_id, junction_id, zone_number, ward_number, general_location, latitude, longitude, match_method)\n`;
linkSql += `SELECT a.id, nearest_r.id, nearest_j.id, nearest_r.zone_number, nearest_r.ward_number, ar.general_location, ar.approx_lat, ar.approx_lng, 'nearest_real_road_spatial'\n`;
linkSql += `FROM public.accidents a\nJOIN public.accident_records ar ON ar.id = a.source_accident_record_id\nCROSS JOIN LATERAL (\n  SELECT r.id, r.zone_number, r.ward_number FROM public.roads r\n  WHERE ar.approx_lat IS NOT NULL AND ar.approx_lng IS NOT NULL\n  ORDER BY (power(r.latitude - ar.approx_lat, 2) + power(r.longitude - ar.approx_lng, 2)) ASC\n  LIMIT 1\n) nearest_r\nLEFT JOIN LATERAL (\n  SELECT j.id FROM public.junctions j\n  WHERE ar.approx_lat IS NOT NULL AND ar.approx_lng IS NOT NULL\n    AND abs(j.latitude - ar.approx_lat) < 0.008 AND abs(j.longitude - ar.approx_lng) < 0.008\n  ORDER BY (power(j.latitude - ar.approx_lat, 2) + power(j.longitude - ar.approx_lng, 2)) ASC\n  LIMIT 1\n) nearest_j ON TRUE\nON CONFLICT (accident_id) DO NOTHING;\n`;
fs.writeFileSync(path.join(SQL_OUT_DIR, `${String(fileIdx).padStart(2, '0')}_link_accidents.sql`), linkSql);

console.log(`Generated ${fileIdx} SQL seed files in ${SQL_OUT_DIR}`);
