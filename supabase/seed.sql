-- ============================================================================
-- SEED DATA: Tamil Nadu State, All 38 Administrative Districts,
-- Police Hierarchy Units, and Sample Police Stations
-- ============================================================================

INSERT INTO public.states (id, name, code, capital)
VALUES ('state-tn', 'Tamil Nadu', 'TN', 'Chennai')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admin_districts (id, state_id, district_number, name, code, region, headquarters) VALUES
  ('dist-ariyalur', 'state-tn', 1, 'Ariyalur', 'ARY', 'Central', 'Ariyalur'),
  ('dist-chengalpattu', 'state-tn', 2, 'Chengalpattu', 'CGL', 'North', 'Chengalpattu'),
  ('dist-chennai', 'state-tn', 3, 'Chennai', 'CHN', 'North (Metro)', 'Chennai'),
  ('dist-coimbatore', 'state-tn', 4, 'Coimbatore', 'CBE', 'West', 'Coimbatore'),
  ('dist-cuddalore', 'state-tn', 5, 'Cuddalore', 'CUD', 'North', 'Cuddalore'),
  ('dist-dharmapuri', 'state-tn', 6, 'Dharmapuri', 'DPI', 'West', 'Dharmapuri'),
  ('dist-dindigul', 'state-tn', 7, 'Dindigul', 'DGL', 'South', 'Dindigul'),
  ('dist-erode', 'state-tn', 8, 'Erode', 'ERD', 'West', 'Erode'),
  ('dist-kallakurichi', 'state-tn', 9, 'Kallakurichi', 'KLK', 'North', 'Kallakurichi'),
  ('dist-kancheepuram', 'state-tn', 10, 'Kancheepuram', 'KPM', 'North', 'Kancheepuram'),
  ('dist-kanniyakumari', 'state-tn', 11, 'Kanniyakumari', 'KKM', 'South', 'Nagercoil'),
  ('dist-karur', 'state-tn', 12, 'Karur', 'KRR', 'Central', 'Karur'),
  ('dist-krishnagiri', 'state-tn', 13, 'Krishnagiri', 'KRI', 'West', 'Krishnagiri'),
  ('dist-madurai', 'state-tn', 14, 'Madurai', 'MDU', 'South', 'Madurai'),
  ('dist-mayiladuthurai', 'state-tn', 15, 'Mayiladuthurai', 'MYD', 'Central', 'Mayiladuthurai'),
  ('dist-nagapattinam', 'state-tn', 16, 'Nagapattinam', 'NGP', 'Central', 'Nagapattinam'),
  ('dist-namakkal', 'state-tn', 17, 'Namakkal', 'NMK', 'West', 'Namakkal'),
  ('dist-perambalur', 'state-tn', 18, 'Perambalur', 'PBL', 'Central', 'Perambalur'),
  ('dist-pudukkottai', 'state-tn', 19, 'Pudukkottai', 'PDK', 'Central', 'Pudukkottai'),
  ('dist-ramanathapuram', 'state-tn', 20, 'Ramanathapuram', 'RMD', 'South', 'Ramanathapuram'),
  ('dist-ranipet', 'state-tn', 21, 'Ranipet', 'RNP', 'North', 'Ranipet'),
  ('dist-salem', 'state-tn', 22, 'Salem', 'SLM', 'West', 'Salem'),
  ('dist-sivaganga', 'state-tn', 23, 'Sivaganga', 'SVG', 'South', 'Sivaganga'),
  ('dist-tenkasi', 'state-tn', 24, 'Tenkasi', 'TKS', 'South', 'Tenkasi'),
  ('dist-thanjavur', 'state-tn', 25, 'Thanjavur', 'TNJ', 'Central', 'Thanjavur'),
  ('dist-theni', 'state-tn', 26, 'Theni', 'THN', 'South', 'Theni'),
  ('dist-thiruvallur', 'state-tn', 27, 'Thiruvallur', 'TLR', 'North', 'Thiruvallur'),
  ('dist-thiruvarur', 'state-tn', 28, 'Thiruvarur', 'TVR', 'Central', 'Thiruvarur'),
  ('dist-thoothukkudi', 'state-tn', 29, 'Thoothukkudi', 'TTK', 'South', 'Thoothukkudi'),
  ('dist-tiruchirappalli', 'state-tn', 30, 'Tiruchirappalli', 'TRY', 'Central', 'Tiruchirappalli'),
  ('dist-tirunelveli', 'state-tn', 31, 'Tirunelveli', 'TNV', 'South', 'Tirunelveli'),
  ('dist-tirupathur', 'state-tn', 32, 'Tirupathur', 'TPT', 'North', 'Tirupathur'),
  ('dist-tiruppur', 'state-tn', 33, 'Tiruppur', 'TPR', 'West', 'Tiruppur'),
  ('dist-tiruvannamalai', 'state-tn', 34, 'Tiruvannamalai', 'TVM', 'North', 'Tiruvannamalai'),
  ('dist-vellore', 'state-tn', 35, 'Vellore', 'VLR', 'North', 'Vellore'),
  ('dist-viluppuram', 'state-tn', 36, 'Viluppuram', 'VPM', 'North', 'Viluppuram'),
  ('dist-virudhunagar', 'state-tn', 37, 'Virudhunagar', 'VNR', 'South', 'Virudhunagar'),
  ('dist-nilgiris', 'state-tn', 38, 'The Nilgiris', 'NLG', 'West', 'Udhagamandalam')
