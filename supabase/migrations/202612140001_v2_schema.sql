-- ============================================================================
-- TAMIL NADU ROAD SAFETY & ACCIDENT INTELLIGENCE PORTAL (v2)
-- Normalized 14-Table PostgreSQL Schema + Strict RLS + Audit & Revision Triggers
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE SCHEMA IF NOT EXISTS private;

-- ----------------------------------------------------------------------------
-- 1. STATES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.states (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  capital TEXT NOT NULL,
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
  slug TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  region TEXT NOT NULL,
  headquarters TEXT NOT NULL,
  approx_lat DOUBLE PRECISION NOT NULL,
  approx_lng DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_districts_slug ON public.admin_districts(slug);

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
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.police_stations (
  id TEXT PRIMARY KEY,
  state_id TEXT NOT NULL REFERENCES public.states(id) ON DELETE RESTRICT,
  primary_admin_district_id TEXT NOT NULL REFERENCES public.admin_districts(id) ON DELETE RESTRICT,
  circle_unit_id TEXT NOT NULL REFERENCES public.police_units(id) ON DELETE RESTRICT,
  station_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  station_type TEXT NOT NULL DEFAULT 'Traffic Investigation Wing',
  jurisdiction_note TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_police_stations_circle ON public.police_stations(circle_unit_id);
CREATE INDEX IF NOT EXISTS idx_police_stations_dist ON public.police_stations(primary_admin_district_id);

-- ----------------------------------------------------------------------------
-- 5. PROFILES (1:1 with auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  designation TEXT,
  badge_number TEXT,
  role TEXT NOT NULL CHECK (
    role IN ('station_officer', 'zone_officer', 'district_admin', 'state_admin')
  ),
  state_id TEXT NOT NULL REFERENCES public.states(id) ON DELETE RESTRICT,
  admin_district_id TEXT REFERENCES public.admin_districts(id) ON DELETE RESTRICT,
  police_zone_id TEXT REFERENCES public.police_units(id) ON DELETE RESTRICT,
  police_station_id TEXT REFERENCES public.police_stations(id) ON DELETE RESTRICT,
  is_demo_account BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. POLICE UNIT <-> ADMIN DISTRICTS (Many-to-Many Non-1:1 Mapping)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.police_unit_districts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  police_unit_id TEXT NOT NULL REFERENCES public.police_units(id) ON DELETE CASCADE,
  admin_district_id TEXT NOT NULL REFERENCES public.admin_districts(id) ON DELETE CASCADE,
  coverage_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (police_unit_id, admin_district_id)
);

-- ----------------------------------------------------------------------------
-- 7. STATION <-> ADMIN DISTRICTS (Many-to-Many Non-1:1 Mapping)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.station_districts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  police_station_id TEXT NOT NULL REFERENCES public.police_stations(id) ON DELETE CASCADE,
  admin_district_id TEXT NOT NULL REFERENCES public.admin_districts(id) ON DELETE CASCADE,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (police_station_id, admin_district_id)
);

-- ----------------------------------------------------------------------------
-- 8. USER JURISDICTIONS (Explicit Role & Column/Action Permissions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_jurisdictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  admin_district_id TEXT REFERENCES public.admin_districts(id) ON DELETE CASCADE,
  police_unit_id TEXT REFERENCES public.police_units(id) ON DELETE CASCADE,
  police_station_id TEXT REFERENCES public.police_stations(id) ON DELETE CASCADE,
  can_create BOOLEAN NOT NULL DEFAULT FALSE,
  can_edit BOOLEAN NOT NULL DEFAULT FALSE,
  can_approve BOOLEAN NOT NULL DEFAULT FALSE,
  can_publish BOOLEAN NOT NULL DEFAULT FALSE,
  assigned_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_jurisdictions_user ON public.user_jurisdictions(user_id);

-- ----------------------------------------------------------------------------
-- 9. ACCIDENT RECORDS (Internal Police Master Table)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accident_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  accident_id TEXT NOT NULL UNIQUE,
  public_id TEXT NOT NULL UNIQUE,
  state_id TEXT NOT NULL REFERENCES public.states(id) ON DELETE RESTRICT,
  admin_district_id TEXT NOT NULL REFERENCES public.admin_districts(id) ON DELETE RESTRICT,
  police_zone_id TEXT REFERENCES public.police_units(id) ON DELETE RESTRICT,
  police_station_id TEXT NOT NULL REFERENCES public.police_stations(id) ON DELETE RESTRICT,
  accident_date DATE NOT NULL CHECK (accident_date <= (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::DATE),
  accident_time TIME NOT NULL,
  time_period TEXT NOT NULL CHECK (time_period IN ('Morning', 'Afternoon', 'Evening', 'Night')),
  general_location TEXT NOT NULL,
  road_name TEXT NOT NULL,
  road_type TEXT NOT NULL,
  approx_lat DOUBLE PRECISION,
  approx_lng DOUBLE PRECISION,
  accident_type TEXT NOT NULL,
  weather_conditions TEXT NOT NULL,
  road_conditions TEXT NOT NULL,
  vehicles_involved INT NOT NULL CHECK (vehicles_involved >= 1),
  injured_count INT NOT NULL DEFAULT 0 CHECK (injured_count >= 0),
  fatality_count INT NOT NULL DEFAULT 0 CHECK (fatality_count >= 0),
  severity TEXT NOT NULL CHECK (severity IN ('Fatal', 'Grievous Injury', 'Minor Injury', 'No Injury')),
  public_summary TEXT NOT NULL,
  internal_description TEXT NOT NULL,
  workflow_status TEXT NOT NULL DEFAULT 'Draft' CHECK (
    workflow_status IN ('Draft', 'Submitted', 'Under Review', 'Returned for Correction', 'Approved', 'Published')
  ),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  reporting_officer_name TEXT NOT NULL,
  version INT NOT NULL DEFAULT 1,
  correction_reason TEXT,
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_acc_district_date ON public.accident_records(admin_district_id, accident_date DESC);
CREATE INDEX IF NOT EXISTS idx_acc_station_status ON public.accident_records(police_station_id, workflow_status);
CREATE INDEX IF NOT EXISTS idx_acc_zone ON public.accident_records(police_zone_id);

-- ----------------------------------------------------------------------------
-- 10. ACCIDENT VEHICLES (Normalized Multi-Vehicle Categories per Accident)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accident_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  accident_record_id UUID NOT NULL REFERENCES public.accident_records(id) ON DELETE CASCADE,
  vehicle_category TEXT NOT NULL,
  vehicle_count INT NOT NULL DEFAULT 1 CHECK (vehicle_count >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_acc_vehicles_rec ON public.accident_vehicles(accident_record_id);

-- ----------------------------------------------------------------------------
-- 11. ACCIDENT REVISIONS (Proposed Revisions & Correction History)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.accident_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  accident_record_id UUID NOT NULL REFERENCES public.accident_records(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  correction_reason TEXT NOT NULL,
  previous_data JSONB NOT NULL,
  proposed_data JSONB NOT NULL,
  revision_status TEXT NOT NULL DEFAULT 'Pending Review' CHECK (
    revision_status IN ('Pending Review', 'Approved', 'Rejected')
  ),
  proposed_by UUID REFERENCES auth.users(id),
  reviewed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_acc_revisions_rec ON public.accident_revisions(accident_record_id);

-- ----------------------------------------------------------------------------
-- 12. PUBLISHED ACCIDENT RECORDS (Strictly Sanitized Public View Table)
--     Contains ONLY privacy-safe approved data. Zero officer/internal fields.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.published_accident_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_record_id UUID NOT NULL UNIQUE REFERENCES public.accident_records(id) ON DELETE CASCADE,
  public_id TEXT NOT NULL UNIQUE,
  admin_district_id TEXT NOT NULL REFERENCES public.admin_districts(id) ON DELETE RESTRICT,
  accident_date DATE NOT NULL,
  time_period TEXT NOT NULL,
  general_location TEXT NOT NULL,
  approx_lat DOUBLE PRECISION,
  approx_lng DOUBLE PRECISION,
  vehicle_categories TEXT[] NOT NULL,
  accident_type TEXT NOT NULL,
  weather_conditions TEXT NOT NULL,
  road_conditions TEXT NOT NULL,
  vehicles_involved INT NOT NULL,
  injured_count INT NOT NULL,
  fatality_count INT NOT NULL,
  severity TEXT NOT NULL,
  public_summary TEXT NOT NULL,
  is_demo_data BOOLEAN NOT NULL DEFAULT TRUE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pub_district_date ON public.published_accident_records(admin_district_id, accident_date DESC);
CREATE INDEX IF NOT EXISTS idx_pub_severity ON public.published_accident_records(severity);

-- ----------------------------------------------------------------------------
-- 13. AUDIT LOGS (Immutable Trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL DEFAULT 'accident_records',
  record_id UUID,
  accident_code TEXT NOT NULL,
  admin_district_id TEXT REFERENCES public.admin_districts(id),
  police_station_id TEXT REFERENCES public.police_stations(id),
  action TEXT NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'SUBMIT', 'RETURN', 'APPROVE', 'PUBLISH', 'REVISION')),
  actor_id UUID REFERENCES auth.users(id),
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  summary TEXT NOT NULL,
  previous_values JSONB,
  new_values JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_district ON public.audit_logs(admin_district_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_station ON public.audit_logs(police_station_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 14. NOTIFICATIONS (Police Notification Centre)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_role TEXT,
  admin_district_id TEXT REFERENCES public.admin_districts(id),
  police_station_id TEXT REFERENCES public.police_stations(id),
  accident_record_id UUID REFERENCES public.accident_records(id) ON DELETE CASCADE,
  accident_code TEXT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_dist ON public.notifications(admin_district_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- TRIGGERS: Updated Timestamps & Automatic Audit Logging
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_states_upd ON public.states;
CREATE TRIGGER trg_states_upd BEFORE UPDATE ON public.states FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_dist_upd ON public.admin_districts;
CREATE TRIGGER trg_dist_upd BEFORE UPDATE ON public.admin_districts FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_units_upd ON public.police_units;
CREATE TRIGGER trg_units_upd BEFORE UPDATE ON public.police_units FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_stations_upd ON public.police_stations;
CREATE TRIGGER trg_stations_upd BEFORE UPDATE ON public.police_stations FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_upd ON public.profiles;
CREATE TRIGGER trg_profiles_upd BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_acc_upd ON public.accident_records;
CREATE TRIGGER trg_acc_upd BEFORE UPDATE ON public.accident_records FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_pub_upd ON public.published_accident_records;
CREATE TRIGGER trg_pub_upd BEFORE UPDATE ON public.published_accident_records FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Audit trigger
CREATE OR REPLACE FUNCTION private.audit_accident_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor_name TEXT;
  v_actor_role TEXT;
  v_action TEXT;
BEGIN
  SELECT full_name, role INTO v_actor_name, v_actor_role
  FROM public.profiles WHERE id = (SELECT auth.uid());

  IF v_actor_name IS NULL THEN
    v_actor_name := COALESCE(NEW.reporting_officer_name, 'System');
    v_actor_role := 'system';
  END IF;

  IF TG_OP = 'INSERT' THEN
    v_action := CASE WHEN NEW.workflow_status = 'Published' THEN 'PUBLISH' ELSE 'CREATE' END;
    INSERT INTO public.audit_logs (
      table_name, record_id, accident_code, admin_district_id, police_station_id,
      action, actor_id, actor_name, actor_role, summary, previous_values, new_values
    ) VALUES (
      'accident_records', NEW.id, NEW.accident_id, NEW.admin_district_id, NEW.police_station_id,
      v_action, (SELECT auth.uid()), v_actor_name, v_actor_role,
      'Created record ' || NEW.accident_id || ' (' || NEW.workflow_status || ')',
      NULL, jsonb_build_object('workflow_status', NEW.workflow_status, 'severity', NEW.severity)
    );
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := CASE
      WHEN NEW.workflow_status = 'Published' AND OLD.workflow_status <> 'Published' THEN 'PUBLISH'
      WHEN NEW.workflow_status = 'Approved' AND OLD.workflow_status <> 'Approved' THEN 'APPROVE'
      WHEN NEW.workflow_status = 'Returned for Correction' THEN 'RETURN'
      WHEN NEW.workflow_status = 'Submitted' AND OLD.workflow_status <> 'Submitted' THEN 'SUBMIT'
      ELSE 'UPDATE'
    END;
    INSERT INTO public.audit_logs (
      table_name, record_id, accident_code, admin_district_id, police_station_id,
      action, actor_id, actor_name, actor_role, summary, previous_values, new_values
    ) VALUES (
      'accident_records', NEW.id, NEW.accident_id, NEW.admin_district_id, NEW.police_station_id,
      v_action, (SELECT auth.uid()), v_actor_name, v_actor_role,
      COALESCE(NEW.correction_reason, 'Updated ' || NEW.accident_id || ' -> ' || NEW.workflow_status),
      jsonb_build_object('workflow_status', OLD.workflow_status, 'version', OLD.version),
      jsonb_build_object('workflow_status', NEW.workflow_status, 'version', NEW.version)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_accidents ON public.accident_records;
CREATE TRIGGER trg_audit_accidents
AFTER INSERT OR UPDATE ON public.accident_records
FOR EACH ROW EXECUTE FUNCTION private.audit_accident_changes();

-- ----------------------------------------------------------------------------
-- PRIVATE SECURITY DEFINER HELPERS FOR RLS (Never exposed in public schema)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.current_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role FROM public.profiles WHERE id = (SELECT auth.uid()) AND is_active = TRUE;
$$;

CREATE OR REPLACE FUNCTION private.current_district_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT admin_district_id FROM public.profiles WHERE id = (SELECT auth.uid()) AND is_active = TRUE;
$$;

CREATE OR REPLACE FUNCTION private.current_station_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT police_station_id FROM public.profiles WHERE id = (SELECT auth.uid()) AND is_active = TRUE;
$$;

CREATE OR REPLACE FUNCTION private.current_zone_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT police_zone_id FROM public.profiles WHERE id = (SELECT auth.uid()) AND is_active = TRUE;
$$;

CREATE OR REPLACE FUNCTION private.has_station_edit_permission(p_station_id TEXT, p_district_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    LEFT JOIN public.user_jurisdictions uj ON uj.user_id = p.id
    WHERE p.id = (SELECT auth.uid()) AND p.is_active = TRUE
      AND (
        (p.role = 'station_officer' AND p.police_station_id = p_station_id)
        OR (p.role = 'district_admin' AND p.admin_district_id = p_district_id AND (p.admin_district_id = 'dist-chennai' OR uj.can_edit = TRUE))
        OR (p.role = 'zone_officer' AND uj.can_edit = TRUE)
        OR (uj.admin_district_id = p_district_id AND uj.can_edit = TRUE)
        OR (uj.police_station_id = p_station_id AND uj.can_edit = TRUE)
      )
  );
$$;

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) ON ALL 14 TABLES
-- ----------------------------------------------------------------------------
ALTER TABLE public.states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.police_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.police_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.police_unit_districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.station_districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accident_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accident_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accident_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.published_accident_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Public-safe reference & published tables (anon + authenticated SELECT only)
DROP POLICY IF EXISTS "pub_states_select" ON public.states;
CREATE POLICY "pub_states_select" ON public.states FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "pub_districts_select" ON public.admin_districts;
CREATE POLICY "pub_districts_select" ON public.admin_districts FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "pub_published_accidents_select" ON public.published_accident_records;
CREATE POLICY "pub_published_accidents_select" ON public.published_accident_records
  FOR SELECT TO anon, authenticated USING (TRUE);

-- Police-only publish writes (only district_admin for own district, or state_admin)
DROP POLICY IF EXISTS "police_published_insert" ON public.published_accident_records;
CREATE POLICY "police_published_insert" ON public.published_accident_records
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.current_role()) = 'state_admin'
    OR ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
  );

DROP POLICY IF EXISTS "police_published_update" ON public.published_accident_records;
CREATE POLICY "police_published_update" ON public.published_accident_records
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.current_role()) = 'state_admin'
    OR ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
  )
  WITH CHECK (
    (SELECT private.current_role()) = 'state_admin'
    OR ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
  );

-- Internal Police Hierarchy (authenticated police personnel only)
DROP POLICY IF EXISTS "auth_units_select" ON public.police_units;
CREATE POLICY "auth_units_select" ON public.police_units FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "auth_unit_dist_select" ON public.police_unit_districts;
CREATE POLICY "auth_unit_dist_select" ON public.police_unit_districts FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "auth_station_dist_select" ON public.station_districts;
CREATE POLICY "auth_station_dist_select" ON public.station_districts FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "auth_stations_select" ON public.police_stations;
CREATE POLICY "auth_stations_select" ON public.police_stations FOR SELECT TO authenticated USING (
  (SELECT private.current_role()) IN ('state_admin', 'zone_officer')
  OR primary_admin_district_id = (SELECT private.current_district_id())
);

-- Profiles & User Jurisdictions
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT TO authenticated USING (
  id = (SELECT auth.uid())
  OR (SELECT private.current_role()) = 'state_admin'
  OR ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
);

DROP POLICY IF EXISTS "profiles_state_admin_manage" ON public.profiles;
CREATE POLICY "profiles_state_admin_insert" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_role()) = 'state_admin');
CREATE POLICY "profiles_state_admin_update" ON public.profiles FOR UPDATE TO authenticated
  USING ((SELECT private.current_role()) = 'state_admin')
  WITH CHECK ((SELECT private.current_role()) = 'state_admin');
CREATE POLICY "profiles_state_admin_delete" ON public.profiles FOR DELETE TO authenticated
  USING ((SELECT private.current_role()) = 'state_admin');

DROP POLICY IF EXISTS "user_jurisdictions_select" ON public.user_jurisdictions;
CREATE POLICY "user_jurisdictions_select" ON public.user_jurisdictions FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid()) OR (SELECT private.current_role()) = 'state_admin'
);

