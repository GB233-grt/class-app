-- ============================================================
-- 26_multiple_daily_assignments.sql
-- 允许同一区域、同一科目、同一天存在多条作业。
--
-- 执行前：
--   1. 已执行 24_assignments_and_terminals.sql 和
--      25_daily_subject_rollcall.sql。
--   2. 建议先确认 public.assignments 与
--      idx_assignments_region_date_subject 均已存在。
--
-- 执行方式：
--   Supabase 控制台 → SQL Editor → 粘贴本文件全部内容 → Run。
--
-- 变更：
--   删除迁移 25 创建的唯一索引，并以普通索引替代。同一区域/科目/日期
--   可新增多条 assignment。现有 assignment 与其提交快照均不重写、不删除；
--   原有每科记录继续作为该科已有的第一条作业。
--
-- 执行后：
--   部署包含多作业条终端与教师页面的应用版本。终端选择科目并新增每条作业，
--   每条作业独立保存应交名单与提交状态；教师端逐条查看、编辑、删除或补录。
--
-- Existing assignment rows already represent the first item for their
-- subject/date, and their assignment_submissions snapshots remain attached
-- to the same assignment IDs. No existing records are rewritten or deleted.
--
-- This is index-only and does not rewrite data; take the usual database
-- backup before production schema changes.
-- ============================================================

DROP INDEX IF EXISTS public.idx_assignments_region_date_subject;

CREATE INDEX idx_assignments_region_date_subject
  ON public.assignments(region_id, assignment_date, subject);

COMMENT ON INDEX public.idx_assignments_region_date_subject IS
  'Lookup index for daily assignments; multiple assignment items may share a region, date, and subject';

-- Verification:
-- 1. The index should be non-unique:
-- SELECT indexname, indexdef,
--        position('UNIQUE' in upper(indexdef)) = 0 AS allows_duplicate_items
-- FROM pg_indexes
-- WHERE schemaname = 'public'
--   AND tablename = 'assignments'
--   AND indexname = 'idx_assignments_region_date_subject';
--
-- 2. Existing items and snapshot row counts are retained:
-- SELECT a.id, a.region_id, a.assignment_date, a.subject, a.title,
--        count(s.id) AS submission_snapshot_rows
-- FROM public.assignments AS a
-- LEFT JOIN public.assignment_submissions AS s ON s.assignment_id = a.id
-- WHERE a.assignment_date IS NOT NULL
-- GROUP BY a.id
-- ORDER BY a.assignment_date, a.subject, a.created_at;
--
-- Rollback: only if no duplicate region/date/subject records have been added:
-- DROP INDEX IF EXISTS public.idx_assignments_region_date_subject;
-- CREATE UNIQUE INDEX idx_assignments_region_date_subject
--   ON public.assignments(region_id, assignment_date, subject);
