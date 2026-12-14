-- ============================================================================
-- GREATER CHENNAI CORPORATION (GCC) COMPLETE ROAD DATABASE SCHEMA (v3)
-- Additive migration: preserves all existing tables and data untouched.
-- ============================================================================

-- 1. ROAD DATA SOURCES
CREATE TABLE IF NOT EXISTS public.road_data_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_url TEXT NOT NULL,
  license_note TEXT,
  import_status TEXT NOT NULL DEFAULT 'ready',
  records_imported INT NOT NULL DEFAULT 0,
  last_imported_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ZONES (All 15 Greater Chennai Corporation Zones)
CREATE TABLE IF NOT EXISTS public.zones (
  zone_number INT PRIMARY KEY CHECK (zone_number BETWEEN 1 AND 15),
  zone_name TEXT NOT NULL UNIQUE,
  ward_range TEXT NOT NULL,
  centroid_lat DOUBLE PRECISION,
  centroid_lng DOUBLE PRECISION,
  boundary_geojson JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. WARDS (All 200 Greater Chennai Corporation Wards)
CREATE TABLE IF NOT EXISTS public.wards (
  ward_number INT PRIMARY KEY CHECK (ward_number BETWEEN 1 AND 200),
  ward_name TEXT NOT NULL,
  zone_number INT NOT NULL REFERENCES public.zones(zone_number) ON DELETE RESTRICT,
  boundary_available BOOLEAN NOT NULL DEFAULT FALSE,
  centroid_lat DOUBLE PRECISION,
  centroid_lng DOUBLE PRECISION,
  boundary_geojson JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_wards_zone ON public.wards(zone_number);

-- 4. ROADS (Real-world GCC Roads)
CREATE TABLE IF NOT EXISTS public.roads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unique_road_id TEXT NOT NULL UNIQUE,
  road_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  alternative_road_name TEXT,
  road_category TEXT NOT NULL CHECK (
    road_category IN (
      'National Highways',
      'State Highways',
      'Bus Route Roads',
      'Corporation Roads',
      'Interior Roads',
      'Main Roads',
      'Residential Streets',
      'Service Roads',
      'Junctions'
    )
  ),
  zone_number INT REFERENCES public.zones(zone_number) ON DELETE SET NULL,
  zone_name TEXT,
  ward_number INT REFERENCES public.wards(ward_number) ON DELETE SET NULL,
  locality TEXT,
  area TEXT,
  starting_location TEXT,
  ending_location TEXT,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN 12.75 AND 13.35),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN 80.05 AND 80.40),
  road_length_m DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (road_length_m >= 0),
  number_of_lanes INT CHECK (number_of_lanes IS NULL OR number_of_lanes > 0),
  geometry_summary TEXT,
  data_source_id TEXT NOT NULL REFERENCES public.road_data_sources(id) ON DELETE RESTRICT,
  data_source_name TEXT NOT NULL,
  external_ref TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (
    verification_status IN ('verified', 'pending_verification', 'needs_review')
  ),
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roads_zone ON public.roads(zone_number);
CREATE INDEX IF NOT EXISTS idx_roads_ward ON public.roads(ward_number);
CREATE INDEX IF NOT EXISTS idx_roads_category ON public.roads(road_category);
CREATE INDEX IF NOT EXISTS idx_roads_norm_name ON public.roads(normalized_name);
CREATE INDEX IF NOT EXISTS idx_roads_source ON public.roads(data_source_id);
CREATE INDEX IF NOT EXISTS idx_roads_status ON public.roads(verification_status);

