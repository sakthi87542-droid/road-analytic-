-- Split anon vs authenticated SELECT policies on accidents & accident_locations
-- so anonymous visitors never evaluate private.current_role().
DROP POLICY IF EXISTS "pub_accidents_select" ON public.accidents;
DROP POLICY IF EXISTS "anon_accidents_select" ON public.accidents;
DROP POLICY IF EXISTS "auth_accidents_select" ON public.accidents;

CREATE POLICY "anon_accidents_select"
  ON public.accidents FOR SELECT TO anon
  USING (is_published = TRUE);

CREATE POLICY "auth_accidents_select"
  ON public.accidents FOR SELECT TO authenticated
  USING (
    is_published = TRUE
    OR (SELECT private.current_role()) IN ('state_admin', 'district_admin', 'zone_officer', 'station_officer')
  );

DROP POLICY IF EXISTS "pub_accloc_select" ON public.accident_locations;
DROP POLICY IF EXISTS "anon_accloc_select" ON public.accident_locations;
DROP POLICY IF EXISTS "auth_accloc_select" ON public.accident_locations;

CREATE POLICY "anon_accloc_select"
  ON public.accident_locations FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.accidents a
      WHERE a.id = accident_id AND a.is_published = TRUE
    )
  );

CREATE POLICY "auth_accloc_select"
  ON public.accident_locations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.accidents a
      WHERE a.id = accident_id
        AND (
          a.is_published = TRUE
          OR (SELECT private.current_role()) IN ('state_admin', 'district_admin', 'zone_officer', 'station_officer')
        )
    )
  );
