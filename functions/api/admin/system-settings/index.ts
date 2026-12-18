/**
 * GET/POST /api/admin/system-settings —— 系统级配置管理
 *   GET  → 全部配置列表（仅管理员）
 *   POST → 更新白名单配置（个人资料仅管理员；排行榜设置对教职工开放）
 */
import { HttpError, jsonResponse, readJson, requireString, translateDbError } from '../../../lib/http';
import { requireAdmin, requireAuth } from '../../../lib/auth';
import { createAdminClient } from '../../../lib/supabase';
import type { Env } from '../../../lib/types';

/** 允许通过接口修改的配置键（白名单，防止任意写入） */
const ALLOWED_KEYS = [
  'allow_profile_edit',
  'leaderboard_enabled',
  'terminal_device_limit',
] as const;

interface SettingsBody {
  key: string;
  value: Record<string, unknown>;
  description?: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  await requireAdmin(env, request);
  const { data, error } = await createAdminClient(env)
    .from('system_settings')
    .select('key, value, description, created_at, updated_at')
    .order('key');

  if (error) {
    throw new HttpError(500, translateDbError(error.message));
  }
  return jsonResponse(
    (data ?? []).map((item) => ({
      key: item.key,
      value: parseValue(item.value),
      description: item.description,
      created_at: item.created_at,
      updated_at: item.updated_at,
    })),
  );
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const auth = await requireAuth(env, request);
  const body = await readJson<SettingsBody>(request);

  requireString(body.key, '配置键名');
  if (!ALLOWED_KEYS.includes(body.key as (typeof ALLOWED_KEYS)[number])) {
    throw new HttpError(400, '不支持的配置项');
  }
  if (typeof body.value !== 'object' || body.value === null || Array.isArray(body.value)) {
    throw new HttpError(400, '配置值格式不正确');
  }
  if (body.key === 'terminal_device_limit') {
    if (!auth.isSuperAdmin) throw new HttpError(403, '只有超级管理员可以修改终端设备上限');
    if (body.value.max_devices !== 1 && body.value.max_devices !== 2) {
      throw new HttpError(400, '终端设备上限只能设为 1 或 2');
    }
  } else if (typeof body.value.enabled !== 'boolean') {
    throw new HttpError(400, '配置值格式不正确');
  }
  if (body.key === 'leaderboard_enabled' ? !auth.isStaff : body.key !== 'terminal_device_limit' && !auth.isAdmin) {
    throw new HttpError(403, '没有权限修改该配置');
  }

  const client = createAdminClient(env);
  const { error } = await client.from('system_settings').upsert(
    {
      key: body.key,
      value: JSON.stringify(body.value),
      description: body.description ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  );

  if (error) {
    throw new HttpError(500, translateDbError(error.message));
  }

  const { data, error: readError } = await client
    .from('system_settings')
    .select('key, value, description, created_at, updated_at')
    .eq('key', body.key)
    .maybeSingle();

  if (readError || !data) {
    throw new HttpError(500, translateDbError(readError?.message ?? '保存后读取配置失败'));
  }
  return jsonResponse({
    key: data.key,
    value: parseValue(data.value),
    description: data.description,
    created_at: data.created_at,
    updated_at: data.updated_at,
  });
};

/** 安全解析 JSON 字符串配置值 */
function parseValue(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'string') return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
