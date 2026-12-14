import { createServer } from 'vite';
import fs from 'fs';

const esc = (s) => String(s ?? '').replace(/'/g, "''");

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});

try {
  const { TAMIL_NADU_STATE, ADMIN_DISTRICTS, POLICE_UNITS, POLICE_STATIONS } = await vite.ssrLoadModule(
    '/src/data/tamilNaduHierarchy.js'
  );
  const { buildInitialDemoDataset } = await vite.ssrLoadModule('/src/data/demoDataset.js');

  let refSql =
    '-- ============================================================================\n' +
    '-- TAMIL NADU ROAD SAFETY PORTAL: Reference Hierarchy Seed\n' +
    '-- ============================================================================\n\n';

  refSql += `INSERT INTO public.states (id, name, code, capital) VALUES ('${esc(
    TAMIL_NADU_STATE.id
  )}', '${esc(TAMIL_NADU_STATE.name)}', '${esc(TAMIL_NADU_STATE.code)}', '${esc(
    TAMIL_NADU_STATE.capital
  )}') ON CONFLICT (id) DO NOTHING;\n\n`;

  refSql +=
    'INSERT INTO public.admin_districts (id, state_id, district_number, name, slug, code, region, headquarters, approx_lat, approx_lng) VALUES\n';
  refSql += ADMIN_DISTRICTS.map(
    (d) =>
      `  ('${esc(d.id)}', 'state-tn', ${d.number}, '${esc(d.name)}', '${esc(d.slug)}', '${esc(
        d.code
      )}', '${esc(d.region)}', '${esc(d.headquarters)}', ${d.lat}, ${d.lng})`
  ).join(',\n');
  refSql += '\nON CONFLICT (id) DO NOTHING;\n\n';

  refSql += 'INSERT INTO public.police_units (id, state_id, parent_unit_id, unit_type, name, code) VALUES\n';
  refSql += POLICE_UNITS.map(
    (u) =>
      `  ('${esc(u.id)}', 'state-tn', ${u.parentId ? `'${esc(u.parentId)}'` : 'NULL'}, '${esc(
        u.unitType
      )}', '${esc(u.name)}', '${esc(u.code)}')`
  ).join(',\n');
  refSql += '\nON CONFLICT (id) DO NOTHING;\n\n';

  refSql +=
    'INSERT INTO public.police_stations (id, state_id, primary_admin_district_id, circle_unit_id, station_code, name, station_type, jurisdiction_note) VALUES\n';
  refSql += POLICE_STATIONS.map(
    (s) =>
      `  ('${esc(s.id)}', 'state-tn', '${esc(s.adminDistrictId)}', '${esc(s.circleId)}', '${esc(
        s.stationCode
      )}', '${esc(s.name)}', '${esc(s.stationType)}', '${esc(s.jurisdictionNote)}')`
  ).join(',\n');
  refSql += '\nON CONFLICT (id) DO NOTHING;\n\n';

  refSql += `INSERT INTO public.police_unit_districts (police_unit_id, admin_district_id, coverage_note) VALUES
  ('unit-comm-gcp', 'dist-chennai', 'Core Greater Chennai Metropolitan jurisdiction'),
  ('unit-comm-avadi', 'dist-chennai', 'Northern Chennai belt overlap (Madhavaram)'),
  ('unit-comm-avadi', 'dist-thiruvallur', 'Avadi & Ambattur industrial belt'),
  ('unit-comm-tambaram', 'dist-chennai', 'Southern IT corridor overlap (Thiruvanmiyur-OMR)'),
  ('unit-comm-tambaram', 'dist-chengalpattu', 'Tambaram & Chengalpattu GST corridor')
ON CONFLICT (police_unit_id, admin_district_id) DO NOTHING;\n\n`;

  refSql += `INSERT INTO public.station_districts (police_station_id, admin_district_id, is_primary)
SELECT id, primary_admin_district_id, TRUE FROM public.police_stations
ON CONFLICT (police_station_id, admin_district_id) DO NOTHING;\n`;

  fs.writeFileSync('supabase/seed.sql', refSql);

  // Also emit chunked accident SQL batches for loading all 5,044 fictional records cleanly
  const { records } = buildInitialDemoDataset();
  const batchSize = 500;
  fs.mkdirSync('supabase/seed_batches', { recursive: true });
  let batchCount = 0;

  for (let i = 0; i < records.length; i += batchSize) {
    const chunk = records.slice(i, i + batchSize);
    batchCount++;
    let bSql =
      'WITH src (accident_id, public_id, state_id, admin_district_id, police_zone_id, police_station_id,\n' +
      '  accident_date, accident_time, time_period, general_location, road_name, road_type,\n' +
      '  approx_lat, approx_lng, accident_type, weather_conditions, road_conditions,\n' +
      '  vehicles_involved, injured_count, fatality_count, severity, public_summary,\n' +
      '  internal_description, workflow_status, is_published, published_at, reporting_officer_name, vehicle_categories) AS (\n  VALUES\n';

    bSql += chunk
      .map((r) => {
        const pgArr = `ARRAY[${r.vehicleCategories.map((v) => `'${esc(v)}'`).join(',')}]::TEXT[]`;
        return `    ('${esc(r.accidentId)}', '${esc(r.publicId)}', 'state-tn', '${esc(
          r.adminDistrictId
        )}', '${esc(r.policeZoneId)}', '${esc(r.policeStationId)}', '${r.accidentDate}'::DATE, '${
          r.accidentTime
        }'::TIME, '${esc(r.timePeriod)}', '${esc(r.generalLocation)}', '${esc(r.roadName)}', '${esc(
          r.roadType
        )}', ${r.approxLat}, ${r.approxLng}, '${esc(r.accidentType)}', '${esc(
          r.weatherConditions
        )}', '${esc(r.roadConditions)}', ${r.vehiclesInvolved}, ${r.injuredCount}, ${
          r.fatalityCount
        }, '${esc(r.severity)}', '${esc(r.publicSummary)}', '${esc(
          r.internalDescription
        )}', '${esc(r.workflowStatus)}', ${r.isPublished}, ${
          r.publishedAt ? `'${r.publishedAt}'::TIMESTAMPTZ` : 'NULL::TIMESTAMPTZ'
        }, '${esc(r.reportingOfficerName)}', ${pgArr})`;
      })
      .join(',\n');

    bSql += '\n),\nins AS (\n  INSERT INTO public.accident_records (\n' +
      '    accident_id, public_id, state_id, admin_district_id, police_zone_id, police_station_id,\n' +
      '    accident_date, accident_time, time_period, general_location, road_name, road_type,\n' +
      '    approx_lat, approx_lng, accident_type, weather_conditions, road_conditions,\n' +
      '    vehicles_involved, injured_count, fatality_count, severity, public_summary,\n' +
      '    internal_description, workflow_status, is_published, published_at, reporting_officer_name, is_demo_data\n' +
      '  )\n  SELECT accident_id, public_id, state_id, admin_district_id, police_zone_id, police_station_id,\n' +
      '    accident_date, accident_time, time_period, general_location, road_name, road_type,\n' +
      '    approx_lat, approx_lng, accident_type, weather_conditions, road_conditions,\n' +
      '    vehicles_involved, injured_count, fatality_count, severity, public_summary,\n' +
      '    internal_description, workflow_status, is_published, published_at, reporting_officer_name, TRUE\n  FROM src\n' +
      '  ON CONFLICT (accident_id) DO NOTHING\n  RETURNING *\n),\npub AS (\n' +
      '  INSERT INTO public.published_accident_records (\n' +
      '    source_record_id, public_id, admin_district_id, accident_date, time_period,\n' +
      '    general_location, approx_lat, approx_lng, vehicle_categories, accident_type,\n' +
      '    weather_conditions, road_conditions, vehicles_involved, injured_count, fatality_count,\n' +
      '    severity, public_summary, is_demo_data, published_at\n' +
      '  )\n  SELECT ins.id, ins.public_id, ins.admin_district_id, ins.accident_date, ins.time_period,\n' +
      '    ins.general_location, ins.approx_lat, ins.approx_lng, src.vehicle_categories, ins.accident_type,\n' +
      '    ins.weather_conditions, ins.road_conditions, ins.vehicles_involved, ins.injured_count, ins.fatality_count,\n' +
      '    ins.severity, ins.public_summary, ins.is_demo_data, COALESCE(ins.published_at, NOW())\n' +
      '  FROM ins JOIN src ON src.accident_id = ins.accident_id WHERE ins.is_published = TRUE\n' +
      '  ON CONFLICT (public_id) DO NOTHING\n)\n' +
      'INSERT INTO public.accident_vehicles (accident_record_id, vehicle_category, vehicle_count)\n' +
      'SELECT ins.id, vc, 1 FROM ins JOIN src ON src.accident_id = ins.accident_id CROSS JOIN LATERAL unnest(src.vehicle_categories) AS vc;\n';

    fs.writeFileSync(`supabase/seed_batches/batch_${String(batchCount).padStart(2, '0')}.sql`, bSql);
  }

  console.log(`Generated supabase/seed.sql and ${batchCount} seed batches for ${records.length} records.`);
} finally {
  await vite.close();
}
