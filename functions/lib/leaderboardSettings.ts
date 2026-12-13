import { HttpError } from './http';
import { createAdminClient } from './supabase';
import type { Env } from './types';

export const LEADERBOARD_SETTING_KEY = 'leaderboard_enabled';

export async function isLeaderboardEnabled(env: Env): Promise<boolean> {
  const { data, error } = await createAdminClient(env)
    .from('system_settings')
    .select('value')
    .eq('key', LEADERBOARD_SETTING_KEY)
    .maybeSingle();

  if (error) {
    throw new HttpError(500, '读取排行榜设置失败');
  }
  if (!data) return false;

  let value: unknown;
  try {
    value = typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
  } catch {
    throw new HttpError(500, '排行榜设置格式错误');
  }
  if (typeof value !== 'object' || value === null || !('enabled' in value)) {
    return false;
  }
  return value.enabled === true;
}
