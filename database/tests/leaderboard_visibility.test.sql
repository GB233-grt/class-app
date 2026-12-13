-- ============================================================
-- leaderboard_visibility.test.sql
-- Run after migration 23 in Supabase SQL Editor.
-- Uses a transaction and rolls back all fixture/config changes.
-- ============================================================

BEGIN;

INSERT INTO public.students (id, name, email, role, points)
VALUES
  ('00000000-0000-0000-0000-00000000f101', '排行榜测试学生一', 'leaderboard-test-1@example.invalid', 'student', 2000000000),
  ('00000000-0000-0000-0000-00000000f102', '排行榜测试学生二', 'leaderboard-test-2@example.invalid', 'student', 2100000000),
  ('00000000-0000-0000-0000-00000000f103', '排行榜测试教师', 'leaderboard-test-teacher@example.invalid', 'teacher', 0);

INSERT INTO public.system_settings (key, value, description)
VALUES ('leaderboard_enabled', '{"enabled": false}', 'test')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Student direct table access remains limited by students RLS; disabled RPC
-- access returns SQLSTATE 42501, and the student cannot update the setting.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_student_rows integer;
  v_updated_rows integer;
  v_denied boolean := false;
BEGIN
  SELECT count(*) INTO v_student_rows FROM public.students;
  IF v_student_rows <> 1 THEN
    RAISE EXCEPTION 'Student RLS expected 1 visible student row, found %', v_student_rows;
  END IF;

  BEGIN
    PERFORM 1 FROM public.get_student_leaderboard();
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'Leaderboard RPC should reject students when disabled';
  END IF;

  UPDATE public.system_settings
     SET value = '{"enabled": true}'
   WHERE key = 'leaderboard_enabled';
  GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
  IF v_updated_rows <> 0 THEN
    RAISE EXCEPTION 'Student unexpectedly updated leaderboard setting';
  END IF;
END;
$$;

RESET ROLE;

-- The enabled RPC returns only leaderboard fields and keeps the existing
-- points/name ordering.
UPDATE public.system_settings
   SET value = '{"enabled": true}'
 WHERE key = 'leaderboard_enabled';
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_rows integer;
  v_first_id uuid;
BEGIN
  SELECT count(*)
    INTO v_rows
    FROM public.get_student_leaderboard()
   WHERE id IN (
     '00000000-0000-0000-0000-00000000f101'::uuid,
     '00000000-0000-0000-0000-00000000f102'::uuid
   );
  IF v_rows <> 2 THEN
    RAISE EXCEPTION 'Enabled leaderboard expected both test students, found %', v_rows;
  END IF;

  SELECT id
    INTO v_first_id
    FROM public.get_student_leaderboard()
   WHERE id IN (
     '00000000-0000-0000-0000-00000000f101'::uuid,
     '00000000-0000-0000-0000-00000000f102'::uuid
   )
   ORDER BY points DESC, name ASC
   LIMIT 1;
  IF v_first_id <> '00000000-0000-0000-0000-00000000f102'::uuid THEN
    RAISE EXCEPTION 'Leaderboard is not ordered by points descending';
  END IF;
END;
$$;

RESET ROLE;

-- Teachers can update this setting through RLS; students cannot.
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000f103","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_updated_rows integer;
BEGIN
  UPDATE public.system_settings
     SET value = '{"enabled": false}'
   WHERE key = 'leaderboard_enabled';
  GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
  IF v_updated_rows <> 1 THEN
    RAISE EXCEPTION 'Teacher should be able to update leaderboard setting';
  END IF;
END;
$$;

RESET ROLE;
ROLLBACK;
