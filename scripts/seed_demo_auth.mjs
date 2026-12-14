// Server-side helper script to provision demo users in Supabase Auth (NEVER import in frontend!)
// Usage (in PowerShell):
//   $env:SUPABASE_URL="https://xqrixhoymfrbqdinvfky.supabase.co"
//   $env:SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
//   $env:DEMO_CHENNAI_PASSWORD="your-local-demo-password"
//   node scripts/seed_demo_auth.mjs

import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const chennaiPassword = process.env.DEMO_CHENNAI_PASSWORD;
const otherDemoPassword = process.env.DEMO_OTHER_PASSWORD;

if (!url || !serviceKey || !chennaiPassword) {
  console.error('Missing required env vars: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DEMO_CHENNAI_PASSWORD');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const users = [
  {
    username: 'chennai',
    email: 'chennai@tnpolice.demo',
    password: chennaiPassword,
    full_name: 'Chennai Administrator',
    designation: 'District Administrator — Chennai',
    badge_number: 'TN-DA-CHN-01',
    role: 'district_admin',
    admin_district_id: 'dist-chennai',
    police_zone_id: 'unit-zone-metro',
    police_station_id: null,
    perms: { can_create: false, can_edit: false, can_approve: true, can_publish: true },
  },
  ...(otherDemoPassword
    ? [
        {
          username: 'tn_state_admin',
          email: 'tn_state_admin@tnpolice.demo',
          password: otherDemoPassword,
          full_name: 'State Administrator (TN)',
          designation: 'Additional DGP — State Road Safety & Traffic Wing',
          badge_number: 'TN-HQ-001',
          role: 'state_admin',
          admin_district_id: null,
          police_zone_id: null,
          police_station_id: null,
          perms: { can_create: false, can_edit: false, can_approve: true, can_publish: true },
        },
        {
          username: 'anna_nagar_tiw',
          email: 'anna_nagar_tiw@tnpolice.demo',
          password: otherDemoPassword,
          full_name: 'Insp. R. Karthikeyan',
          designation: 'Station Officer — Anna Nagar TIW',
          badge_number: 'TN-TIW-ANR-14',
          role: 'station_officer',
          admin_district_id: 'dist-chennai',
          police_zone_id: 'unit-zone-metro',
          police_station_id: 'ps-chn-anna-nagar',
          perms: { can_create: true, can_edit: true, can_approve: false, can_publish: false },
        },
      ]
    : []),
];

for (const u of users) {
  const { data: created, error } = await supabase.auth.admin.createUser({
    email: u.email,
    password: u.password,
    email_confirm: true,
    app_metadata: { role: u.role },
  });
  if (error) {
    console.error(`Error creating ${u.username}:`, error.message);
    continue;
  }
  const userId = created.user.id;
  const { error: profErr } = await supabase.from('profiles').upsert({
    id: userId,
    username: u.username,
    email: u.email,
    full_name: u.full_name,
    designation: u.designation,
    badge_number: u.badge_number,
    role: u.role,
    state_id: 'state-tn',
    admin_district_id: u.admin_district_id,
    police_zone_id: u.police_zone_id,
    police_station_id: u.police_station_id,
    is_demo_account: true,
    is_active: true,
  });
  if (profErr) console.error(`Profile error for ${u.username}:`, profErr.message);

  const { error: ujErr } = await supabase.from('user_jurisdictions').insert({
    user_id: userId,
    admin_district_id: u.admin_district_id,
    police_unit_id: u.police_zone_id,
    police_station_id: u.police_station_id,
    ...u.perms,
  });
  if (ujErr) console.error(`Jurisdiction error for ${u.username}:`, ujErr.message);

  console.log(`Provisioned ${u.username} (${u.role}) -> ${userId}`);
}
