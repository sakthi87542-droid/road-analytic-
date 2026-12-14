import { isSupabaseConfigured, supabase } from './supabaseClient';
import { fetchPublicPublishedRecords } from './dataService';
import {
  GCC_ROAD_CATEGORIES,
  GCC_ZONES_META,
  haversineMeters,
} from '../utils/gccImportParsers';

const LOCAL_IMPORTS_KEY = 'tn_gcc_local_imported_roads_v1';
const LOCAL_EDITS_KEY = 'tn_gcc_local_road_edits_v1';
const LOCAL_SOURCES_KEY = 'tn_gcc_local_road_sources_v1';

let baseBundleCache = null;

function readJsonStorage(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export async function loadStaticGccBundle() {
  if (baseBundleCache) return baseBundleCache;

  const [zonesRes, wardsRes, roadsRes] = await Promise.all([
    fetch('/data/gcc_zones.geojson'),
    fetch('/data/gcc_wards_summary.json'),
    fetch('/data/gcc_roads_index.json'),
  ]);

  if (!zonesRes.ok || !wardsRes.ok || !roadsRes.ok) {
    throw new Error('Failed to load Greater Chennai Corporation boundary and road data files.');
  }

  const [zonesGeoJson, wardsSummary, roadsIndex] = await Promise.all([
    zonesRes.json(),
    wardsRes.json(),
    roadsRes.json(),
  ]);

  baseBundleCache = {
    zonesGeoJson,
    wardsSummary,
    roadsIndex,
  };
  return baseBundleCache;
}

function buildDefaultSources(roadCount, junctionCount, generatedAt) {
  return [
    {
      id: 'osm-chennai-overpass',
      name: 'OpenStreetMap Chennai (Overpass API)',
      source_type: 'osm',
      source_url: 'https://www.openstreetmap.org/#map=11/13.0827/80.2707',
      license_note: 'ODbL — OpenStreetMap contributors',
      import_status: 'imported',
      records_imported: roadCount,
      last_imported_at: generatedAt,
      notes: `Real-world GCC road centerlines (${roadCount.toLocaleString()}) and junctions (${junctionCount.toLocaleString()}) matched against GCC zone and ward polygons.`,
    },
    {
      id: 'opencity-street-names-csv',
      name: 'OpenCity Chennai Street Names CSV',
      source_type: 'csv',
      source_url: 'https://data.opencity.in/dataset/chennai-street-names',
      license_note: 'OpenCity Urban Data Portal (Manual CSV download required due to site bot protection)',
      import_status: 'manual_import_ready',
      records_imported: 0,
      last_imported_at: null,
      notes: 'Download CSV from OpenCity and upload using the Road Management Import Wizard.',
    },
    {
      id: 'opencity-road-centerline-kml',
      name: 'OpenCity Chennai Road Centerline KML',
      source_type: 'kml',
      source_url: 'https://data.opencity.in/dataset/chennai-road-centerline',
      license_note: 'OpenCity Urban Data Portal (Manual KML download required due to site bot protection)',
      import_status: 'manual_import_ready',
      records_imported: 0,
      last_imported_at: null,
      notes: 'Download KML from OpenCity and upload using the Road Management Import Wizard.',
    },
    {
      id: 'gcc-official-portal',
      name: 'Greater Chennai Corporation Roads Department',
      source_type: 'official_portal',
      source_url: 'https://chennaicorporation.gov.in/departments/roads/index.htm',
      license_note: 'Official GCC Reference Portal',
      import_status: 'reference_only',
      records_imported: 0,
      last_imported_at: null,
      notes: 'Reference portal for official GCC zone/ward road classifications and Bus Route Roads.',
    },
  ];
}

function mapSupabaseRoadRow(r) {
  return {
    id: r.unique_road_id,
    dbId: r.id,
    name: r.road_name,
    alt: r.alternative_road_name,
    cat: r.road_category,
    zn: r.zone_number,
    zname: r.zone_name,
    wn: r.ward_number,
    loc: r.locality || r.area,
    area: r.area,
    start: r.starting_location,
    end: r.ending_location,
    lat: r.latitude,
    lng: r.longitude,
    len: r.road_length_m,
    lanes: r.number_of_lanes,
    src: r.data_source_id,
    srcName: r.data_source_name,
    status: r.verification_status,
    coords: r.latitude && r.longitude ? [[r.latitude, r.longitude]] : [],
    imported_at: r.imported_at,
  };
}

/**
 * Loads complete GCC Road Database combining:
 * 1. Verified real-world OSM bundle in /public/data/ (all 9,328 GCC roads + 490 junctions + 15 zone GeoJSON + 200 wards)
 * 2. Live Supabase overlays (road_data_sources, zones, wards, roads updates/manual imports, accident_locations)
 * 3. Local browser session overlays (offline/demo imports or verification edits)
 */
export async function fetchGccRoadDatabase({ includeUnpublishedAccidents = false } = {}) {
  const bundle = await loadStaticGccBundle();
  const baseRoads = bundle.roadsIndex?.roads || [];
  const baseJunctions = bundle.roadsIndex?.junctions || [];
  const baseWards = bundle.wardsSummary?.wards || [];

  // Map roads by unique ID so Supabase edits/imports merge cleanly
  const roadMap = new Map();
  baseRoads.forEach((r) => {
    roadMap.set(r.id, {
      ...r,
      accidentCount: 0,
      fatalityCount: 0,
      injuredCount: 0,
      fatalAccidentCount: 0,
      linkedAccidents: [],
    });
  });

  let dataSources = buildDefaultSources(
    baseRoads.length,
    baseJunctions.length,
    bundle.roadsIndex?.generated_at
  );
  let zones = GCC_ZONES_META.map((z) => ({ ...z, centroid_lat: null, centroid_lng: null }));
  let wards = baseWards.map((w) => ({ ...w }));
  let junctions = baseJunctions.map((j) => ({ ...j }));
  let accidentLocations = [];
  let dbSource = 'static-osm-bundle';
  const dbIdToUniqueRoadId = new Map();

  // Compute zone centroids from GeoJSON
  if (bundle.zonesGeoJson?.features) {
    bundle.zonesGeoJson.features.forEach((feat) => {
      const zn = Number(feat.properties?.zone_number);
      const zObj = zones.find((z) => z.zone_number === zn);
      if (zObj && feat.properties?.centroid_lat) {
        zObj.centroid_lat = feat.properties.centroid_lat;
        zObj.centroid_lng = feat.properties.centroid_lng;
      }
    });
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const [sourcesRes, zonesRes, dbRoadsRes, junctionsRes, accLocRes] = await Promise.all([
        supabase.from('road_data_sources').select('*').order('id'),
        supabase.from('zones').select('zone_number, zone_name, ward_range, centroid_lat, centroid_lng').order('zone_number'),
        supabase
          .from('roads')
          .select(
            'id, unique_road_id, road_name, alternative_road_name, road_category, zone_number, zone_name, ward_number, locality, area, starting_location, ending_location, latitude, longitude, road_length_m, number_of_lanes, data_source_id, data_source_name, verification_status, imported_at'
          )
          .limit(3000),
        supabase.from('junctions').select('*').limit(1000),
        supabase
          .from('accident_locations')
          .select(
            'id, accident_id, road_id, junction_id, zone_number, ward_number, general_location, latitude, longitude, match_method, accidents(id, accident_code, accident_date, severity, fatality_count, injured_count, is_published, police_station_id)'
          )
          .limit(2000),
      ]);

      if (!sourcesRes.error && sourcesRes.data?.length) {
        dataSources = sourcesRes.data;
        dbSource = 'supabase+osm-bundle';
      }
      if (!zonesRes.error && zonesRes.data?.length) {
        zones = zonesRes.data;
      }
      if (!junctionsRes.error && junctionsRes.data?.length) {
        junctions = junctionsRes.data;
      }
      if (!dbRoadsRes.error && dbRoadsRes.data?.length) {
        dbRoadsRes.data.forEach((dbRow) => {
          dbIdToUniqueRoadId.set(dbRow.id, dbRow.unique_road_id);
          const existing = roadMap.get(dbRow.unique_road_id);
          const mapped = mapSupabaseRoadRow(dbRow);
          if (existing) {
            roadMap.set(dbRow.unique_road_id, {
              ...existing,
              dbId: dbRow.id,
              name: mapped.name || existing.name,
              alt: mapped.alt ?? existing.alt,
              cat: mapped.cat || existing.cat,
              zn: mapped.zn ?? existing.zn,
              zname: mapped.zname || existing.zname,
              wn: mapped.wn ?? existing.wn,
              loc: mapped.loc ?? existing.loc,
              area: mapped.area ?? existing.area,
              lanes: mapped.lanes ?? existing.lanes,
              status: mapped.status || existing.status,
            });
          } else {
            roadMap.set(dbRow.unique_road_id, {
              ...mapped,
              accidentCount: 0,
              fatalityCount: 0,
              injuredCount: 0,
              fatalAccidentCount: 0,
              linkedAccidents: [],
            });
          }
        });
      }

      if (!accLocRes.error && accLocRes.data?.length) {
        accidentLocations = accLocRes.data
          .filter((row) => row.accidents && (includeUnpublishedAccidents || row.accidents.is_published))
          .map((row) => ({
            id: row.id,
            accidentCode: row.accidents.accident_code,
            accidentDate: row.accidents.accident_date,
            severity: row.accidents.severity,
            fatalityCount: Number(row.accidents.fatality_count || 0),
            injuredCount: Number(row.accidents.injured_count || 0),
            isPublished: Boolean(row.accidents.is_published),
            uniqueRoadId: dbIdToUniqueRoadId.get(row.road_id) || null,
            junctionId: row.junction_id,
            zoneNumber: row.zone_number,
            wardNumber: row.ward_number,
            generalLocation: row.general_location,
            latitude: row.latitude,
            longitude: row.longitude,
            matchMethod: row.match_method,
          }));
      }
    } catch (err) {
      console.warn('GCC Road Service using static OSM bundle fallback:', err.message);
    }
  }

  // Merge local browser edits & CSV/KML imports
  const localImports = readJsonStorage(LOCAL_IMPORTS_KEY, []);
  localImports.forEach((imp) => {
    const key = imp.id || imp.unique_road_id;
    if (!roadMap.has(key)) {
      roadMap.set(key, {
        ...imp,
        id: key,
        accidentCount: 0,
        fatalityCount: 0,
        injuredCount: 0,
        fatalAccidentCount: 0,
        linkedAccidents: [],
        isLocalImport: true,
      });
    }
  });

  const localEdits = readJsonStorage(LOCAL_EDITS_KEY, {});
  Object.entries(localEdits).forEach(([roadId, patch]) => {
    const existing = roadMap.get(roadId);
    if (existing) {
      roadMap.set(roadId, { ...existing, ...patch });
    }
  });

  const localSources = readJsonStorage(LOCAL_SOURCES_KEY, {});
  dataSources = dataSources.map((src) => {
    const ov = localSources[src.id];
    return ov ? { ...src, ...ov } : src;
  });

  // Fallback spatial link if Supabase accident_locations wasn't populated/accessible
  if (accidentLocations.length === 0) {
    try {
      const pubRes = await fetchPublicPublishedRecords();
      const pubRecs = (pubRes.records || []).filter((r) => r.approxLat && r.approxLng);
      const validRoads = Array.from(roadMap.values()).filter((r) => r.lat && r.lng);
      accidentLocations = pubRecs.map((rec) => {
        let bestRoad = null;
        let bestDist = Infinity;
        for (let i = 0; i < validRoads.length; i += 1) {
          const r = validRoads[i];
          const dLat = r.lat - rec.approxLat;
          const dLng = r.lng - rec.approxLng;
          const d2 = dLat * dLat + dLng * dLng;
          if (d2 < bestDist) {
            bestDist = d2;
            bestRoad = r;
          }
        }
        return {
          id: rec.id,
          accidentCode: rec.accidentId || rec.publicId,
          accidentDate: rec.accidentDate,
          severity: rec.severity,
          fatalityCount: Number(rec.fatalityCount || 0),
          injuredCount: Number(rec.injuredCount || 0),
          isPublished: true,
          uniqueRoadId: bestRoad?.id || null,
          zoneNumber: bestRoad?.zn || null,
          wardNumber: bestRoad?.wn || null,
          generalLocation: rec.generalLocation,
          latitude: rec.approxLat,
          longitude: rec.approxLng,
          matchMethod: 'client_nearest_road_spatial',
        };
      });
    } catch {
      accidentLocations = [];
    }
  }

  // Attach accident aggregates to roads
  const roadsNeedingSpatialCheck = [];
  accidentLocations.forEach((loc) => {
    let targetRoad = loc.uniqueRoadId ? roadMap.get(loc.uniqueRoadId) : null;
    if (!targetRoad && loc.latitude && loc.longitude) {
      roadsNeedingSpatialCheck.push(loc);
    }
    if (targetRoad) {
      targetRoad.accidentCount += 1;
      targetRoad.fatalityCount += loc.fatalityCount;
      targetRoad.injuredCount += loc.injuredCount;
      if (loc.severity === 'Fatal') targetRoad.fatalAccidentCount += 1;
      if (targetRoad.linkedAccidents.length < 15) {
        targetRoad.linkedAccidents.push(loc);
      }
    }
  });

  // For any accident_location pointing to a road dbId outside first 3000 query, link by nearest coordinate
  if (roadsNeedingSpatialCheck.length > 0) {
    const coordsRoads = Array.from(roadMap.values()).filter((r) => r.lat && r.lng);
    roadsNeedingSpatialCheck.forEach((loc) => {
      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < coordsRoads.length; i += 1) {
        const r = coordsRoads[i];
        const dist = haversineMeters(loc.latitude, loc.longitude, r.lat, r.lng);
        if (dist < bestDist) {
          bestDist = dist;
          best = r;
        }
      }
      if (best) {
        best.accidentCount += 1;
        best.fatalityCount += loc.fatalityCount;
        best.injuredCount += loc.injuredCount;
        if (loc.severity === 'Fatal') best.fatalAccidentCount += 1;
        if (best.linkedAccidents.length < 15) {
          best.linkedAccidents.push(loc);
        }
      }
    });
  }

  const roads = Array.from(roadMap.values());

  // Compute zone & ward & category stats dynamically from the merged dataset
  const zoneStatsMap = new Map();
  zones.forEach((z) => {
    zoneStatsMap.set(z.zone_number, {
      zone_number: z.zone_number,
      zone_name: z.zone_name,
      ward_range: z.ward_range,
      centroid_lat: z.centroid_lat,
      centroid_lng: z.centroid_lng,
      roadCount: 0,
      verifiedCount: 0,
      pendingCount: 0,
      totalLengthKm: 0,
      accidentCount: 0,
      fatalityCount: 0,
      injuredCount: 0,
    });
  });

  const wardStatsMap = new Map();
  wards.forEach((w) => {
    wardStatsMap.set(w.ward_number, {
      ...w,
      roadCount: 0,
      verifiedCount: 0,
      pendingCount: 0,
      accidentCount: 0,
    });
  });

  const categoryCounts = new Map();
  GCC_ROAD_CATEGORIES.forEach((c) => categoryCounts.set(c, { category: c, count: 0, accidents: 0, lengthKm: 0 }));

  let verifiedRoads = 0;
  let pendingRoads = 0;
  let totalLengthM = 0;

  roads.forEach((r) => {
    if (r.status === 'verified') verifiedRoads += 1;
    else pendingRoads += 1;

    const lenM = Number(r.len || 0);
    totalLengthM += lenM;

    if (r.zn && zoneStatsMap.has(r.zn)) {
      const zs = zoneStatsMap.get(r.zn);
      zs.roadCount += 1;
      if (r.status === 'verified') zs.verifiedCount += 1;
      else zs.pendingCount += 1;
      zs.totalLengthKm += lenM / 1000;
      zs.accidentCount += r.accidentCount;
      zs.fatalityCount += r.fatalityCount;
      zs.injuredCount += r.injuredCount;
    }

    if (r.wn && wardStatsMap.has(r.wn)) {
      const ws = wardStatsMap.get(r.wn);
      ws.roadCount += 1;
      if (r.status === 'verified') ws.verifiedCount += 1;
      else ws.pendingCount += 1;
      ws.accidentCount += r.accidentCount;
    }

    const catEntry = categoryCounts.get(r.cat) || { category: r.cat || 'Other', count: 0, accidents: 0, lengthKm: 0 };
    catEntry.count += 1;
    catEntry.accidents += r.accidentCount;
    catEntry.lengthKm += lenM / 1000;
    categoryCounts.set(catEntry.category, catEntry);
  });

  return {
    zonesGeoJson: bundle.zonesGeoJson,
    zones: Array.from(zoneStatsMap.values()).map((z) => ({
      ...z,
      totalLengthKm: Number(z.totalLengthKm.toFixed(1)),
    })),
    wards: Array.from(wardStatsMap.values()),
    roads,
    junctions,
    dataSources,
    accidentLocations,
    categoryStats: Array.from(categoryCounts.values()).map((c) => ({
      ...c,
      lengthKm: Number(c.lengthKm.toFixed(1)),
    })),
    summary: {
      totalRoads: roads.length,
      verifiedRoads,
      pendingRoads,
      totalJunctions: junctions.length,
      totalLengthKm: Number((totalLengthM / 1000).toFixed(1)),
      zonesCovered: zones.length,
      wardsTotal: wards.length,
      wardsWithBoundaries: wards.filter((w) => w.boundary_available).length,
      wardsMissingBoundaries: wards.filter((w) => !w.boundary_available).map((w) => w.ward_number),
      linkedAccidentsCount: accidentLocations.length,
      roadsWithAccidents: roads.filter((r) => r.accidentCount > 0).length,
    },
    dbSource,
    generatedAt: bundle.roadsIndex?.generated_at,
  };
}