DROP POLICY IF EXISTS "user_jurisdictions_manage" ON public.user_jurisdictions;
CREATE POLICY "user_jurisdictions_insert" ON public.user_jurisdictions FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_role()) = 'state_admin');
CREATE POLICY "user_jurisdictions_update" ON public.user_jurisdictions FOR UPDATE TO authenticated
  USING ((SELECT private.current_role()) = 'state_admin')
  WITH CHECK ((SELECT private.current_role()) = 'state_admin');
CREATE POLICY "user_jurisdictions_delete" ON public.user_jurisdictions FOR DELETE TO authenticated
  USING ((SELECT private.current_role()) = 'state_admin');

CREATE INDEX IF NOT EXISTS idx_acc_created_by ON public.accident_records(created_by);
CREATE INDEX IF NOT EXISTS idx_acc_updated_by ON public.accident_records(updated_by);
CREATE INDEX IF NOT EXISTS idx_rev_proposed_by ON public.accident_revisions(proposed_by);
CREATE INDEX IF NOT EXISTS idx_rev_reviewed_by ON public.accident_revisions(reviewed_by);
CREATE INDEX IF NOT EXISTS idx_audit_actor_id ON public.audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_notif_rec_id ON public.notifications(accident_record_id);
CREATE INDEX IF NOT EXISTS idx_notif_station_id ON public.notifications(police_station_id);
CREATE INDEX IF NOT EXISTS idx_profiles_dist ON public.profiles(admin_district_id);
CREATE INDEX IF NOT EXISTS idx_profiles_station ON public.profiles(police_station_id);
CREATE INDEX IF NOT EXISTS idx_profiles_zone ON public.profiles(police_zone_id);
CREATE INDEX IF NOT EXISTS idx_uj_dist ON public.user_jurisdictions(admin_district_id);
CREATE INDEX IF NOT EXISTS idx_uj_unit ON public.user_jurisdictions(police_unit_id);
CREATE INDEX IF NOT EXISTS idx_uj_station ON public.user_jurisdictions(police_station_id);

