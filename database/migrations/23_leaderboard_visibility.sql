-- ============================================================
-- 23_leaderboard_visibility.sql
-- Add a fail-closed leaderboard visibility setting and a restricted RPC.
-- Run after the base schema and RBAC migrations (17 for incremental upgrades).
-- ============================================================

CREATE TABLE IF NOT EXISTS public.system_settings (
  key         text PRIMARY KEY CHECK (key <> ''),
  value       text NOT NULL DEFAULT '{}',
  description text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "system_settings_authenticated_read" ON public.system_settings;
CREATE POLICY "system_settings_authenticated_read"
  ON public.system_settings FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "system_settings_admin_manage" ON public.system_settings;
CREATE POLICY "system_settings_admin_manage"
  ON public.system_settings FOR ALL
  TO authenticated
  USING (is_current_admin())
  WITH CHECK (is_current_admin());

INSERT INTO public.system_settings (key, value, description)
VALUES (
  'leaderboard_enabled',
  '{"enabled": false}',
  '是否向学生显示积分排行榜，默认关闭'
)
ON CONFLICT (key) DO NOTHING;

-- Teachers may only insert/update this setting. Admins retain the existing
-- system-settings policy; no student write policy is added.
DROP POLICY IF EXISTS "staff_can_manage_leaderboard_setting_insert" ON public.system_settings;
CREATE POLICY "staff_can_manage_leaderboard_setting_insert"
  ON public.system_settings FOR INSERT
  TO authenticated
  WITH CHECK (key = 'leaderboard_enabled' AND is_current_staff());

DROP POLICY IF EXISTS "staff_can_manage_leaderboard_setting_update" ON public.system_settings;
CREATE POLICY "staff_can_manage_leaderboard_setting_update"
  ON public.system_settings FOR UPDATE
  TO authenticated
  USING (key = 'leaderboard_enabled' AND is_current_staff())
  WITH CHECK (key = 'leaderboard_enabled' AND is_current_staff());

-- Do not broaden students table RLS for leaderboard reads. This function is
-- the only database-level path that returns cross-student leaderboard fields.
CREATE OR REPLACE FUNCTION public.get_student_leaderboard()
RETURNS TABLE (id uuid, name text, points integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text;
  v_enabled boolean;
BEGIN
  SELECT s.role
    INTO v_role
    FROM public.students s
   WHERE s.id = auth.uid();

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Authentication required'
      USING ERRCODE = '42501';
  END IF;

  IF v_role = 'student' THEN
    SELECT CASE
             WHEN jsonb_typeof(ss.value::jsonb) = 'object'
               THEN COALESCE((ss.value::jsonb ->> 'enabled')::boolean, false)
             ELSE false
           END
      INTO v_enabled
      FROM public.system_settings ss
     WHERE ss.key = 'leaderboard_enabled';

    IF NOT COALESCE(v_enabled, false) THEN
      RAISE EXCEPTION 'Leaderboard is disabled'
        USING ERRCODE = '42501';
    END IF;
  ELSIF v_role NOT IN ('teacher', 'admin', 'super_admin') THEN
    RAISE EXCEPTION 'Insufficient role'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT s.id, s.name, s.points
      FROM public.students s
     WHERE s.role = 'student'
     ORDER BY s.points DESC, s.name ASC
     LIMIT 50;
END;
$$;

REVOKE ALL ON FUNCTION public.get_student_leaderboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_leaderboard() TO authenticated;

-- Verification:
-- SELECT key, value FROM public.system_settings WHERE key = 'leaderboard_enabled';
-- SELECT policyname, cmd, qual, with_check
--   FROM pg_policies WHERE tablename = 'system_settings';
-- Student direct SELECTs from students remain limited by the existing RLS policy.
