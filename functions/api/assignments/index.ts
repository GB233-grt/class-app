/**
 * GET/POST /api/assignments —— 教职工授权区域内的作业
 */
import { HttpError, jsonResponse, readJson, requireString } from '../../lib/http';
import { requireStaff } from '../../lib/auth';
import { assertRegionAllowed } from '../../lib/rbac';
import { createAdminClient } from '../../lib/supabase';
import type { Env } from '../../lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireStaff(env, request);
  let query = createAdminClient(env)
    .from('assignments')
    .select('id, region_id, title, due_at, created_by, created_at, regions(name)')
    .order('due_at', { ascending: true });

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
  const ctx = await requireStaff(env, request);
  const body = await readJson<Record<string, unknown>>(request);
  const title = requireString(body.title, '作业名称', { max: 120 });
  const regionId = requireString(body.region_id, '所属区域', { max: 40 });
  const dueAt = requireString(body.due_at, '截止时间', { max: 50 });
  const dueDate = new Date(dueAt);
  if (Number.isNaN(dueDate.getTime())) throw new HttpError(400, '截止时间格式不正确');
  if (dueDate.getTime() <= Date.now()) throw new HttpError(400, '截止时间必须晚于当前时间');
  assertRegionAllowed(ctx.regionScope, regionId);

  const { data: region, error: regionError } = await createAdminClient(env)
    .from('regions')
    .select('id')
    .eq('id', regionId)
    .maybeSingle();
  if (regionError) throw new HttpError(500, '校验作业区域失败');
  if (!region) throw new HttpError(404, '区域不存在');

  const { data, error } = await createAdminClient(env)
    .from('assignments')
    .insert({
      title,
      region_id: regionId,
      due_at: dueDate.toISOString(),
      created_by: ctx.userId,
    })
    .select('id, region_id, title, due_at, created_by, created_at')
    .single();
  if (error) throw new HttpError(500, '创建作业失败');
  return jsonResponse(data, 201);
};
