/** GET /api/assignments/regions —— 返回当前教职工可用于补录的区域 */
import { HttpError, jsonResponse } from '../../lib/http';
import { requireStaff } from '../../lib/auth';
import { createAdminClient } from '../../lib/supabase';
import type { Env } from '../../lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireStaff(env, request);
  let query = createAdminClient(env).from('regions').select('id, name').order('name', { ascending: true });
  if (!ctx.regionScope.isSuperAdmin) {
    const regionIds = ctx.regionScope.regionIds ?? [];
    if (regionIds.length === 0) return jsonResponse([]);
    query = query.in('id', regionIds);
  }

  const { data: regions, error } = await query;
  if (error) throw new HttpError(500, '读取授权区域失败');
  const availableRegions = regions ?? [];
  if (availableRegions.length === 0) return jsonResponse([]);

  const { data: studentRegions, error: studentsError } = await createAdminClient(env)
    .from('students')
    .select('region_id')
    .eq('role', 'student')
    .in('region_id', availableRegions.map(({ id }) => id));
  if (studentsError) throw new HttpError(500, '读取区域应交名单状态失败');
  const populatedIds = new Set((studentRegions ?? []).flatMap(({ region_id }) => region_id ? [region_id] : []));
  return jsonResponse(availableRegions.filter(({ id }) => populatedIds.has(id)));
};