/**
 * Update road verification status, category, alternative name, or lanes
 */
export async function updateGccRoadRecord(road, patch, user) {
  const allowedFields = {
    road_category: patch.cat ?? road.cat,
    verification_status: patch.status ?? road.status,
    alternative_road_name: patch.alt !== undefined ? patch.alt : road.alt,
    number_of_lanes: patch.lanes !== undefined ? (patch.lanes ? Number(patch.lanes) : null) : road.lanes,
    ward_number: patch.wn !== undefined ? (patch.wn ? Number(patch.wn) : null) : road.wn,
  };

  let persistedToSupabase = false;

  if (isSupabaseConfigured && supabase && user) {
    try {
      const { error } = await supabase
        .from('roads')
        .update({
          ...allowedFields,
          updated_at: new Date().toISOString(),
        })
        .eq('unique_road_id', road.id);

      if (!error) {
        persistedToSupabase = true;
      }
    } catch {
      persistedToSupabase = false;
    }
  }

  // Always keep local cache consistent so immediate UI reflects edits cleanly
  const localEdits = readJsonStorage(LOCAL_EDITS_KEY, {});
  localEdits[road.id] = {
    cat: allowedFields.road_category,
    status: allowedFields.verification_status,
    alt: allowedFields.alternative_road_name,
    lanes: allowedFields.number_of_lanes,
    wn: allowedFields.ward_number,
  };
  writeJsonStorage(LOCAL_EDITS_KEY, localEdits);

  return {
    success: true,
    persistedToSupabase,
    updatedPatch: localEdits[road.id],
  };
}