-- Accident Records (Strict jurisdiction & role enforcement)
DROP POLICY IF EXISTS "acc_select" ON public.accident_records;
CREATE POLICY "acc_select" ON public.accident_records FOR SELECT TO authenticated USING (
  (SELECT private.current_role()) = 'state_admin'
  OR ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
  OR ((SELECT private.current_role()) = 'zone_officer' AND police_zone_id = (SELECT private.current_zone_id()))
  OR ((SELECT private.current_role()) = 'station_officer' AND police_station_id = (SELECT private.current_station_id()))
);

DROP POLICY IF EXISTS "acc_insert" ON public.accident_records;
CREATE POLICY "acc_insert" ON public.accident_records FOR INSERT TO authenticated WITH CHECK (
  (SELECT private.has_station_edit_permission(police_station_id, admin_district_id))
);

DROP POLICY IF EXISTS "acc_update" ON public.accident_records;
CREATE POLICY "acc_update" ON public.accident_records FOR UPDATE TO authenticated
  USING (
    ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
    OR ((SELECT private.current_role()) = 'zone_officer' AND police_zone_id = (SELECT private.current_zone_id()))
    OR ((SELECT private.current_role()) = 'station_officer' AND police_station_id = (SELECT private.current_station_id()))
  )
  WITH CHECK (
    ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
    OR ((SELECT private.current_role()) = 'zone_officer' AND police_zone_id = (SELECT private.current_zone_id()))
    OR ((SELECT private.current_role()) = 'station_officer' AND police_station_id = (SELECT private.current_station_id()))
  );

