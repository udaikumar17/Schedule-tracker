-- Migration: 20261217000002_rpc_and_retention.sql
-- Controlled rollover of past pending tasks and 30-day retention cleanup

-- ============================================================================
-- 1. ROLLOVER: Mark past-date PENDING tasks as MISSED (Asia/Kolkata boundary)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.mark_past_pending_tasks_missed(
  p_today DATE DEFAULT ((NOW() AT TIME ZONE 'Asia/Kolkata')::DATE)
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid UUID;
  v_updated_count INTEGER := 0;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.tasks t
  SET status = 'MISSED'
  FROM public.schedules s
  WHERE t.schedule_id = s.id
    AND t.user_id = v_uid
    AND s.user_id = v_uid
    AND s.schedule_date < p_today
    AND t.status = 'PENDING';

  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  RETURN v_updated_count;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_past_pending_tasks_missed(DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_past_pending_tasks_missed(DATE) TO authenticated;

-- ============================================================================
-- 2. CONTROLLED RETENTION CLEANUP (Strictly > 30 calendar days old)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cleanup_expired_history(
  p_retention_days INTEGER DEFAULT 30,
  p_today DATE DEFAULT ((NOW() AT TIME ZONE 'Asia/Kolkata')::DATE)
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid UUID;
  v_cutoff_date DATE;
  v_deleted_tasks INTEGER := 0;
  v_deleted_schedules INTEGER := 0;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_retention_days IS NULL OR p_retention_days < 30 THEN
    RAISE EXCEPTION 'Retention window must be at least 30 calendar days';
  END IF;

  -- Preserve today, all future schedules, and the full 30-day history window
  v_cutoff_date := p_today - p_retention_days;

  PERFORM set_config('app.retention_cleanup', 'on', true);

  WITH expired_schedules AS (
    SELECT id
    FROM public.schedules
    WHERE user_id = v_uid
      AND schedule_date < v_cutoff_date
  ),
  deleted_tasks_cte AS (
    DELETE FROM public.tasks t
    USING expired_schedules es
    WHERE t.schedule_id = es.id
      AND t.user_id = v_uid
    RETURNING t.id
  )
  SELECT COUNT(*) INTO v_deleted_tasks FROM deleted_tasks_cte;

  WITH deleted_schedules_cte AS (
    DELETE FROM public.schedules
    WHERE user_id = v_uid
      AND schedule_date < v_cutoff_date
    RETURNING id
  )
  SELECT COUNT(*) INTO v_deleted_schedules FROM deleted_schedules_cte;

  PERFORM set_config('app.retention_cleanup', 'off', true);

  RETURN jsonb_build_object(
    'cutoff_date', v_cutoff_date,
    'deleted_schedules', v_deleted_schedules,
    'deleted_tasks', v_deleted_tasks
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_expired_history(INTEGER, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_history(INTEGER, DATE) TO authenticated;
