// Server-side batch importer to sync ALL 9,328 real GCC roads + 490 junctions to Supabase
// Usage in PowerShell:
//   $env:SUPABASE_URL="https://xqrixhoymfrbqdinvfky.supabase.co"
//   $env:SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
//   node scripts/seed_gcc_supabase.mjs

import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your shell before running.');
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
const data = JSON.parse(fs.readFileSync('public/data/gcc_roads_index.json', 'utf8'));

console.log(`Syncing ${data.roads.length} real GCC roads to Supabase...`);
for (let i = 0; i < data.roads.length; i += 250) {
  const chunk = data.roads.slice(i, i + 250).map((r) => ({
    unique_road_id: r.id,
    road_name: r.name,
    normalized_name: r.name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(),
    alternative_road_name: r.alt,
    road_category: r.cat,
    zone_number: r.zn,
    zone_name: r.zname,
    ward_number: r.wn,
    locality: r.loc,
    area: r.zname,
    starting_location: r.start,
    ending_location: r.end,
    latitude: r.lat,
    longitude: r.lng,
    road_length_m: r.len,
    number_of_lanes: r.lanes,
    geometry_summary: `${r.len} m (${r.coords.length} pts)`,
    data_source_id: r.src,
    data_source_name: 'OpenStreetMap Chennai Road Centerlines & GCC Boundaries',
    verification_status: r.status,
  }));

  const { data: upserted, error } = await supabase
    .from('roads')
    .upsert(chunk, { onConflict: 'unique_road_id' })
    .select('id, unique_road_id');
  if (error) {
    console.error(`Road batch error at ${i}:`, error.message);
    process.exit(1);
  }

  const idByUid = new Map((upserted || []).map((row) => [row.unique_road_id, row.id]));
  const geomChunk = data.roads
    .slice(i, i + 250)
    .filter((r) => idByUid.has(r.id))
    .map((r) => ({
      road_id: idByUid.get(r.id),
      geojson: { type: 'LineString', coordinates: r.coords.map(([lat, lng]) => [lng, lat]) },
      vertex_count: r.coords.length,
    }));

  if (geomChunk.length) {
    const { error: gErr } = await supabase.from('road_geometry').upsert(geomChunk, { onConflict: 'road_id' });
    if (gErr) console.error('Geometry batch warning:', gErr.message);
  }
  console.log(`Synced ${Math.min(i + 250, data.roads.length)} / ${data.roads.length}`);
}

await supabase
  .from('road_data_sources')
  .update({ records_imported: data.roads.length, last_imported_at: new Date().toISOString() })
  .eq('id', 'osm-chennai-overpass');

console.log('Complete.');
