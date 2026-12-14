import fs from 'fs';
import path from 'path';

const SCRATCH_DIR = 'C:/Users/vijay/.gemini/antigravity/brain/0971eabd-ffba-4bf9-abee-e70a1d98336d/scratch/gcc_data';
const OUT_DIR = path.join(SCRATCH_DIR, 'mcp_core_sql');
fs.mkdirSync(OUT_DIR, { recursive: true });
for (const f of fs.readdirSync(OUT_DIR)) fs.unlinkSync(path.join(OUT_DIR, f));

const roadsIndex = JSON.parse(fs.readFileSync('public/data/gcc_roads_index.json', 'utf8'));

function sqlStr(v) {
  if (v === null || v === undefined) return 'NULL';
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function simplifyLine(coords, maxPts = 6) {
  if (coords.length <= maxPts) return coords;
  const out = [];
  const step = (coords.length - 1) / (maxPts - 1);
  for (let i = 0; i < maxPts - 1; i++) out.push(coords[Math.round(i * step)]);
  out.push(coords[coords.length - 1]);
  return out;
}

// Select ALL NH(15), SH(152), Bus Route(219), Main Roads(564), Junctions(4), Interior(33) = 987
// plus 1-2 Corporation/Service/Residential per ward so all 9 categories & all wards are represented cleanly in live Supabase
const selectedMap = new Map();
for (const r of roadsIndex.roads) {
  if (['National Highways', 'State Highways', 'Bus Route Roads', 'Main Roads', 'Junctions', 'Interior Roads'].includes(r.cat)) {
    selectedMap.set(r.id, r);
  }
}

for (const cat of ['Corporation Roads', 'Service Roads', 'Residential Streets']) {
  const arr = roadsIndex.roads.filter((r) => r.cat === cat).sort((a, b) => b.len - a.len);
  const perWard = new Map();
  for (const r of arr) {
    const k = `${cat}:${r.wn || 'Z' + r.zn}`;
    const c = perWard.get(k) || 0;
    if (c < 1 && selectedMap.size < 1350) {
      selectedMap.set(r.id, r);
      perWard.set(k, c + 1);
    }
  }
}

const coreRoads = Array.from(selectedMap.values());
const BATCH = 115;
let idx = 1;
for (let i = 0; i < coreRoads.length; i += BATCH) {
  const chunk = coreRoads.slice(i, i + BATCH);
  let sql = `INSERT INTO public.roads (unique_road_id, road_name, normalized_name, alternative_road_name, road_category, zone_number, zone_name, ward_number, locality, area, starting_location, ending_location, latitude, longitude, road_length_m, number_of_lanes, geometry_summary, data_source_id, data_source_name, verification_status)
SELECT v.uid, v.nm, lower(regexp_replace(v.nm, '[^a-zA-Z0-9 ]', ' ', 'g')), v.alt, v.cat, v.zn, z.zone_name, v.wn, v.loc, z.zone_name, v.st, v.en, v.lat, v.lng, v.len, v.lanes, v.gs, 'osm-chennai-overpass', 'OpenStreetMap Chennai Road Centerlines & GCC Boundaries', v.stat
FROM (VALUES\n`;
  sql += chunk
    .map(
      (r) =>
        `(${sqlStr(r.id)},${sqlStr(r.name)},${sqlStr(r.alt)},${sqlStr(r.cat)},${r.zn},${r.wn ?? 'NULL'},${sqlStr(r.loc)},${sqlStr(r.start)},${sqlStr(r.end)},${r.lat},${r.lng},${r.len},${r.lanes ?? 'NULL'},${sqlStr(`${r.len}m`)},${sqlStr(r.status)})`
    )
    .join(',\n');
  sql += `\n) AS v(uid,nm,alt,cat,zn,wn,loc,st,en,lat,lng,len,lanes,gs,stat) JOIN public.zones z ON z.zone_number=v.zn ON CONFLICT (unique_road_id) DO NOTHING;\n`;

  sql += `INSERT INTO public.road_geometry (road_id, geojson, vertex_count) SELECT r.id, v.gj::jsonb, v.vc FROM (VALUES\n`;
  sql += chunk
    .map((r) => {
      const pts = simplifyLine(r.coords, 6);
      const gj = JSON.stringify({ type: 'LineString', coordinates: pts.map(([lat, lng]) => [lng, lat]) });
      return `(${sqlStr(r.id)},${sqlStr(gj)},${pts.length})`;
    })
    .join(',\n');
  sql += `\n) AS v(uid,gj,vc) JOIN public.roads r ON r.unique_road_id=v.uid ON CONFLICT (road_id) DO NOTHING;\n`;

  fs.writeFileSync(path.join(OUT_DIR, `r_${String(idx).padStart(2, '0')}.sql`), sql);
  idx++;
}

const halfJ = Math.ceil(roadsIndex.junctions.length / 2);
[roadsIndex.junctions.slice(0, halfJ), roadsIndex.junctions.slice(halfJ)].forEach((jChunk, ji) => {
  let jSql = `INSERT INTO public.junctions (unique_junction_id, junction_name, junction_type, zone_number, ward_number, road_id, latitude, longitude, data_source_id, verification_status)
SELECT v.uid, v.nm, v.jt, v.zn, v.wn, r.id, v.lat, v.lng, 'osm-chennai-overpass', v.stat FROM (VALUES\n`;
  jSql += jChunk
    .map(
      (j) =>
        `(${sqlStr(j.unique_junction_id)},${sqlStr(j.junction_name)},${sqlStr(j.junction_type)},${j.zone_number ?? 'NULL'},${j.ward_number ?? 'NULL'},${sqlStr(j.linked_road_unique_id)},${j.latitude},${j.longitude},${sqlStr(j.verification_status)})`
    )
    .join(',\n');
  jSql += `\n) AS v(uid,nm,jt,zn,wn,ruid,lat,lng,stat) LEFT JOIN public.roads r ON r.unique_road_id=v.ruid ON CONFLICT (unique_junction_id) DO NOTHING;\n`;
  fs.writeFileSync(path.join(OUT_DIR, `j_0${ji + 1}.sql`), jSql);
});

console.log(`Generated ${idx - 1} core road SQL batches (${coreRoads.length} roads across all 9 categories) + 2 junction batches in ${OUT_DIR}`);
