/**
 * POST /api/terminal/device —— 登记当前终端设备
 */
import { HttpError, jsonResponse, readJson } from '../../lib/http';
import { requireTerminal } from '../../lib/auth';
import { createAdminClient } from '../../lib/supabase';
import type { Env } from '../../lib/types';

interface DeviceBody {
  device_id?: unknown;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireTerminal(env, request);
  const body = await readJson<DeviceBody>(request);
  if (typeof body.device_id !== 'string' || !UUID_PATTERN.test(body.device_id)) {
    throw new HttpError(400, '设备标识无效，请刷新页面后重试');
  }

  const { error } = await createAdminClient(env).rpc('register_terminal_device', {
    p_terminal_id: ctx.userId,
    p_device_id: body.device_id,
  });

  if (error?.message.includes('Terminal device limit reached')) {
    throw new HttpError(403, '终端设备数量已达到上限，请联系超级管理员解绑设备');
  }
  if (error) {
    throw new HttpError(500, '登记终端设备失败，请稍后重试');
  }

  return jsonResponse({ registered: true });
};
