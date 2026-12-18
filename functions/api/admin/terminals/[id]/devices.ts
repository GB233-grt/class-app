/**
 * DELETE /api/admin/terminals/:id/devices —— 清空终端设备登记
 */
import { HttpError, jsonResponse, requireString } from '../../../../lib/http';
import { requireSuperAdmin } from '../../../../lib/auth';
import { createAdminClient } from '../../../../lib/supabase';
import type { Env } from '../../../../lib/types';

export const onRequestDelete: PagesFunction<Env, 'id'> = async ({ params, request, env }) => {
  await requireSuperAdmin(env, request);
  const terminalId = requireString(String(params.id), '终端账号 ID', { max: 40 });
  const admin = createAdminClient(env);
  const { data: terminal, error: terminalError } = await admin
    .from('students')
    .select('id')
    .eq('id', terminalId)
    .eq('role', 'terminal')
    .maybeSingle();
  if (terminalError) throw new HttpError(500, '校验终端账号失败');
  if (!terminal) throw new HttpError(404, '终端账号不存在');

  const { error } = await admin.from('terminal_devices').delete().eq('terminal_id', terminalId);
  if (error) throw new HttpError(500, '解绑终端设备失败');
  return jsonResponse({ message: '终端设备记录已清空' });
};
