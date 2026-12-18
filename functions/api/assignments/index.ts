/**
 * GET /api/assignments —— 教职工授权区域内、指定日期的作业与科目记录
 */
import { HttpError, jsonResponse } from '../../lib/http';
import { requireStaff } from '../../lib/auth';
import { createAdminClient } from '../../lib/supabase';
import type { Env } from '../../lib/types';

function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireStaff(env, request);
  const date = new URL(request.url).searchParams.get('date');
  if (date && !isDateOnly(date)) {
    throw new HttpError(400, '日期格式不正确');
  }

  let query = createAdminClient(env)
    .from('assignments')
    .select('id, region_id, title, due_at, created_by, created_at, assignment_date, subject, regions(name)')
    .order('assignment_date', { ascending: false, nullsFirst: false })
    .order('subject', { ascending: true })
    .order('created_at', { ascending: false });

  if (date) query = query.eq('assignment_date', date);
  if (!ctx.regionScope.isSuperAdmin) {
    const regionIds = ctx.regionScope.regionIds ?? [];
    if (regionIds.length === 0) return jsonResponse([]);
    query = query.in('region_id', regionIds);
  }

  const { data, error } = await query;
  if (error) throw new HttpError(500, '读取作业列表失败');
  return jsonResponse(data ?? []);
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await requireStaff(env, request);
  throw new HttpError(405, '作业科目记录由点名终端按当天科目清单自动生成');
};