/**
 * Batch import validated CSV/KML road records into Supabase (if authorized session) and local cache
 */
export async function importGccRoadBatch(parsedRecords, sourceMeta, user) {
  if (!Array.isArray(parsedRecords) || parsedRecords.length === 0) {
    return { insertedCount: 0, persistedToSupabase: false };
  }

  let persistedToSupabase = false;
  let supabaseInserted = 0;

  if (isSupabaseConfigured && supabase && user && ['state_admin', 'district_admin'].includes(user.role)) {
    try {
      const { error: srcErr } = await supabase.from('road_data_sources').upsert({
        id: sourceMeta.id,
        name: sourceMeta.name,
        source_type: sourceMeta.sourceType || 'csv',
        source_url: sourceMeta.sourceUrl || 'manual_upload',
        import_status: 'imported',
        records_imported: parsedRecords.length,
        last_imported_at: new Date().toISOString(),
        notes: `Manual browser import by ${user.fullName || user.username} on ${new Date().toISOString()}`,
      });

      if (!srcErr) {
        const CHUNK_SIZE = 100;
        for (let i = 0; i < parsedRecords.length; i += CHUNK_SIZE) {
          const chunk = parsedRecords.slice(i, i + CHUNK_SIZE).map((r) => ({
            unique_road_id: r.id,
            road_name: r.name,
            normalized_name: r.normalized_name,
            alternative_road_name: r.alt,
            road_category: r.cat,
            zone_number: r.zn,
            zone_name: r.zname,
            ward_number: r.wn,
            locality: r.loc,
            area: r.area,
            starting_location: r.start,
            ending_location: r.end,
            latitude: r.lat,
            longitude: r.lng,
            road_length_m: r.len,
            number_of_lanes: r.lanes,
            geometry_summary: r.coords?.length ? `LineString(${r.coords.length} pts)` : null,
            data_source_id: sourceMeta.id,
            data_source_name: sourceMeta.name,
            verification_status: r.status || 'pending_verification',
          }));
          const { error: roadErr } = await supabase
            .from('roads')
            .upsert(chunk, { onConflict: 'unique_road_id', ignoreDuplicates: true });
          if (!roadErr) {
            supabaseInserted += chunk.length;
            persistedToSupabase = true;
          }
        }
      }
    } catch {
      persistedToSupabase = false;
    }
  }

  // Persist locally as well for offline/demo consistency
  const existingLocal = readJsonStorage(LOCAL_IMPORTS_KEY, []);
  const existingIds = new Set(existingLocal.map((r) => r.id));
  const newEntries = parsedRecords.filter((r) => !existingIds.has(r.id));
  writeJsonStorage(LOCAL_IMPORTS_KEY, [...newEntries, ...existingLocal].slice(0, 2000));

  const localSources = readJsonStorage(LOCAL_SOURCES_KEY, {});
  localSources[sourceMeta.id] = {
    import_status: 'imported',
    records_imported: (localSources[sourceMeta.id]?.records_imported || 0) + parsedRecords.length,
    last_imported_at: new Date().toISOString(),
  };
  writeJsonStorage(LOCAL_SOURCES_KEY, localSources);

  return {
    insertedCount: persistedToSupabase ? supabaseInserted : newEntries.length,
    persistedToSupabase,
  };
}

export function clearLocalRoadImports() {
  writeJsonStorage(LOCAL_IMPORTS_KEY, []);
  writeJsonStorage(LOCAL_EDITS_KEY, {});
  writeJsonStorage(LOCAL_SOURCES_KEY, {});
}