-- Accident Vehicles
DROP POLICY IF EXISTS "acc_vehicles_select" ON public.accident_vehicles;
CREATE POLICY "acc_vehicles_select" ON public.accident_vehicles FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.accident_records ar WHERE ar.id = accident_record_id)
);

DROP POLICY IF EXISTS "acc_vehicles_insert" ON public.accident_vehicles;
CREATE POLICY "acc_vehicles_insert" ON public.accident_vehicles FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.accident_records ar
    WHERE ar.id = accident_record_id
      AND (SELECT private.has_station_edit_permission(ar.police_station_id, ar.admin_district_id))
  )
);

-- Accident Revisions
DROP POLICY IF EXISTS "acc_revisions_select" ON public.accident_revisions;
CREATE POLICY "acc_revisions_select" ON public.accident_revisions FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.accident_records ar WHERE ar.id = accident_record_id)
);

DROP POLICY IF EXISTS "acc_revisions_insert" ON public.accident_revisions;
CREATE POLICY "acc_revisions_insert" ON public.accident_revisions FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.accident_records ar
    WHERE ar.id = accident_record_id
      AND (SELECT private.has_station_edit_permission(ar.police_station_id, ar.admin_district_id))
  )
);

-- Audit Logs (Read-only; NO user UPDATE or DELETE allowed)
DROP POLICY IF EXISTS "audit_select" ON public.audit_logs;
CREATE POLICY "audit_select" ON public.audit_logs FOR SELECT TO authenticated USING (
  (SELECT private.current_role()) = 'state_admin'
  OR ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
  OR ((SELECT private.current_role()) = 'station_officer' AND police_station_id = (SELECT private.current_station_id()))
);

