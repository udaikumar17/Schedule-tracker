-- Migration: 20261217000001_initial_schema.sql
-- Daily Schedule Tracker — Core Tables, Constraints, Indexes, RLS, and No-Delete Protection

-- Enable pgcrypto if not already enabled (for gen_random_uuid)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  schedule_date DATE NOT NULL,
  review_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT schedules_user_date_unique UNIQUE (user_id, schedule_date)
);

CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  schedule_id UUID NOT NULL REFERENCES public.schedules(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'PENDING',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tasks_title_not_blank CHECK (char_length(btrim(title)) > 0),
  CONSTRAINT tasks_status_valid CHECK (status IN ('PENDING', 'COMPLETED', 'MISSED')),
  CONSTRAINT tasks_position_non_negative CHECK (position >= 0)
);

CREATE TABLE IF NOT EXISTS public.settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  setting_key TEXT NOT NULL,
  setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT settings_key_not_blank CHECK (char_length(btrim(setting_key)) > 0),
  CONSTRAINT settings_user_key_unique UNIQUE (user_id, setting_key)
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_schedules_user_date
  ON public.schedules (user_id, schedule_date DESC);

CREATE INDEX IF NOT EXISTS idx_schedules_date
  ON public.schedules (schedule_date DESC);

CREATE INDEX IF NOT EXISTS idx_tasks_schedule_order
  ON public.tasks (schedule_id, position ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_tasks_user_schedule
  ON public.tasks (user_id, schedule_id);

CREATE INDEX IF NOT EXISTS idx_tasks_pending_by_schedule
  ON public.tasks (schedule_id)
  WHERE status = 'PENDING';

CREATE INDEX IF NOT EXISTS idx_settings_user_key
  ON public.settings (user_id, setting_key);

-- ============================================================================
-- 3. TRIGGERS (updated_at, ownership sync, and strict no-delete enforcement)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_schedules_updated_at ON public.schedules;
CREATE TRIGGER trg_schedules_updated_at
  BEFORE UPDATE ON public.schedules
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_tasks_updated_at ON public.tasks;
CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_settings_updated_at ON public.settings;
CREATE TRIGGER trg_settings_updated_at
  BEFORE UPDATE ON public.settings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Ensure every inserted task inherits/validates ownership from its parent schedule
CREATE OR REPLACE FUNCTION public.sync_task_ownership()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_schedule_user_id UUID;
BEGIN
  SELECT s.user_id INTO v_schedule_user_id
  FROM public.schedules s
  WHERE s.id = NEW.schedule_id;

  IF v_schedule_user_id IS NULL THEN
    RAISE EXCEPTION 'Referenced schedule does not exist';
  END IF;

  IF NEW.user_id IS DISTINCT FROM v_schedule_user_id THEN
    RAISE EXCEPTION 'Task user_id must match schedule owner';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tasks_sync_ownership ON public.tasks;
CREATE TRIGGER trg_tasks_sync_ownership
  BEFORE INSERT OR UPDATE OF schedule_id, user_id ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_task_ownership();

-- Enforce no task deletion at database trigger level (except internal retention cleanup)
CREATE OR REPLACE FUNCTION public.prevent_task_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_setting('app.retention_cleanup', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Task deletion is permanently disabled. Tasks cannot be deleted.';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_tasks_prevent_delete ON public.tasks;
CREATE TRIGGER trg_tasks_prevent_delete
  BEFORE DELETE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_task_deletion();

-- ============================================================================
-- 4. PRIVILEGES & ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Revoke all destructive/public privileges first
REVOKE ALL ON TABLE public.schedules FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.tasks FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.settings FROM PUBLIC, anon, authenticated;

-- Grant only SELECT, INSERT, UPDATE to authenticated users (explicitly NO DELETE)
GRANT SELECT, INSERT, UPDATE ON TABLE public.schedules TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.settings TO authenticated;

-- Enable RLS on every table
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Schedules RLS policies (owner-only, no DELETE policy)
CREATE POLICY schedules_select_own
  ON public.schedules
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY schedules_insert_own
  ON public.schedules
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY schedules_update_own
  ON public.schedules
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Tasks RLS policies (owner-only, no DELETE policy)
CREATE POLICY tasks_select_own
  ON public.tasks
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY tasks_insert_own
  ON public.tasks
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY tasks_update_own
  ON public.tasks
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Settings RLS policies (owner-only, no DELETE policy)
CREATE POLICY settings_select_own
  ON public.settings
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY settings_insert_own
  ON public.settings
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY settings_update_own
  ON public.settings
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
