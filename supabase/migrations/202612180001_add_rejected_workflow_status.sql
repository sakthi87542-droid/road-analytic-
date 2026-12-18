-- Support 'Rejected' workflow_status and 'REJECT' audit action for Pending Approvals review
ALTER TABLE public.accident_records
  DROP CONSTRAINT IF EXISTS accident_records_workflow_status_check;

ALTER TABLE public.accident_records
  ADD CONSTRAINT accident_records_workflow_status_check CHECK (
    workflow_status IN ('Draft', 'Submitted', 'Under Review', 'Returned for Correction', 'Approved', 'Published', 'Rejected')
  );

ALTER TABLE public.audit_logs
  DROP CONSTRAINT IF EXISTS audit_logs_action_check;

ALTER TABLE public.audit_logs
  ADD CONSTRAINT audit_logs_action_check CHECK (
    action IN ('CREATE', 'UPDATE', 'SUBMIT', 'RETURN', 'APPROVE', 'PUBLISH', 'REJECT', 'REVISION')
  );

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
      WHEN NEW.workflow_status = 'Rejected' AND OLD.workflow_status <> 'Rejected' THEN 'REJECT'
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
