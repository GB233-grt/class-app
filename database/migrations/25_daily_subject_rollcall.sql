-- ============================================================
-- 25_daily_subject_rollcall.sql —— 按日、按科目记录点名快照
-- 执行方式：Supabase 控制台 → SQL Editor，粘贴本文件全部内容 → Run
--
-- 前置条件：已执行 24_assignments_and_terminals.sql。
--
-- 变更：
--   1. assignments 增加 assignment_date 和 subject。
--   2. 已有作业按创建时间（Asia/Shanghai）补上日期，保留原作业标题与数据。
--      subject 对旧记录留空，教师端仍使用原 title 展示。
--   3. 新的每日科目记录使用 region_id + assignment_date + subject 唯一定位。
--      旧记录的 subject 为 NULL，不受此唯一索引影响。
--
-- 使用方式：
--   迁移后部署新版本。终端首次打开当天页面时自动取 Asia/Shanghai 日期；
--   录入当天科目清单、逐个标记学生未交科目并提交。服务端为每个科目保存
--   全班名单快照；教师在同一区域内按日期查看各科目数据。教师不再创建作业。
--
-- 安全说明：
--   不新增客户端 RLS 策略。所有读取/写入仍经 Pages Functions 的终端角色、
--   教职工角色及区域授权校验；终端与同区域教师可以看到该区域所有科目。
--
-- 执行前检查：应返回一行，assignments 不为 NULL。
-- SELECT to_regclass('public.assignments') AS assignments_table;
--
-- 本迁移为增量迁移；如执行失败，先检查列和索引状态，再决定如何继续，
-- 不要盲目重复执行。
-- ============================================================

ALTER TABLE public.assignments
  ADD COLUMN assignment_date date,
  ADD COLUMN subject text;

UPDATE public.assignments
   SET assignment_date = (created_at AT TIME ZONE 'Asia/Shanghai')::date
 WHERE assignment_date IS NULL;

CREATE UNIQUE INDEX idx_assignments_region_date_subject
  ON public.assignments(region_id, assignment_date, subject);

COMMENT ON COLUMN public.assignments.assignment_date IS
  '每日作业记录日期（Asia/Shanghai）；旧记录按创建时间回填';
COMMENT ON COLUMN public.assignments.subject IS
  '每日作业科目；NULL 表示 24 号迁移创建的旧式作业记录';

-- 验证：列应存在；唯一索引已创建；旧记录日期不为空。
-- SELECT column_name, data_type, is_nullable
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'assignments'
--   AND column_name IN ('assignment_date', 'subject')
-- ORDER BY column_name;
--
-- SELECT indexname, indexdef
-- FROM pg_indexes
-- WHERE schemaname = 'public'
--   AND tablename = 'assignments'
--   AND indexname = 'idx_assignments_region_date_subject';
--
-- SELECT count(*) AS legacy_rows_missing_date
-- FROM public.assignments
-- WHERE subject IS NULL AND assignment_date IS NULL;
