-- ============================================================
-- 24_assignments_and_terminals.sql —— 作业点名终端与作业提交快照
-- 执行方式：Supabase 控制台 → SQL Editor，粘贴本文件全部内容 → Run
-- ============================================================
-- 执行前：
--   1. 确认基础迁移已执行，至少包含：
--      - 01_create_students.sql：public.students
--      - 10_system_settings.sql：public.system_settings
--      - 15_regions_and_rbac.sql：public.regions、public.region_members、
--        students.region_id 及区域授权模型
--   2. 建议先在 SQL Editor 执行下方“执行前检查”中的查询。
--   3. 使用有权修改 public schema 的 Supabase 管理员身份执行。
--
-- 本迁移内容：
--   1. 在 students.role 中加入 terminal 角色。
--   2. 建立 assignments、assignment_submissions 和 terminal_devices。
--   3. 开启三张新表的 RLS；不添加客户端策略。业务访问由 Cloudflare
--      Pages Functions 在服务端完成角色/区域检查后使用 service role 执行，
--      不要把 service role key 放进前端或授予普通登录用户。
--   4. 写入 terminal_device_limit 默认值（每账号 1 台，可由超级管理员调至 2 台）。
--   5. 建立 register_terminal_device RPC，以终端账号行锁串行化设备登记，
--      避免并发登录绕过设备数上限；仅授予 service_role 执行权限。
--
-- 执行后如何使用：
--   1. 部署包含终端与作业功能的前后端代码，并确认 Cloudflare Pages Functions
--      已配置服务端 Supabase 凭据。
--   2. 超级管理员进入「点名终端」管理页，创建终端账号并绑定一个区域；
--      同页可将设备上限设为 1 或 2，也可清空该账号的设备登记。
--   3. 教师进入「作业情况」，在自己获授权的区域内创建作业并设置未来截止时间。
--   4. 终端账号登录后进入专属点名页，只能选择其绑定区域中尚未截止的作业；
--      勾选未交学生并提交后，会为提交时该区域的每名学生保存一行名单快照。
--   5. 教师在作业详情中查看该快照的应交、已交、未交人数及未交名单；
--      数据不会混入其他区域，需使用页面上的手动刷新按钮读取最新提交。
--
-- 状态与快照说明：
--   submitted = 截止时间前记录为已交；late = 截止时间后记录为已交；
--   missing = 点名提交时标记为未交。教师端的“已交”统计包含 submitted 与 late。
--   每行同时保存提交时的姓名和学号；删除学生账号不会清掉历史名单行，
--   学生 ID 会置空但快照姓名/学号保留。提交记录由 assignment_id + student_id 唯一。
--
-- 注意：
--   这是一次性结构迁移，不可直接重复执行（包含 CREATE TABLE / ADD CONSTRAINT）。
--   如果执行失败，不要盲目重跑；先检查目标表、约束及函数是否已创建，再处理失败状态。
--   本文件不创建或升级任何终端账号，也不创建作业；账号与作业在部署后通过页面创建。
--
-- 执行前检查（应返回 1 行且四个字段均非 NULL；否则先补齐基础迁移）：
-- SELECT to_regclass('public.students') AS students_table,
--        to_regclass('public.system_settings') AS system_settings_table,
--        to_regclass('public.regions') AS regions_table,
--        to_regclass('public.region_members') AS region_members_table;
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

-- ------------------------------------------------------------
-- 执行后验证
-- ------------------------------------------------------------
-- 1. 新表应存在且 RLS 已开启：
-- SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
-- FROM pg_class AS c
-- WHERE c.oid IN (
--   'public.assignments'::regclass,
--   'public.assignment_submissions'::regclass,
--   'public.terminal_devices'::regclass
-- )
-- ORDER BY c.relname;
--
-- 2. 设备上限默认值应为 {"max_devices":1}：
-- SELECT key, value, description
-- FROM public.system_settings
-- WHERE key = 'terminal_device_limit';
--
-- 3. 函数应只允许 service_role 执行：
-- SELECT has_function_privilege(
--   'service_role',
--   'public.register_terminal_device(uuid,uuid)',
--   'EXECUTE'
-- ) AS service_role_can_execute,
-- has_function_privilege(
--   'authenticated',
--   'public.register_terminal_device(uuid,uuid)',
--   'EXECUTE'
-- ) AS authenticated_can_execute;
-- 预期结果：true、false。
--
-- 4. 以下查询可检查业务数据；新迁移执行后通常应为空：
-- SELECT id, region_id, title, due_at, created_by, created_at
-- FROM public.assignments
-- ORDER BY created_at DESC;
--
-- SELECT assignment_id, student_id, student_name, student_no, status,
--        recorded_by, recorded_at
-- FROM public.assignment_submissions
-- ORDER BY recorded_at DESC;
