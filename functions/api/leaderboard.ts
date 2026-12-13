/**
 * GET /api/leaderboard —— 学生积分排行榜
 * 按当前积分倒序返回前 50 名学生，仅释放公开字段（id、姓名、积分）：
 *   - id 供前端高亮"我自己"那一行
 *   - 不包含邮箱、学号等隐私字段
 *
 * 跨学生数据由数据库受限 RPC 返回；students 表的学生 RLS 不会被放宽。
 */
import { HttpError, jsonResponse } from '../lib/http';
import { requireAuth } from '../lib/auth';
import { createUserClient } from '../lib/supabase';
import { isLeaderboardEnabled } from '../lib/leaderboardSettings';
import type { Env } from '../lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const auth = await requireAuth(env, request);
  const enabled = await isLeaderboardEnabled(env);
  if (!enabled && !auth.isStaff) {
    throw new HttpError(403, '排行榜已关闭');
  }

  const { data, error } = await createUserClient(env, auth.token).rpc('get_student_leaderboard');

  if (error) {
    if (error.code === '42501') {
      throw new HttpError(403, '排行榜已关闭');
    }
    throw new HttpError(500, '获取排行榜失败');
  }
  const response = jsonResponse(data ?? []);
  response.headers.set('Cache-Control', 'no-store');
  return response;
};