-- 5. ROAD GEOMETRY
CREATE TABLE IF NOT EXISTS public.road_geometry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  road_id UUID NOT NULL UNIQUE REFERENCES public.roads(id) ON DELETE CASCADE,
  geojson JSONB NOT NULL,
  vertex_count INT NOT NULL DEFAULT 0,
  bbox DOUBLE PRECISION[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. JUNCTIONS
CREATE TABLE IF NOT EXISTS public.junctions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unique_junction_id TEXT NOT NULL UNIQUE,
  junction_name TEXT NOT NULL,
  junction_type TEXT NOT NULL,
  zone_number INT REFERENCES public.zones(zone_number) ON DELETE SET NULL,
  ward_number INT REFERENCES public.wards(ward_number) ON DELETE SET NULL,
  road_id UUID REFERENCES public.roads(id) ON DELETE SET NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN 12.75 AND 13.35),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN 80.05 AND 80.40),
  data_source_id TEXT NOT NULL REFERENCES public.road_data_sources(id) ON DELETE RESTRICT,
  verification_status TEXT NOT NULL DEFAULT 'verified',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_junctions_zone ON public.junctions(zone_number);
CREATE INDEX IF NOT EXISTS idx_junctions_ward ON public.junctions(ward_number);
CREATE INDEX IF NOT EXISTS idx_junctions_road ON public.junctions(road_id);
CREATE INDEX IF NOT EXISTS idx_junctions_source ON public.junctions(data_source_id);

-- 7. NON-DESTRUCTIVE ENHANCEMENT TO EXISTING police_stations
ALTER TABLE public.police_stations
  ADD COLUMN IF NOT EXISTS zone_number INT REFERENCES public.zones(zone_number) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS ward_number INT REFERENCES public.wards(ward_number) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_ps_zone ON public.police_stations(zone_number);
CREATE INDEX IF NOT EXISTS idx_ps_ward ON public.police_stations(ward_number);

-- 8. ACCIDENTS (Sanitized Road-Linked Accident Index referencing existing accident_records)
CREATE TABLE IF NOT EXISTS public.accidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_accident_record_id UUID UNIQUE REFERENCES public.accident_records(id) ON DELETE CASCADE,
  accident_code TEXT NOT NULL UNIQUE,
  police_station_id TEXT REFERENCES public.police_stations(id) ON DELETE SET NULL,
  accident_date DATE NOT NULL,
  severity TEXT NOT NULL,
  fatality_count INT NOT NULL DEFAULT 0,
  injured_count INT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo_data BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_accidents_station ON public.accidents(police_station_id);
CREATE INDEX IF NOT EXISTS idx_accidents_date ON public.accidents(accident_date DESC);

-- 9. ACCIDENT LOCATIONS (Maps accidents to real GCC roads, junctions, zones & wards)
CREATE TABLE IF NOT EXISTS public.accident_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  accident_id UUID NOT NULL UNIQUE REFERENCES public.accidents(id) ON DELETE CASCADE,
  road_id UUID REFERENCES public.roads(id) ON DELETE SET NULL,
  junction_id UUID REFERENCES public.junctions(id) ON DELETE SET NULL,
  zone_number INT REFERENCES public.zones(zone_number) ON DELETE SET NULL,
  ward_number INT REFERENCES public.wards(ward_number) ON DELETE SET NULL,
  general_location TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  match_method TEXT NOT NULL DEFAULT 'nearest_real_road_spatial',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_accloc_road ON public.accident_locations(road_id);
CREATE INDEX IF NOT EXISTS idx_accloc_junction ON public.accident_locations(junction_id);
CREATE INDEX IF NOT EXISTS idx_accloc_zone ON public.accident_locations(zone_number);
CREATE INDEX IF NOT EXISTS idx_accloc_ward ON public.accident_locations(ward_number);

-- Updated triggers
DROP TRIGGER IF EXISTS trg_sources_upd ON public.road_data_sources;
CREATE TRIGGER trg_sources_upd BEFORE UPDATE ON public.road_data_sources FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_zones_upd ON public.zones;
CREATE TRIGGER trg_zones_upd BEFORE UPDATE ON public.zones FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_wards_upd ON public.wards;
CREATE TRIGGER trg_wards_upd BEFORE UPDATE ON public.wards FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_roads_upd ON public.roads;
CREATE TRIGGER trg_roads_upd BEFORE UPDATE ON public.roads FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Enable RLS
ALTER TABLE public.road_data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.road_geometry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.junctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accident_locations ENABLE ROW LEVEL SECURITY;

