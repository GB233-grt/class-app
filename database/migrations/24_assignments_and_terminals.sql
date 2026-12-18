-- ============================================================
-- 24_assignments_and_terminals.sql
-- 作业点名、终端账号与设备登记
-- ============================================================

ALTER TABLE public.students DROP CONSTRAINT IF EXISTS students_role_check;
ALTER TABLE public.students
  ADD CONSTRAINT students_role_check
  CHECK (role IN ('student', 'teacher', 'admin', 'super_admin', 'terminal'));

COMMENT ON COLUMN public.students.role IS
  '角色：student=学生 / teacher=教师 / admin=区域管理员 / super_admin=超级管理员 / terminal=点名终端';

CREATE TABLE public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id uuid NOT NULL REFERENCES public.regions(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (title <> ''),
  due_at timestamptz NOT NULL,
  created_by uuid NOT NULL REFERENCES public.students(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_assignments_region_due
  ON public.assignments(region_id, due_at);

CREATE TABLE public.assignment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  student_id uuid REFERENCES public.students(id) ON DELETE SET NULL,
  student_name text NOT NULL,
  student_no text,
  status text NOT NULL CHECK (status IN ('submitted', 'missing', 'late')),
  recorded_by uuid NOT NULL REFERENCES public.students(id),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, student_id)
);

CREATE INDEX idx_assignment_submissions_student
  ON public.assignment_submissions(student_id);

CREATE TABLE public.terminal_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  terminal_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  device_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (terminal_id, device_id)
);

CREATE INDEX idx_terminal_devices_terminal
  ON public.terminal_devices(terminal_id);

ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.terminal_devices ENABLE ROW LEVEL SECURITY;

INSERT INTO public.system_settings (key, value, description)
VALUES (
  'terminal_device_limit',
  '{"max_devices":1}',
  '终端账号允许登记的设备数（最大 2 台）'
)
ON CONFLICT (key) DO NOTHING;

-- Serialize device registration per terminal so concurrent sign-ins cannot exceed the limit.
CREATE OR REPLACE FUNCTION public.register_terminal_device(
  p_terminal_id uuid,
  p_device_id uuid
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text;
  v_limit integer := 1;
  v_count integer;
BEGIN
  SELECT role
    INTO v_role
    FROM public.students
   WHERE id = p_terminal_id
   FOR UPDATE;

  IF v_role IS DISTINCT FROM 'terminal' THEN
    RAISE EXCEPTION 'Terminal account required'
      USING ERRCODE = '42501';
  END IF;

  BEGIN
    SELECT COALESCE((value::jsonb ->> 'max_devices')::integer, 1)
      INTO v_limit
      FROM public.system_settings
     WHERE key = 'terminal_device_limit';
  EXCEPTION
    WHEN invalid_text_representation OR numeric_value_out_of_range THEN
      v_limit := 1;
  END;

  IF v_limit IS NULL OR v_limit NOT IN (1, 2) THEN
    v_limit := 1;
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.terminal_devices
     WHERE terminal_id = p_terminal_id
       AND device_id = p_device_id
  ) THEN
    UPDATE public.terminal_devices
       SET last_seen_at = now()
     WHERE terminal_id = p_terminal_id
       AND device_id = p_device_id;
    RETURN;
  END IF;

  SELECT count(*)::integer
    INTO v_count
    FROM public.terminal_devices
   WHERE terminal_id = p_terminal_id;

  IF v_count >= v_limit THEN
    RAISE EXCEPTION 'Terminal device limit reached'
      USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.terminal_devices (terminal_id, device_id)
  VALUES (p_terminal_id, p_device_id);
END;
$$;

REVOKE ALL ON FUNCTION public.register_terminal_device(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_terminal_device(uuid, uuid) TO service_role;