ON CONFLICT (id) DO NOTHING;

-- Sample Police Hierarchy Units (Zones -> Commissionerates/Ranges -> Police Districts -> Subdivisions -> Circles)
INSERT INTO public.police_units (id, state_id, parent_unit_id, unit_type, name, code) VALUES
  ('unit-zone-metro', 'state-tn', NULL, 'zone', 'Metropolitan Police Commissionerates', 'ZN-MTR'),
  ('unit-zone-north', 'state-tn', NULL, 'zone', 'North Zone', 'ZN-NTH'),
  ('unit-zone-central', 'state-tn', NULL, 'zone', 'Central Zone', 'ZN-CNT'),
  ('unit-zone-west', 'state-tn', NULL, 'zone', 'West Zone', 'ZN-WST'),
  ('unit-zone-south', 'state-tn', NULL, 'zone', 'South Zone', 'ZN-STH'),

  ('unit-comm-gcp', 'state-tn', 'unit-zone-metro', 'commissionerate', 'Greater Chennai Police Commissionerate', 'GCP'),
  ('unit-comm-avadi', 'state-tn', 'unit-zone-metro', 'commissionerate', 'Avadi Police Commissionerate', 'AVD-C'),
  ('unit-comm-tambaram', 'state-tn', 'unit-zone-metro', 'commissionerate', 'Tambaram Police Commissionerate', 'TBM-C'),

  ('unit-pd-gcp-west', 'state-tn', 'unit-comm-gcp', 'police_district', 'Chennai West Traffic & L&O District', 'PD-GCP-W'),
  ('unit-pd-gcp-south', 'state-tn', 'unit-comm-gcp', 'police_district', 'Chennai South Traffic & L&O District', 'PD-GCP-S'),
  ('unit-pd-redhills', 'state-tn', 'unit-comm-avadi', 'police_district', 'Red Hills Police District', 'PD-RHL'),
  ('unit-pd-pallikaranai', 'state-tn', 'unit-comm-tambaram', 'police_district', 'Pallikaranai Police District', 'PD-PLK'),

  ('unit-sd-anna-nagar', 'state-tn', 'unit-pd-gcp-west', 'subdivision', 'Anna Nagar Subdivision', 'SD-ANR'),
  ('unit-sd-guindy', 'state-tn', 'unit-pd-gcp-south', 'subdivision', 'Guindy & St. Thomas Mount Subdivision', 'SD-GND'),
  ('unit-sd-madhavaram', 'state-tn', 'unit-pd-redhills', 'subdivision', 'Madhavaram Outer Subdivision', 'SD-MDV'),
  ('unit-sd-sholinganallur', 'state-tn', 'unit-pd-pallikaranai', 'subdivision', 'Sholinganallur IT Corridor Subdivision', 'SD-SHL'),

  ('unit-cir-anna-nagar', 'state-tn', 'unit-sd-anna-nagar', 'circle', 'Anna Nagar Traffic Circle', 'CIR-ANR'),
  ('unit-cir-guindy', 'state-tn', 'unit-sd-guindy', 'circle', 'Guindy & Kathipara Circle', 'CIR-GND'),
  ('unit-cir-madhavaram', 'state-tn', 'unit-sd-madhavaram', 'circle', 'Madhavaram Bypass Circle', 'CIR-MDV'),
  ('unit-cir-sholinganallur', 'state-tn', 'unit-sd-sholinganallur', 'circle', 'Sholinganallur & ECR Circle', 'CIR-SHL')
ON CONFLICT (id) DO NOTHING;

-- Sample Chennai Police Stations demonstrating Non-1:1 Jurisdictions
INSERT INTO public.police_stations (id, state_id, admin_district_id, circle_unit_id, station_code, name, station_type, jurisdiction_note) VALUES
  ('ps-chn-anna-nagar', 'state-tn', 'dist-chennai', 'unit-cir-anna-nagar', 'TN-GCP-TIW-01', 'Anna Nagar Traffic Investigation Wing', 'Traffic Investigation Wing', 'Greater Chennai Police Commissionerate'),
  ('ps-chn-guindy', 'state-tn', 'dist-chennai', 'unit-cir-guindy', 'TN-GCP-TIW-07', 'Guindy Kathipara Traffic Investigation Wing', 'Traffic Investigation Wing', 'Greater Chennai Police Commissionerate'),
  ('ps-chn-madhavaram', 'state-tn', 'dist-chennai', 'unit-cir-madhavaram', 'TN-AVD-TIW-01', 'Madhavaram Bypass Traffic Station', 'Traffic Investigation Wing', 'Chennai Admin District — Policed by Avadi Commissionerate'),
  ('ps-chn-sholinganallur', 'state-tn', 'dist-chennai', 'unit-cir-sholinganallur', 'TN-TBM-TIW-01', 'Sholinganallur OMR Traffic Station', 'Traffic Investigation Wing', 'Chennai Admin District — Policed by Tambaram Commissionerate')
ON CONFLICT (id) DO NOTHING;