-- Public-safe SELECT policies (anon & authenticated)
DROP POLICY IF EXISTS "pub_sources_select" ON public.road_data_sources;
CREATE POLICY "pub_sources_select" ON public.road_data_sources FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "pub_zones_select" ON public.zones;
CREATE POLICY "pub_zones_select" ON public.zones FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "pub_wards_select" ON public.wards;
CREATE POLICY "pub_wards_select" ON public.wards FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "pub_roads_select" ON public.roads;
CREATE POLICY "pub_roads_select" ON public.roads FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "pub_road_geom_select" ON public.road_geometry;
CREATE POLICY "pub_road_geom_select" ON public.road_geometry FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "pub_junctions_select" ON public.junctions;
CREATE POLICY "pub_junctions_select" ON public.junctions FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "pub_accidents_select" ON public.accidents;
CREATE POLICY "pub_accidents_select" ON public.accidents FOR SELECT TO anon, authenticated USING (
  is_published = TRUE OR (SELECT private.current_role()) IN ('state_admin', 'district_admin', 'zone_officer', 'station_officer')
);

DROP POLICY IF EXISTS "pub_accloc_select" ON public.accident_locations;
CREATE POLICY "pub_accloc_select" ON public.accident_locations FOR SELECT TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM public.accidents a WHERE a.id = accident_id AND (a.is_published = TRUE OR (SELECT private.current_role()) IN ('state_admin', 'district_admin', 'zone_officer', 'station_officer')))
);

-- Authorized Police Admin write policies for road imports & verification
DROP POLICY IF EXISTS "admin_sources_write" ON public.road_data_sources;
CREATE POLICY "admin_sources_insert" ON public.road_data_sources FOR INSERT TO authenticated WITH CHECK ((SELECT private.current_role()) IN ('state_admin', 'district_admin'));
CREATE POLICY "admin_sources_update" ON public.road_data_sources FOR UPDATE TO authenticated USING ((SELECT private.current_role()) IN ('state_admin', 'district_admin')) WITH CHECK ((SELECT private.current_role()) IN ('state_admin', 'district_admin'));

DROP POLICY IF EXISTS "admin_roads_insert" ON public.roads;
CREATE POLICY "admin_roads_insert" ON public.roads FOR INSERT TO authenticated WITH CHECK ((SELECT private.current_role()) IN ('state_admin', 'district_admin'));
DROP POLICY IF EXISTS "admin_roads_update" ON public.roads;
CREATE POLICY "admin_roads_update" ON public.roads FOR UPDATE TO authenticated USING ((SELECT private.current_role()) IN ('state_admin', 'district_admin')) WITH CHECK ((SELECT private.current_role()) IN ('state_admin', 'district_admin'));

DROP POLICY IF EXISTS "admin_geom_insert" ON public.road_geometry;
CREATE POLICY "admin_geom_insert" ON public.road_geometry FOR INSERT TO authenticated WITH CHECK ((SELECT private.current_role()) IN ('state_admin', 'district_admin'));

DROP POLICY IF EXISTS "admin_junctions_insert" ON public.junctions;
CREATE POLICY "admin_junctions_insert" ON public.junctions FOR INSERT TO authenticated WITH CHECK ((SELECT private.current_role()) IN ('state_admin', 'district_admin'));

GRANT SELECT ON public.road_data_sources, public.zones, public.wards, public.roads, public.road_geometry, public.junctions, public.accidents, public.accident_locations TO anon, authenticated;
GRANT INSERT, UPDATE ON public.road_data_sources, public.roads, public.road_geometry, public.junctions TO authenticated;