-- Notifications
DROP POLICY IF EXISTS "notifications_select" ON public.notifications;
CREATE POLICY "notifications_select" ON public.notifications FOR SELECT TO authenticated USING (
  (SELECT private.current_role()) = 'state_admin'
  OR ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
  OR ((SELECT private.current_role()) = 'station_officer' AND police_station_id = (SELECT private.current_station_id()))
);

DROP POLICY IF EXISTS "notifications_update" ON public.notifications;
CREATE POLICY "notifications_update" ON public.notifications FOR UPDATE TO authenticated
  USING (
    (SELECT private.current_role()) = 'state_admin'
    OR ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
    OR ((SELECT private.current_role()) = 'station_officer' AND police_station_id = (SELECT private.current_station_id()))
  )
  WITH CHECK (
    (SELECT private.current_role()) = 'state_admin'
    OR ((SELECT private.current_role()) = 'district_admin' AND admin_district_id = (SELECT private.current_district_id()))
    OR ((SELECT private.current_role()) = 'station_officer' AND police_station_id = (SELECT private.current_station_id()))
  );

-- Explicit Grants (Least Privilege)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.states, public.admin_districts, public.published_accident_records TO anon, authenticated;
GRANT INSERT, UPDATE ON public.published_accident_records TO authenticated;
GRANT SELECT ON public.police_units, public.police_stations, public.police_unit_districts, public.station_districts, public.audit_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles, public.user_jurisdictions, public.accident_records, public.accident_vehicles, public.accident_revisions TO authenticated;
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
