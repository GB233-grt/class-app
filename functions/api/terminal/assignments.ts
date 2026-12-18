/**
 * GET /api/terminal/assignments —— 当前终端区域内未截止的作业
 */
import { HttpError, jsonResponse } from '../../lib/http';
import { requireTerminal } from '../../lib/auth';
import { createAdminClient } from '../../lib/supabase';
import type { Env } from '../../lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireTerminal(env, request);
  const { data, error } = await createAdminClient(env)
    .from('assignments')
    .select('id, title, due_at')
    .eq('region_id', ctx.terminalRegionId)
    .gt('due_at', new Date().toISOString())
    .order('due_at', { ascending: true });

  if (error) throw new HttpError(500, '读取当前区域作业失败');
  return jsonResponse(data ?? []);
};
