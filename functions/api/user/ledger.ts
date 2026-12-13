/**
 * GET /api/user/ledger —— 读取当前登录用户的积分明细（只读、分页）
 */
import { HttpError, parsePagination, pagedResponse } from '../../lib/http';
import { requireAuth } from '../../lib/auth';
import { createUserClient } from '../../lib/supabase';
import type { Env, GrowthLedgerEntry } from '../../lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireAuth(env, request);
  const { limit, offset } = parsePagination(new URL(request.url));
  const { data, error } = await createUserClient(env, ctx.token)
    .from('points_ledger')
    .select('id, delta, balance_after, created_at')
    .eq('student_id', ctx.userId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .range(offset, offset + limit);

  if (error) {
    throw new HttpError(500, '获取积分明细失败');
  }

  const rows = (data ?? []) as GrowthLedgerEntry[];
  return pagedResponse<GrowthLedgerEntry>(rows.slice(0, limit), rows.length > limit);
};
