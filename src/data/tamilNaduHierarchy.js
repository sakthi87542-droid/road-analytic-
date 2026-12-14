// Tamil Nadu State, 38 Administrative Districts (with slugs & generalized coordinates),
// and Flexible Non-1:1 Police Administrative Hierarchy.

export const TAMIL_NADU_STATE = {
  id: 'state-tn',
  name: 'Tamil Nadu',
  code: 'TN',
  capital: 'Chennai',
};

export const ADMIN_DISTRICTS = [
  { id: 'dist-ariyalur', number: 1, name: 'Ariyalur', slug: 'ariyalur', code: 'ARY', region: 'Central', headquarters: 'Ariyalur', lat: 11.1401, lng: 79.0786 },
  { id: 'dist-chengalpattu', number: 2, name: 'Chengalpattu', slug: 'chengalpattu', code: 'CGL', region: 'North', headquarters: 'Chengalpattu', lat: 12.6918, lng: 79.9766 },
  { id: 'dist-chennai', number: 3, name: 'Chennai', slug: 'chennai', code: 'CHN', region: 'North (Metro)', headquarters: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { id: 'dist-coimbatore', number: 4, name: 'Coimbatore', slug: 'coimbatore', code: 'CBE', region: 'West', headquarters: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { id: 'dist-cuddalore', number: 5, name: 'Cuddalore', slug: 'cuddalore', code: 'CUD', region: 'North', headquarters: 'Cuddalore', lat: 11.748, lng: 79.7714 },
  { id: 'dist-dharmapuri', number: 6, name: 'Dharmapuri', slug: 'dharmapuri', code: 'DPI', region: 'West', headquarters: 'Dharmapuri', lat: 12.1211, lng: 78.1582 },
  { id: 'dist-dindigul', number: 7, name: 'Dindigul', slug: 'dindigul', code: 'DGL', region: 'South', headquarters: 'Dindigul', lat: 10.3624, lng: 77.9695 },
  { id: 'dist-erode', number: 8, name: 'Erode', slug: 'erode', code: 'ERD', region: 'West', headquarters: 'Erode', lat: 11.341, lng: 77.7172 },
  { id: 'dist-kallakurichi', number: 9, name: 'Kallakurichi', slug: 'kallakurichi', code: 'KLK', region: 'North', headquarters: 'Kallakurichi', lat: 11.7384, lng: 78.9639 },
  { id: 'dist-kancheepuram', number: 10, name: 'Kancheepuram', slug: 'kancheepuram', code: 'KPM', region: 'North', headquarters: 'Kancheepuram', lat: 12.8342, lng: 79.7036 },
  { id: 'dist-kanniyakumari', number: 11, name: 'Kanniyakumari', slug: 'kanniyakumari', code: 'KKM', region: 'South', headquarters: 'Nagercoil', lat: 8.1833, lng: 77.4119 },
  { id: 'dist-karur', number: 12, name: 'Karur', slug: 'karur', code: 'KRR', region: 'Central', headquarters: 'Karur', lat: 10.9601, lng: 78.0766 },
  { id: 'dist-krishnagiri', number: 13, name: 'Krishnagiri', slug: 'krishnagiri', code: 'KRI', region: 'West', headquarters: 'Krishnagiri', lat: 12.5186, lng: 78.2137 },
  { id: 'dist-madurai', number: 14, name: 'Madurai', slug: 'madurai', code: 'MDU', region: 'South', headquarters: 'Madurai', lat: 9.9252, lng: 78.1198 },
  { id: 'dist-mayiladuthurai', number: 15, name: 'Mayiladuthurai', slug: 'mayiladuthurai', code: 'MYD', region: 'Central', headquarters: 'Mayiladuthurai', lat: 11.1035, lng: 79.655 },
  { id: 'dist-nagapattinam', number: 16, name: 'Nagapattinam', slug: 'nagapattinam', code: 'NGP', region: 'Central', headquarters: 'Nagapattinam', lat: 10.7672, lng: 79.8449 },
  { id: 'dist-namakkal', number: 17, name: 'Namakkal', slug: 'namakkal', code: 'NMK', region: 'West', headquarters: 'Namakkal', lat: 11.2189, lng: 78.1674 },
  { id: 'dist-perambalur', number: 18, name: 'Perambalur', slug: 'perambalur', code: 'PBL', region: 'Central', headquarters: 'Perambalur', lat: 11.2342, lng: 78.8807 },
  { id: 'dist-pudukkottai', number: 19, name: 'Pudukkottai', slug: 'pudukkottai', code: 'PDK', region: 'Central', headquarters: 'Pudukkottai', lat: 10.3833, lng: 78.8001 },
  { id: 'dist-ramanathapuram', number: 20, name: 'Ramanathapuram', slug: 'ramanathapuram', code: 'RMD', region: 'South', headquarters: 'Ramanathapuram', lat: 9.3639, lng: 78.8395 },
  { id: 'dist-ranipet', number: 21, name: 'Ranipet', slug: 'ranipet', code: 'RNP', region: 'North', headquarters: 'Ranipet', lat: 12.9275, lng: 79.333 },
  { id: 'dist-salem', number: 22, name: 'Salem', slug: 'salem', code: 'SLM', region: 'West', headquarters: 'Salem', lat: 11.6643, lng: 78.146 },
  { id: 'dist-sivaganga', number: 23, name: 'Sivaganga', slug: 'sivaganga', code: 'SVG', region: 'South', headquarters: 'Sivaganga', lat: 9.8433, lng: 78.4809 },
  { id: 'dist-tenkasi', number: 24, name: 'Tenkasi', slug: 'tenkasi', code: 'TKS', region: 'South', headquarters: 'Tenkasi', lat: 8.9594, lng: 77.3152 },
  { id: 'dist-thanjavur', number: 25, name: 'Thanjavur', slug: 'thanjavur', code: 'TNJ', region: 'Central', headquarters: 'Thanjavur', lat: 10.787, lng: 79.1378 },
  { id: 'dist-theni', number: 26, name: 'Theni', slug: 'theni', code: 'THN', region: 'South', headquarters: 'Theni', lat: 10.0104, lng: 77.4768 },
  { id: 'dist-thiruvallur', number: 27, name: 'Thiruvallur', slug: 'thiruvallur', code: 'TLR', region: 'North', headquarters: 'Thiruvallur', lat: 13.1436, lng: 79.9089 },
  { id: 'dist-thiruvarur', number: 28, name: 'Thiruvarur', slug: 'thiruvarur', code: 'TVR', region: 'Central', headquarters: 'Thiruvarur', lat: 10.7661, lng: 79.6344 },
  { id: 'dist-thoothukkudi', number: 29, name: 'Thoothukkudi', slug: 'thoothukkudi', code: 'TTK', region: 'South', headquarters: 'Thoothukkudi', lat: 8.7642, lng: 78.1348 },
  { id: 'dist-tiruchirappalli', number: 30, name: 'Tiruchirappalli', slug: 'tiruchirappalli', code: 'TRY', region: 'Central', headquarters: 'Tiruchirappalli', lat: 10.7905, lng: 78.7047 },
  { id: 'dist-tirunelveli', number: 31, name: 'Tirunelveli', slug: 'tirunelveli', code: 'TNV', region: 'South', headquarters: 'Tirunelveli', lat: 8.7139, lng: 77.7567 },
  { id: 'dist-tirupathur', number: 32, name: 'Tirupathur', slug: 'tirupathur', code: 'TPT', region: 'North', headquarters: 'Tirupathur', lat: 12.495, lng: 78.5678 },
  { id: 'dist-tiruppur', number: 33, name: 'Tiruppur', slug: 'tiruppur', code: 'TPR', region: 'West', headquarters: 'Tiruppur', lat: 11.1085, lng: 77.3411 },
  { id: 'dist-tiruvannamalai', number: 34, name: 'Tiruvannamalai', slug: 'tiruvannamalai', code: 'TVM', region: 'North', headquarters: 'Tiruvannamalai', lat: 12.2253, lng: 79.0747 },
  { id: 'dist-vellore', number: 35, name: 'Vellore', slug: 'vellore', code: 'VLR', region: 'North', headquarters: 'Vellore', lat: 12.9165, lng: 79.1325 },
  { id: 'dist-viluppuram', number: 36, name: 'Viluppuram', slug: 'viluppuram', code: 'VPM', region: 'North', headquarters: 'Viluppuram', lat: 11.9401, lng: 79.4861 },
  { id: 'dist-virudhunagar', number: 37, name: 'Virudhunagar', slug: 'virudhunagar', code: 'VNR', region: 'South', headquarters: 'Virudhunagar', lat: 9.568, lng: 77.9624 },
  { id: 'dist-nilgiris', number: 38, name: 'The Nilgiris', slug: 'the-nilgiris', code: 'NLG', region: 'West', headquarters: 'Udhagamandalam', lat: 11.4102, lng: 76.695 },
];

// Generalized public area centroids for Chennai (no sensitive exact incident coordinates!)
export const CHENNAI_GENERAL_AREAS = [
  { id: 'area-anna-nagar', number: 1, name: 'Anna Nagar', slug: 'anna-nagar', code: 'ANR', zone: 'West Chennai', road: '2nd Avenue & Roundtana', roadType: 'Urban Arterial', lat: 13.085, lng: 80.2101, stationId: 'ps-chn-anna-nagar' },
  { id: 'area-t-nagar', number: 2, name: 'T Nagar', slug: 't-nagar', code: 'TNR', zone: 'Central Chennai', road: 'Usman Road & Anna Salai', roadType: 'Commercial Arterial', lat: 13.0418, lng: 80.2341, stationId: 'ps-chn-tnagar' },
  { id: 'area-velachery', number: 3, name: 'Velachery', slug: 'velachery', code: 'VLC', zone: 'South Chennai', road: 'Velachery Bypass & 100ft Road', roadType: 'Urban Ring Road', lat: 12.9815, lng: 80.218, stationId: 'ps-chn-guindy' },
  { id: 'area-guindy', number: 4, name: 'Guindy', slug: 'guindy', code: 'GND', zone: 'South Chennai', road: 'Kathipara Interchange & GST Road', roadType: 'National Highway', lat: 13.0067, lng: 80.2206, stationId: 'ps-chn-guindy' },
  { id: 'area-adyar', number: 5, name: 'Adyar', slug: 'adyar', code: 'ADY', zone: 'South Chennai', road: 'Sardar Patel Road & LB Road', roadType: 'Urban Arterial', lat: 13.0012, lng: 80.2565, stationId: 'ps-chn-adyar' },
  { id: 'area-egmore', number: 6, name: 'Egmore', slug: 'egmore', code: 'EGM', zone: 'Central Chennai', road: 'Poonamallee High Road', roadType: 'Urban Arterial', lat: 13.0732, lng: 80.2609, stationId: 'ps-chn-kilpauk' },
  { id: 'area-nungambakkam', number: 7, name: 'Nungambakkam', slug: 'nungambakkam', code: 'NGB', zone: 'Central Chennai', road: 'Valluvar Kottam High Road', roadType: 'Urban Collector', lat: 13.0569, lng: 80.2425, stationId: 'ps-chn-tnagar' },
  { id: 'area-thiruvanmiyur', number: 8, name: 'Thiruvanmiyur', slug: 'thiruvanmiyur', code: 'TVM', zone: 'OMR / ECR Corridor', road: 'East Coast Road & OMR Junction', roadType: 'State Highway', lat: 12.983, lng: 80.2594, stationId: 'ps-chn-sholinganallur' },
  { id: 'area-royapuram', number: 9, name: 'Royapuram', slug: 'royapuram', code: 'RYP', zone: 'North Chennai', road: 'Ennore High Road', roadType: 'Port Corridor', lat: 13.1137, lng: 80.2954, stationId: 'ps-chn-washermenpet' },
  { id: 'area-mylapore', number: 10, name: 'Mylapore', slug: 'mylapore', code: 'MYL', zone: 'Central Chennai', road: 'Kamarajar Salai & Luz Corner', roadType: 'Urban Arterial', lat: 13.0368, lng: 80.2676, stationId: 'ps-chn-triplicane' },
];

export const CHENNAI_STATIONS = []; // populated below after POLICE_STATIONS

export function getChennaiAreaBySlug(slug) {
  return CHENNAI_GENERAL_AREAS.find((a) => a.slug === slug) || null;
}

export function getChennaiAreaByName(name) {
  return CHENNAI_GENERAL_AREAS.find((a) => a.name.toLowerCase() === (name || '').toLowerCase()) || null;
}

export const POLICE_UNITS = [
  // Level 1: Zones
  { id: 'unit-zone-metro', parentId: null, unitType: 'zone', name: 'Metropolitan Police Commissionerates', code: 'ZN-MTR' },
  { id: 'unit-zone-north', parentId: null, unitType: 'zone', name: 'North Zone', code: 'ZN-NTH' },
  { id: 'unit-zone-central', parentId: null, unitType: 'zone', name: 'Central Zone', code: 'ZN-CNT' },
  { id: 'unit-zone-west', parentId: null, unitType: 'zone', name: 'West Zone', code: 'ZN-WST' },
  { id: 'unit-zone-south', parentId: null, unitType: 'zone', name: 'South Zone', code: 'ZN-STH' },

  // Level 2: Ranges / Commissionerates
  { id: 'unit-comm-gcp', parentId: 'unit-zone-metro', unitType: 'commissionerate', name: 'Greater Chennai Police Commissionerate', code: 'GCP' },
  { id: 'unit-comm-avadi', parentId: 'unit-zone-metro', unitType: 'commissionerate', name: 'Avadi Police Commissionerate', code: 'AVD-C' },
  { id: 'unit-comm-tambaram', parentId: 'unit-zone-metro', unitType: 'commissionerate', name: 'Tambaram Police Commissionerate', code: 'TBM-C' },
  { id: 'unit-comm-cbe-city', parentId: 'unit-zone-metro', unitType: 'commissionerate', name: 'Coimbatore City Police', code: 'CBE-C' },
  { id: 'unit-comm-mdu-city', parentId: 'unit-zone-metro', unitType: 'commissionerate', name: 'Madurai City Police', code: 'MDU-C' },
  { id: 'unit-comm-try-city', parentId: 'unit-zone-metro', unitType: 'commissionerate', name: 'Tiruchirappalli City Police', code: 'TRY-C' },
  { id: 'unit-comm-slm-city', parentId: 'unit-zone-metro', unitType: 'commissionerate', name: 'Salem City Police', code: 'SLM-C' },

  { id: 'unit-rng-kanchi', parentId: 'unit-zone-north', unitType: 'range', name: 'Kancheepuram Range', code: 'RNG-KPM' },
  { id: 'unit-rng-vellore', parentId: 'unit-zone-north', unitType: 'range', name: 'Vellore Range', code: 'RNG-VLR' },
  { id: 'unit-rng-villupuram', parentId: 'unit-zone-north', unitType: 'range', name: 'Villupuram Range', code: 'RNG-VPM' },
  { id: 'unit-rng-trichy', parentId: 'unit-zone-central', unitType: 'range', name: 'Tiruchirappalli Range', code: 'RNG-TRY' },
  { id: 'unit-rng-thanjavur', parentId: 'unit-zone-central', unitType: 'range', name: 'Thanjavur Range', code: 'RNG-TNJ' },
  { id: 'unit-rng-cbe', parentId: 'unit-zone-west', unitType: 'range', name: 'Coimbatore Range', code: 'RNG-CBE' },
  { id: 'unit-rng-salem', parentId: 'unit-zone-west', unitType: 'range', name: 'Salem Range', code: 'RNG-SLM' },
  { id: 'unit-rng-madurai', parentId: 'unit-zone-south', unitType: 'range', name: 'Madurai Range', code: 'RNG-MDU' },
  { id: 'unit-rng-dindigul', parentId: 'unit-zone-south', unitType: 'range', name: 'Dindigul Range', code: 'RNG-DGL' },
  { id: 'unit-rng-ramnad', parentId: 'unit-zone-south', unitType: 'range', name: 'Ramanathapuram Range', code: 'RNG-RMD' },
  { id: 'unit-rng-tirunelveli', parentId: 'unit-zone-south', unitType: 'range', name: 'Tirunelveli Range', code: 'RNG-TNV' },

  // Level 3: Police Districts
  { id: 'unit-pd-gcp-east', parentId: 'unit-comm-gcp', unitType: 'police_district', name: 'Chennai East Traffic District', code: 'PD-GCP-E' },
  { id: 'unit-pd-gcp-west', parentId: 'unit-comm-gcp', unitType: 'police_district', name: 'Chennai West Traffic District', code: 'PD-GCP-W' },
  { id: 'unit-pd-gcp-north', parentId: 'unit-comm-gcp', unitType: 'police_district', name: 'Chennai North Traffic District', code: 'PD-GCP-N' },
  { id: 'unit-pd-gcp-south', parentId: 'unit-comm-gcp', unitType: 'police_district', name: 'Chennai South Traffic District', code: 'PD-GCP-S' },
  { id: 'unit-pd-avadi-main', parentId: 'unit-comm-avadi', unitType: 'police_district', name: 'Avadi Police District', code: 'PD-AVD' },
  { id: 'unit-pd-redhills', parentId: 'unit-comm-avadi', unitType: 'police_district', name: 'Red Hills Police District', code: 'PD-RHL' },
  { id: 'unit-pd-tambaram-main', parentId: 'unit-comm-tambaram', unitType: 'police_district', name: 'Tambaram Police District', code: 'PD-TBM' },
  { id: 'unit-pd-pallikaranai', parentId: 'unit-comm-tambaram', unitType: 'police_district', name: 'Pallikaranai Police District', code: 'PD-PLK' },
  { id: 'unit-pd-cbe-city', parentId: 'unit-comm-cbe-city', unitType: 'police_district', name: 'Coimbatore City Traffic District', code: 'PD-CBE-C' },
  { id: 'unit-pd-mdu-city', parentId: 'unit-comm-mdu-city', unitType: 'police_district', name: 'Madurai City Traffic District', code: 'PD-MDU-C' },
  { id: 'unit-pd-try-city', parentId: 'unit-comm-try-city', unitType: 'police_district', name: 'Trichy City Traffic District', code: 'PD-TRY-C' },
  { id: 'unit-pd-slm-city', parentId: 'unit-comm-slm-city', unitType: 'police_district', name: 'Salem City Traffic District', code: 'PD-SLM-C' },
  { id: 'unit-pd-kanchi', parentId: 'unit-rng-kanchi', unitType: 'police_district', name: 'Kancheepuram & Chengalpattu Rural PD', code: 'PD-KPM' },
  { id: 'unit-pd-thiruvallur', parentId: 'unit-rng-kanchi', unitType: 'police_district', name: 'Thiruvallur Rural Police District', code: 'PD-TLR' },
  { id: 'unit-pd-vellore', parentId: 'unit-rng-vellore', unitType: 'police_district', name: 'Vellore Belt Police Districts', code: 'PD-VLR' },
  { id: 'unit-pd-villupuram', parentId: 'unit-rng-villupuram', unitType: 'police_district', name: 'Villupuram & Cuddalore PDs', code: 'PD-VPM' },
  { id: 'unit-pd-trichy-r', parentId: 'unit-rng-trichy', unitType: 'police_district', name: 'Central Trichy Belt PDs', code: 'PD-TRY-R' },
  { id: 'unit-pd-thanjavur', parentId: 'unit-rng-thanjavur', unitType: 'police_district', name: 'Cauvery Delta PDs', code: 'PD-TNJ' },
  { id: 'unit-pd-cbe-r', parentId: 'unit-rng-cbe', unitType: 'police_district', name: 'Western Ghats Belt PDs', code: 'PD-CBE-R' },
  { id: 'unit-pd-salem-r', parentId: 'unit-rng-salem', unitType: 'police_district', name: 'Salem-Hosur Belt PDs', code: 'PD-SLM-R' },
  { id: 'unit-pd-madurai-r', parentId: 'unit-rng-madurai', unitType: 'police_district', name: 'Madurai-Virudhunagar PDs', code: 'PD-MDU-R' },
  { id: 'unit-pd-dindigul', parentId: 'unit-rng-dindigul', unitType: 'police_district', name: 'Dindigul-Theni PDs', code: 'PD-DGL' },
  { id: 'unit-pd-ramnad', parentId: 'unit-rng-ramnad', unitType: 'police_district', name: 'Ramanathapuram-Sivaganga PDs', code: 'PD-RMD' },
  { id: 'unit-pd-tirunelveli', parentId: 'unit-rng-tirunelveli', unitType: 'police_district', name: 'Southern Tirunelveli Belt PDs', code: 'PD-TNV' },

  // Level 4: Subdivisions
  { id: 'unit-sd-anna-nagar', parentId: 'unit-pd-gcp-west', unitType: 'subdivision', name: 'Anna Nagar Subdivision', code: 'SD-ANR' },
  { id: 'unit-sd-kilpauk', parentId: 'unit-pd-gcp-east', unitType: 'subdivision', name: 'Kilpauk & Egmore Subdivision', code: 'SD-KLP' },
  { id: 'unit-sd-tnagar', parentId: 'unit-pd-gcp-south', unitType: 'subdivision', name: 'T. Nagar & Adyar Subdivision', code: 'SD-TNR' },
  { id: 'unit-sd-guindy', parentId: 'unit-pd-gcp-south', unitType: 'subdivision', name: 'Guindy & Velachery Subdivision', code: 'SD-GND' },
  { id: 'unit-sd-washermenpet', parentId: 'unit-pd-gcp-north', unitType: 'subdivision', name: 'Royapuram & Harbour Subdivision', code: 'SD-WMP' },
  { id: 'unit-sd-madhavaram', parentId: 'unit-pd-redhills', unitType: 'subdivision', name: 'Madhavaram Outer Subdivision', code: 'SD-MDV' },
  { id: 'unit-sd-sholinganallur', parentId: 'unit-pd-pallikaranai', unitType: 'subdivision', name: 'Sholinganallur IT Corridor SD', code: 'SD-SHL' },
  { id: 'unit-sd-ambattur', parentId: 'unit-pd-avadi-main', unitType: 'subdivision', name: 'Ambattur & Avadi Subdivision', code: 'SD-AMB' },
  { id: 'unit-sd-chromepet', parentId: 'unit-pd-tambaram-main', unitType: 'subdivision', name: 'Tambaram & Chengalpattu SD', code: 'SD-CMP' },
  { id: 'unit-sd-cbe-central', parentId: 'unit-pd-cbe-city', unitType: 'subdivision', name: 'Coimbatore Central SD', code: 'SD-CBE' },
  { id: 'unit-sd-mdu-central', parentId: 'unit-pd-mdu-city', unitType: 'subdivision', name: 'Madurai Central SD', code: 'SD-MDU' },
  { id: 'unit-sd-try-central', parentId: 'unit-pd-try-city', unitType: 'subdivision', name: 'Trichy Central SD', code: 'SD-TRY' },
  { id: 'unit-sd-slm-central', parentId: 'unit-pd-slm-city', unitType: 'subdivision', name: 'Salem Central SD', code: 'SD-SLM' },
  { id: 'unit-sd-north-rural', parentId: 'unit-pd-vellore', unitType: 'subdivision', name: 'North Highway SD', code: 'SD-NRH' },
  { id: 'unit-sd-kanchi-rural', parentId: 'unit-pd-kanchi', unitType: 'subdivision', name: 'Kancheepuram Rural SD', code: 'SD-KPR' },
  { id: 'unit-sd-thiruvallur-r', parentId: 'unit-pd-thiruvallur', unitType: 'subdivision', name: 'Thiruvallur Rural SD', code: 'SD-TLR' },
  { id: 'unit-sd-villupuram-r', parentId: 'unit-pd-villupuram', unitType: 'subdivision', name: 'Villupuram-Cuddalore SD', code: 'SD-VPM' },
  { id: 'unit-sd-central-rural', parentId: 'unit-pd-trichy-r', unitType: 'subdivision', name: 'Central Corridor SD', code: 'SD-CTR' },
  { id: 'unit-sd-delta-rural', parentId: 'unit-pd-thanjavur', unitType: 'subdivision', name: 'Cauvery Delta SD', code: 'SD-DLT' },
  { id: 'unit-sd-west-rural', parentId: 'unit-pd-cbe-r', unitType: 'subdivision', name: 'Western Highway & Hills SD', code: 'SD-WHL' },
  { id: 'unit-sd-salem-rural', parentId: 'unit-pd-salem-r', unitType: 'subdivision', name: 'Salem-Hosur Corridor SD', code: 'SD-SHR' },
  { id: 'unit-sd-south-rural', parentId: 'unit-pd-madurai-r', unitType: 'subdivision', name: 'Madurai-Virudhunagar SD', code: 'SD-MVR' },
  { id: 'unit-sd-dindigul-r', parentId: 'unit-pd-dindigul', unitType: 'subdivision', name: 'Dindigul-Theni SD', code: 'SD-DTH' },
  { id: 'unit-sd-ramnad-r', parentId: 'unit-pd-ramnad', unitType: 'subdivision', name: 'Ramnad-Sivaganga SD', code: 'SD-RMS' },
  { id: 'unit-sd-tirunelveli-r', parentId: 'unit-pd-tirunelveli', unitType: 'subdivision', name: 'NH-44 Southern Tip SD', code: 'SD-TNV' },

  // Level 5: Circles
  { id: 'unit-cir-anna-nagar', parentId: 'unit-sd-anna-nagar', unitType: 'circle', name: 'Anna Nagar Traffic Circle', code: 'CIR-ANR' },
  { id: 'unit-cir-koyambedu', parentId: 'unit-sd-anna-nagar', unitType: 'circle', name: 'Koyambedu CMBT Circle', code: 'CIR-KYM' },
  { id: 'unit-cir-kilpauk', parentId: 'unit-sd-kilpauk', unitType: 'circle', name: 'Egmore & Kilpauk Circle', code: 'CIR-KLP' },
  { id: 'unit-cir-triplicane', parentId: 'unit-sd-kilpauk', unitType: 'circle', name: 'Mylapore & Marina Circle', code: 'CIR-TPL' },
  { id: 'unit-cir-adyar', parentId: 'unit-sd-tnagar', unitType: 'circle', name: 'Adyar & Thiruvanmiyur Circle', code: 'CIR-ADY' },
  { id: 'unit-cir-tnagar', parentId: 'unit-sd-tnagar', unitType: 'circle', name: 'T Nagar & Nungambakkam Circle', code: 'CIR-TNR' },
  { id: 'unit-cir-guindy', parentId: 'unit-sd-guindy', unitType: 'circle', name: 'Guindy & Velachery Circle', code: 'CIR-GND' },
  { id: 'unit-cir-washermenpet', parentId: 'unit-sd-washermenpet', unitType: 'circle', name: 'Royapuram & Harbour Circle', code: 'CIR-WMP' },
  { id: 'unit-cir-madhavaram', parentId: 'unit-sd-madhavaram', unitType: 'circle', name: 'Madhavaram Bypass Circle', code: 'CIR-MDV' },
  { id: 'unit-cir-sholinganallur', parentId: 'unit-sd-sholinganallur', unitType: 'circle', name: 'OMR & ECR South Circle', code: 'CIR-SHL' },
  { id: 'unit-cir-ambattur', parentId: 'unit-sd-ambattur', unitType: 'circle', name: 'Ambattur Industrial Circle', code: 'CIR-AMB' },
  { id: 'unit-cir-tambaram', parentId: 'unit-sd-chromepet', unitType: 'circle', name: 'Tambaram-Chengalpattu Circle', code: 'CIR-TBM' },
  { id: 'unit-cir-cbe-city', parentId: 'unit-sd-cbe-central', unitType: 'circle', name: 'Coimbatore City Circle', code: 'CIR-CBE' },
  { id: 'unit-cir-mdu-city', parentId: 'unit-sd-mdu-central', unitType: 'circle', name: 'Madurai City Circle', code: 'CIR-MDU' },
  { id: 'unit-cir-try-city', parentId: 'unit-sd-try-central', unitType: 'circle', name: 'Trichy City Circle', code: 'CIR-TRY' },
  { id: 'unit-cir-slm-city', parentId: 'unit-sd-slm-central', unitType: 'circle', name: 'Salem City Circle', code: 'CIR-SLM' },
  { id: 'unit-cir-north-hw', parentId: 'unit-sd-north-rural', unitType: 'circle', name: 'Vellore-Ranipet NH Circle', code: 'CIR-VLR' },
  { id: 'unit-cir-kanchi-hw', parentId: 'unit-sd-kanchi-rural', unitType: 'circle', name: 'Kancheepuram NH-48 Circle', code: 'CIR-KPM' },
  { id: 'unit-cir-thiruvallur', parentId: 'unit-sd-thiruvallur-r', unitType: 'circle', name: 'Thiruvallur Highway Circle', code: 'CIR-TLR' },
  { id: 'unit-cir-villupuram', parentId: 'unit-sd-villupuram-r', unitType: 'circle', name: 'Villupuram-Cuddalore Circle', code: 'CIR-VPM' },
  { id: 'unit-cir-central-hw', parentId: 'unit-sd-central-rural', unitType: 'circle', name: 'Central District Circle', code: 'CIR-CTR' },
  { id: 'unit-cir-delta', parentId: 'unit-sd-delta-rural', unitType: 'circle', name: 'Cauvery Delta Circle', code: 'CIR-DLT' },
  { id: 'unit-cir-west-hw', parentId: 'unit-sd-west-rural', unitType: 'circle', name: 'Western District Circle', code: 'CIR-WST' },
  { id: 'unit-cir-salem-hw', parentId: 'unit-sd-salem-rural', unitType: 'circle', name: 'Krishnagiri-Dharmapuri Circle', code: 'CIR-KRI' },
  { id: 'unit-cir-south-hw', parentId: 'unit-sd-south-rural', unitType: 'circle', name: 'Madurai-Virudhunagar Circle', code: 'CIR-MVR' },
  { id: 'unit-cir-dindigul', parentId: 'unit-sd-dindigul-r', unitType: 'circle', name: 'Dindigul-Theni Circle', code: 'CIR-DGL' },
  { id: 'unit-cir-ramnad', parentId: 'unit-sd-ramnad-r', unitType: 'circle', name: 'Coastal Ramnad Circle', code: 'CIR-RMD' },
  { id: 'unit-cir-tirunelveli', parentId: 'unit-sd-tirunelveli-r', unitType: 'circle', name: 'Southern NH-44 Circle', code: 'CIR-TNV' },
];

export const POLICE_STATIONS = [
  // CHENNAI DISTRICT STATIONS (10 stations across 3 different Commissionerates — Non-1:1!)
  { id: 'ps-chn-anna-nagar', stationCode: 'TN-GCP-TIW-01', name: 'Anna Nagar Traffic Investigation Wing', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-anna-nagar', jurisdictionNote: 'Greater Chennai Police Commissionerate' },
  { id: 'ps-chn-koyambedu', stationCode: 'TN-GCP-TIW-02', name: 'Koyambedu CMBT Traffic Station', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-koyambedu', jurisdictionNote: 'Greater Chennai Police Commissionerate' },
  { id: 'ps-chn-kilpauk', stationCode: 'TN-GCP-TIW-03', name: 'Egmore & Kilpauk Traffic Wing', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-kilpauk', jurisdictionNote: 'Greater Chennai Police Commissionerate' },
  { id: 'ps-chn-triplicane', stationCode: 'TN-GCP-TIW-04', name: 'Mylapore & Marina Traffic Station', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-triplicane', jurisdictionNote: 'Greater Chennai Police Commissionerate' },
  { id: 'ps-chn-adyar', stationCode: 'TN-GCP-TIW-05', name: 'Adyar Traffic Investigation Wing', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-adyar', jurisdictionNote: 'Greater Chennai Police Commissionerate' },
  { id: 'ps-chn-tnagar', stationCode: 'TN-GCP-TIW-06', name: 'T. Nagar & Nungambakkam Traffic PS', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-tnagar', jurisdictionNote: 'Greater Chennai Police Commissionerate' },
  { id: 'ps-chn-guindy', stationCode: 'TN-GCP-TIW-07', name: 'Guindy & Velachery Traffic Wing', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-guindy', jurisdictionNote: 'Greater Chennai Police Commissionerate' },
  { id: 'ps-chn-washermenpet', stationCode: 'TN-GCP-TIW-08', name: 'Royapuram North Traffic Station', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-washermenpet', jurisdictionNote: 'Greater Chennai Police Commissionerate' },
  { id: 'ps-chn-madhavaram', stationCode: 'TN-AVD-TIW-01', name: 'Madhavaram Bypass Traffic Station', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-madhavaram', jurisdictionNote: 'Chennai Admin District — Policed by Avadi Commissionerate (Non-1:1)' },
  { id: 'ps-chn-sholinganallur', stationCode: 'TN-TBM-TIW-01', name: 'Thiruvanmiyur-OMR Traffic Station', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chennai', circleId: 'unit-cir-sholinganallur', jurisdictionNote: 'Chennai Admin District — Policed by Tambaram Commissionerate (Non-1:1)' },

  // OTHER 37 DISTRICTS
  { id: 'ps-ariyalur', stationCode: 'TN-ARY-01', name: 'Ariyalur Town Traffic PS', stationType: 'Law & Order', adminDistrictId: 'dist-ariyalur', circleId: 'unit-cir-central-hw', jurisdictionNote: 'Central Zone' },
  { id: 'ps-chengalpattu', stationCode: 'TN-TBM-02', name: 'Tambaram-Chengalpattu GST Traffic PS', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-chengalpattu', circleId: 'unit-cir-tambaram', jurisdictionNote: 'Tambaram Commissionerate (Spans Chennai & Chengalpattu)' },
  { id: 'ps-coimbatore', stationCode: 'TN-CBE-01', name: 'Coimbatore East Traffic Investigation Wing', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-coimbatore', circleId: 'unit-cir-cbe-city', jurisdictionNote: 'Coimbatore City Police Commissionerate' },
  { id: 'ps-cuddalore', stationCode: 'TN-CUD-01', name: 'Cuddalore Port & NH Traffic PS', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-cuddalore', circleId: 'unit-cir-villupuram', jurisdictionNote: 'Villupuram Range' },
  { id: 'ps-dharmapuri', stationCode: 'TN-DPI-01', name: 'Dharmapuri Highway Patrol PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-dharmapuri', circleId: 'unit-cir-salem-hw', jurisdictionNote: 'Salem Range' },
  { id: 'ps-dindigul', stationCode: 'TN-DGL-01', name: 'Dindigul Bypass Traffic PS', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-dindigul', circleId: 'unit-cir-dindigul', jurisdictionNote: 'Dindigul Range' },
  { id: 'ps-erode', stationCode: 'TN-ERD-01', name: 'Erode Perundurai Highway PS', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-erode', circleId: 'unit-cir-west-hw', jurisdictionNote: 'Coimbatore Range' },
  { id: 'ps-kallakurichi', stationCode: 'TN-KLK-01', name: 'Kallakurichi Salem-Chennai NH PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-kallakurichi', circleId: 'unit-cir-villupuram', jurisdictionNote: 'Villupuram Range' },
  { id: 'ps-kancheepuram', stationCode: 'TN-KPM-01', name: 'Kancheepuram Sriperumbudur NH-48 PS', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-kancheepuram', circleId: 'unit-cir-kanchi-hw', jurisdictionNote: 'Kancheepuram Range' },
  { id: 'ps-kanniyakumari', stationCode: 'TN-KKM-01', name: 'Nagercoil Traffic Investigation PS', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-kanniyakumari', circleId: 'unit-cir-tirunelveli', jurisdictionNote: 'Tirunelveli Range' },
  { id: 'ps-karur', stationCode: 'TN-KRR-01', name: 'Karur NH-44 Bypass Traffic PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-karur', circleId: 'unit-cir-central-hw', jurisdictionNote: 'Tiruchirappalli Range' },
  { id: 'ps-krishnagiri', stationCode: 'TN-KRI-01', name: 'Hosur SIPCOT Highway Traffic PS', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-krishnagiri', circleId: 'unit-cir-salem-hw', jurisdictionNote: 'Salem Range' },
  { id: 'ps-madurai', stationCode: 'TN-MDU-01', name: 'Madurai Mattuthavani Traffic TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-madurai', circleId: 'unit-cir-mdu-city', jurisdictionNote: 'Madurai City Police Commissionerate' },
  { id: 'ps-mayiladuthurai', stationCode: 'TN-MYD-01', name: 'Mayiladuthurai Town Traffic PS', stationType: 'Law & Order', adminDistrictId: 'dist-mayiladuthurai', circleId: 'unit-cir-delta', jurisdictionNote: 'Thanjavur Range' },
  { id: 'ps-nagapattinam', stationCode: 'TN-NGP-01', name: 'Nagapattinam ECR Traffic PS', stationType: 'Law & Order', adminDistrictId: 'dist-nagapattinam', circleId: 'unit-cir-delta', jurisdictionNote: 'Thanjavur Range' },
  { id: 'ps-namakkal', stationCode: 'TN-NMK-01', name: 'Namakkal Transport Corridor PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-namakkal', circleId: 'unit-cir-salem-hw', jurisdictionNote: 'Salem Range' },
  { id: 'ps-perambalur', stationCode: 'TN-PBL-01', name: 'Perambalur NH-38 Highway PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-perambalur', circleId: 'unit-cir-central-hw', jurisdictionNote: 'Tiruchirappalli Range' },
  { id: 'ps-pudukkottai', stationCode: 'TN-PDK-01', name: 'Pudukkottai Town Traffic PS', stationType: 'Law & Order', adminDistrictId: 'dist-pudukkottai', circleId: 'unit-cir-central-hw', jurisdictionNote: 'Tiruchirappalli Range' },
  { id: 'ps-ramanathapuram', stationCode: 'TN-RMD-01', name: 'Ramanathapuram Rameswaram NH PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-ramanathapuram', circleId: 'unit-cir-ramnad', jurisdictionNote: 'Ramanathapuram Range' },
  { id: 'ps-ranipet', stationCode: 'TN-RNP-01', name: 'Ranipet Walajapet NH-48 Traffic PS', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-ranipet', circleId: 'unit-cir-north-hw', jurisdictionNote: 'Vellore Range' },
  { id: 'ps-salem', stationCode: 'TN-SLM-01', name: 'Salem Five Roads Traffic TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-salem', circleId: 'unit-cir-slm-city', jurisdictionNote: 'Salem City Police Commissionerate' },
  { id: 'ps-sivaganga', stationCode: 'TN-SVG-01', name: 'Karaikudi & Sivaganga Traffic PS', stationType: 'Law & Order', adminDistrictId: 'dist-sivaganga', circleId: 'unit-cir-ramnad', jurisdictionNote: 'Ramanathapuram Range' },
  { id: 'ps-tenkasi', stationCode: 'TN-TKS-01', name: 'Tenkasi Courtallam Road PS', stationType: 'Law & Order', adminDistrictId: 'dist-tenkasi', circleId: 'unit-cir-tirunelveli', jurisdictionNote: 'Tirunelveli Range' },
  { id: 'ps-thanjavur', stationCode: 'TN-TNJ-01', name: 'Thanjavur Medical College Road TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-thanjavur', circleId: 'unit-cir-delta', jurisdictionNote: 'Thanjavur Range' },
  { id: 'ps-theni', stationCode: 'TN-THN-01', name: 'Theni Bodinayakanur Ghat PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-theni', circleId: 'unit-cir-dindigul', jurisdictionNote: 'Dindigul Range' },
  { id: 'ps-thiruvallur', stationCode: 'TN-AVD-02', name: 'Ambattur & Tiruvallur Industrial TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-thiruvallur', circleId: 'unit-cir-ambattur', jurisdictionNote: 'Avadi Commissionerate (Spans Chennai & Thiruvallur)' },
  { id: 'ps-thiruvarur', stationCode: 'TN-TVR-01', name: 'Thiruvarur Town Traffic PS', stationType: 'Law & Order', adminDistrictId: 'dist-thiruvarur', circleId: 'unit-cir-delta', jurisdictionNote: 'Thanjavur Range' },
  { id: 'ps-thoothukkudi', stationCode: 'TN-TTK-01', name: 'Thoothukkudi Harbour Bypass TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-thoothukkudi', circleId: 'unit-cir-tirunelveli', jurisdictionNote: 'Tirunelveli Range' },
  { id: 'ps-tiruchirappalli', stationCode: 'TN-TRY-01', name: 'Trichy Central Bus Stand TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-tiruchirappalli', circleId: 'unit-cir-try-city', jurisdictionNote: 'Tiruchirappalli City Police Commissionerate' },
  { id: 'ps-tirunelveli', stationCode: 'TN-TNV-01', name: 'Tirunelveli Vannarpettai Traffic TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-tirunelveli', circleId: 'unit-cir-tirunelveli', jurisdictionNote: 'Tirunelveli Range' },
  { id: 'ps-tirupathur', stationCode: 'TN-TPT-01', name: 'Vaniyambadi NH-48 Traffic PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-tirupathur', circleId: 'unit-cir-north-hw', jurisdictionNote: 'Vellore Range' },
  { id: 'ps-tiruppur', stationCode: 'TN-TPR-01', name: 'Tiruppur Avinashi Road TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-tiruppur', circleId: 'unit-cir-west-hw', jurisdictionNote: 'Coimbatore Range' },
  { id: 'ps-tiruvannamalai', stationCode: 'TN-TVM-01', name: 'Tiruvannamalai Girivalam Traffic PS', stationType: 'Law & Order', adminDistrictId: 'dist-tiruvannamalai', circleId: 'unit-cir-north-hw', jurisdictionNote: 'Vellore Range' },
  { id: 'ps-vellore', stationCode: 'TN-VLR-01', name: 'Vellore Katpadi Traffic TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-vellore', circleId: 'unit-cir-north-hw', jurisdictionNote: 'Vellore Range' },
  { id: 'ps-viluppuram', stationCode: 'TN-VPM-01', name: 'Viluppuram Tindivanam NH-32 TIW', stationType: 'Traffic Investigation Wing', adminDistrictId: 'dist-viluppuram', circleId: 'unit-cir-villupuram', jurisdictionNote: 'Villupuram Range' },
  { id: 'ps-virudhunagar', stationCode: 'TN-VNR-01', name: 'Virudhunagar NH-44 Highway PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-virudhunagar', circleId: 'unit-cir-south-hw', jurisdictionNote: 'Madurai Range' },
  { id: 'ps-nilgiris', stationCode: 'TN-NLG-01', name: 'Ooty Coonoor Ghat Traffic PS', stationType: 'Highway Patrol', adminDistrictId: 'dist-nilgiris', circleId: 'unit-cir-west-hw', jurisdictionNote: 'Coimbatore Range' },
];

export function getPoliceHierarchyChain(circleId) {
  const unitMap = new Map(POLICE_UNITS.map((u) => [u.id, u]));
  const chain = [];
  let current = unitMap.get(circleId);
  while (current) {
    chain.unshift(current);
    current = current.parentId ? unitMap.get(current.parentId) : null;
  }
  return chain;
}

export function getDistrictById(districtId) {
  return ADMIN_DISTRICTS.find((d) => d.id === districtId) || null;
}

export function getDistrictBySlug(slug) {
  return ADMIN_DISTRICTS.find((d) => d.slug === slug) || null;
}

export function getDistrictName(districtId) {
  return getDistrictById(districtId)?.name || 'Unknown District';
}

export function getStationById(stationId) {
  return POLICE_STATIONS.find((s) => s.id === stationId) || null;
}
