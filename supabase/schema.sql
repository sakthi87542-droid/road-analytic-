-- ============================================================================
-- TAMIL NADU ROAD ACCIDENT ANALYSIS & POLICE MONITORING SYSTEM
-- Supabase PostgreSQL Schema, Triggers, and Row Level Security (RLS)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. STATES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.states (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  capital TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. ADMIN DISTRICTS (All 38 Administrative Districts of Tamil Nadu)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_districts (
  id TEXT PRIMARY KEY,
  state_id TEXT NOT NULL REFERENCES public.states(id) ON DELETE RESTRICT,
  district_number INT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  region TEXT NOT NULL,
  headquarters TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. POLICE UNITS (Flexible Non-1:1 Hierarchy)
--    Zone -> Range / Commissionerate -> Police District -> Subdivision -> Circle
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.police_units (
  id TEXT PRIMARY KEY,
  state_id TEXT NOT NULL REFERENCES public.states(id) ON DELETE RESTRICT,
  parent_unit_id TEXT REFERENCES public.police_units(id) ON DELETE RESTRICT,
  unit_type TEXT NOT NULL CHECK (
    unit_type IN ('zone', 'range', 'commissionerate', 'police_district', 'subdivision', 'circle')
  ),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_police_units_parent ON public.police_units(parent_unit_id);

-- ----------------------------------------------------------------------------
-- 4. POLICE STATIONS
--    Explicitly links to BOTH admin_district_id AND circle_unit_id so that
--    administrative districts and police jurisdictions need not be 1:1.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.police_stations (
  id TEXT PRIMARY KEY,
  state_id TEXT NOT NULL REFERENCES public.states(id) ON DELETE RESTRICT,
  admin_district_id TEXT NOT NULL REFERENCES public.admin_districts(id) ON DELETE RESTRICT,
  circle_unit_id TEXT NOT NULL REFERENCES public.police_units(id) ON DELETE RESTRICT,
  station_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  station_type TEXT NOT NULL DEFAULT 'Traffic Investigation Wing',
  jurisdiction_note TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_police_stations_district ON public.police_stations(admin_district_id);
CREATE INDEX IF NOT EXISTS idx_police_stations_circle ON public.police_stations(circle_unit_id);

-- ----------------------------------------------------------------------------
-- 5. PROFILES (Linked 1:1 with Supabase Auth users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  designation TEXT,
  badge_number TEXT,
  role TEXT NOT NULL CHECK (role IN ('state_admin', 'district_admin', 'station_officer')),
  state_id TEXT NOT NULL REFERENCES public.states(id) ON DELETE RESTRICT,
  admin_district_id TEXT REFERENCES public.admin_districts(id) ON DELETE RESTRICT,
  police_station_id TEXT REFERENCES public.police_stations(id) ON DELETE RESTRICT,
  is_demo_account BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_role_scope CHECK (
    (role = 'state_admin') OR
    (role = 'district_admin' AND admin_district_id IS NOT NULL) OR
    (role = 'station_officer' AND admin_district_id IS NOT NULL AND police_station_id IS NOT NULL)
  )
);

-- ----------------------------------------------------------------------------
-- 6. ACCIDENT RECORDS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accident_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  accident_id TEXT NOT NULL UNIQUE,
  state_id TEXT NOT NULL REFERENCES public.states(id) ON DELETE RESTRICT,
  admin_district_id TEXT NOT NULL REFERENCES public.admin_districts(id) ON DELETE RESTRICT,
  police_station_id TEXT NOT NULL REFERENCES public.police_stations(id) ON DELETE RESTRICT,
  accident_date DATE NOT NULL,
  accident_time TIME NOT NULL,
  accident_location TEXT NOT NULL,
  vehicle_category TEXT NOT NULL,
  accident_type TEXT NOT NULL,
  weather_conditions TEXT NOT NULL,
  road_conditions TEXT NOT NULL,
  vehicles_involved INT NOT NULL CHECK (vehicles_involved >= 1),
  injured_count INT NOT NULL DEFAULT 0 CHECK (injured_count >= 0),
  fatality_count INT NOT NULL DEFAULT 0 CHECK (fatality_count >= 0),
  description TEXT NOT NULL,
  report_status TEXT NOT NULL DEFAULT 'Submitted' CHECK (
    report_status IN ('Draft', 'Submitted', 'Under Review', 'Verified', 'Closed')
  ),
  reporting_officer TEXT NOT NULL,
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accidents_district ON public.accident_records(admin_district_id);
CREATE INDEX IF NOT EXISTS idx_accidents_station ON public.accident_records(police_station_id);
CREATE INDEX IF NOT EXISTS idx_accidents_date ON public.accident_records(accident_date DESC);

-- ----------------------------------------------------------------------------
-- 7. AUDIT LOGS (Every CREATE and UPDATE on accident_records)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL DEFAULT 'accident_records',
  record_id UUID REFERENCES public.accident_records(id) ON DELETE CASCADE,
  accident_code TEXT NOT NULL,
  admin_district_id TEXT NOT NULL REFERENCES public.admin_districts(id) ON DELETE RESTRICT,
  police_station_id TEXT NOT NULL REFERENCES public.police_stations(id) ON DELETE RESTRICT,
  action TEXT NOT NULL CHECK (action IN ('CREATE', 'UPDATE')),
  actor_id UUID REFERENCES auth.users(id),
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  summary TEXT NOT NULL,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_district ON public.audit_logs(admin_district_id);
CREATE INDEX IF NOT EXISTS idx_audit_station ON public.audit_logs(police_station_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs(created_at DESC);

-- ----------------------------------------------------------------------------
-- TRIGGERS: Auto-update updated_at & Automatic Audit Logging
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_states_updated ON public.states;
CREATE TRIGGER trg_states_updated BEFORE UPDATE ON public.states FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_districts_updated ON public.admin_districts;
CREATE TRIGGER trg_districts_updated BEFORE UPDATE ON public.admin_districts FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_units_updated ON public.police_units;
CREATE TRIGGER trg_units_updated BEFORE UPDATE ON public.police_units FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_stations_updated ON public.police_stations;
CREATE TRIGGER trg_stations_updated BEFORE UPDATE ON public.police_stations FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_accidents_updated ON public.accident_records;
CREATE TRIGGER trg_accidents_updated BEFORE UPDATE ON public.accident_records FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Audit Trigger on accident_records
CREATE OR REPLACE FUNCTION public.log_accident_audit()
RETURNS TRIGGER AS $$
DECLARE
  v_actor_name TEXT;
  v_actor_role TEXT;
BEGIN
  SELECT full_name, role INTO v_actor_name, v_actor_role
  FROM public.profiles
  WHERE id = auth.uid();

  IF v_actor_name IS NULL THEN
    v_actor_name := COALESCE(NEW.reporting_officer, 'System');
    v_actor_role := 'system';
  END IF;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_logs (
      table_name, record_id, accident_code, admin_district_id, police_station_id,
      action, actor_id, actor_name, actor_role, summary, old_data, new_data
    ) VALUES (
      'accident_records', NEW.id, NEW.accident_id, NEW.admin_district_id, NEW.police_station_id,
      'CREATE', auth.uid(), v_actor_name, v_actor_role,
      'Registered accident record ' || NEW.accident_id || ' at ' || NEW.accident_location,
      NULL, to_jsonb(NEW)
    );
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_logs (
      table_name, record_id, accident_code, admin_district_id, police_station_id,
      action, actor_id, actor_name, actor_role, summary, old_data, new_data
    ) VALUES (
      'accident_records', NEW.id, NEW.accident_id, NEW.admin_district_id, NEW.police_station_id,
      'UPDATE', auth.uid(), v_actor_name, v_actor_role,
      'Updated accident record ' || NEW.accident_id || ' (status: ' || NEW.report_status || ')',
      to_jsonb(OLD), to_jsonb(NEW)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_accident_audit ON public.accident_records;
CREATE TRIGGER trg_accident_audit
AFTER INSERT OR UPDATE ON public.accident_records
FOR EACH ROW EXECUTE FUNCTION public.log_accident_audit();

-- ----------------------------------------------------------------------------
-- HELPER FUNCTIONS FOR RLS (Avoids infinite recursion on profiles)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = TRUE;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.current_user_district_id()
RETURNS TEXT AS $$
  SELECT admin_district_id FROM public.profiles WHERE id = auth.uid() AND is_active = TRUE;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.current_user_station_id()
RETURNS TEXT AS $$
  SELECT police_station_id FROM public.profiles WHERE id = auth.uid() AND is_active = TRUE;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Safe username-to-email lookup for login screen (does not expose profile rows)
CREATE OR REPLACE FUNCTION public.resolve_login_email(p_identifier TEXT)
RETURNS TEXT AS $$
  SELECT email
  FROM public.profiles
  WHERE (LOWER(username) = LOWER(TRIM(p_identifier)) OR LOWER(email) = LOWER(TRIM(p_identifier)))
    AND is_active = TRUE
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.resolve_login_email(TEXT) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.police_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.police_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accident_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Reference hierarchy tables: readable by authenticated users
DROP POLICY IF EXISTS "ref_states_select" ON public.states;
CREATE POLICY "ref_states_select" ON public.states FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "ref_districts_select" ON public.admin_districts;
CREATE POLICY "ref_districts_select" ON public.admin_districts FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "ref_units_select" ON public.police_units;
CREATE POLICY "ref_units_select" ON public.police_units FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "ref_stations_select" ON public.police_stations;
CREATE POLICY "ref_stations_select" ON public.police_stations FOR SELECT TO authenticated USING (
  public.current_user_role() = 'state_admin'
  OR admin_district_id = public.current_user_district_id()
);

-- Profiles: users read own profile; State Admin reads/updates all; District Admin reads own district
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT TO authenticated USING (
  id = auth.uid()
  OR public.current_user_role() = 'state_admin'
  OR (public.current_user_role() = 'district_admin' AND admin_district_id = public.current_user_district_id())
);

DROP POLICY IF EXISTS "profiles_admin_manage" ON public.profiles;
CREATE POLICY "profiles_admin_manage" ON public.profiles FOR ALL TO authenticated
USING (public.current_user_role() = 'state_admin')
WITH CHECK (public.current_user_role() = 'state_admin');

-- Accident Records: Strict role-based isolation
DROP POLICY IF EXISTS "accidents_select" ON public.accident_records;
CREATE POLICY "accidents_select" ON public.accident_records FOR SELECT TO authenticated USING (
  public.current_user_role() = 'state_admin'
  OR (public.current_user_role() = 'district_admin' AND admin_district_id = public.current_user_district_id())
  OR (public.current_user_role() = 'station_officer' AND police_station_id = public.current_user_station_id())
);

DROP POLICY IF EXISTS "accidents_insert" ON public.accident_records;
CREATE POLICY "accidents_insert" ON public.accident_records FOR INSERT TO authenticated WITH CHECK (
  public.current_user_role() = 'state_admin'
  OR (public.current_user_role() = 'district_admin' AND admin_district_id = public.current_user_district_id())
  OR (public.current_user_role() = 'station_officer' AND police_station_id = public.current_user_station_id())
);

DROP POLICY IF EXISTS "accidents_update" ON public.accident_records;
CREATE POLICY "accidents_update" ON public.accident_records FOR UPDATE TO authenticated USING (
  public.current_user_role() = 'state_admin'
  OR (public.current_user_role() = 'district_admin' AND admin_district_id = public.current_user_district_id())
  OR (public.current_user_role() = 'station_officer' AND police_station_id = public.current_user_station_id())
) WITH CHECK (
  public.current_user_role() = 'state_admin'
  OR (public.current_user_role() = 'district_admin' AND admin_district_id = public.current_user_district_id())
  OR (public.current_user_role() = 'station_officer' AND police_station_id = public.current_user_station_id())
);

-- Audit Logs: Read-only via RLS (inserts happen via SECURITY DEFINER trigger)
DROP POLICY IF EXISTS "audit_select" ON public.audit_logs;
CREATE POLICY "audit_select" ON public.audit_logs FOR SELECT TO authenticated USING (
  public.current_user_role() = 'state_admin'
  OR (public.current_user_role() = 'district_admin' AND admin_district_id = public.current_user_district_id())
  OR (public.current_user_role() = 'station_officer' AND police_station_id = public.current_user_station_id())
);
