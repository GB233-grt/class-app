/**
 * GET/POST /api/admin/terminals —— 超级管理员终端账号管理
 */
import { HttpError, jsonResponse, readJson, requireString } from '../../../lib/http';
import { requireSuperAdmin } from '../../../lib/auth';
import { createAdminClient } from '../../../lib/supabase';
import type { Env } from '../../../lib/types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  await requireSuperAdmin(env, request);
  const admin = createAdminClient(env);
  const { data: accounts, error: accountError } = await admin
    .from('students')
    .select('id, name, email, created_at')
    .eq('role', 'terminal')
    .order('created_at', { ascending: true });

  if (accountError) throw new HttpError(500, '读取终端账号失败');

  const rows = accounts ?? [];
  const ids = rows.map((row) => row.id);
  const [{ data: memberships, error: membershipError }, { data: devices, error: deviceError }] =
    ids.length
      ? await Promise.all([
          admin
            .from('region_members')
            .select('user_id, region_id, regions(name)')
            .in('user_id', ids),
          admin
            .from('terminal_devices')
            .select('terminal_id, device_id, created_at, last_seen_at')
            .in('terminal_id', ids)
            .order('created_at', { ascending: true }),
        ])
      : [{ data: [], error: null }, { data: [], error: null }];
  if (membershipError) throw new HttpError(500, '读取终端区域授权失败');
  if (deviceError) throw new HttpError(500, '读取终端设备记录失败');

  return jsonResponse(
    rows.flatMap((row) => {
      const membership = (memberships ?? []).find((item) => item.user_id === row.id);
      if (!membership || (memberships ?? []).filter((item) => item.user_id === row.id).length !== 1) {
        return [];
      }
      const region = membership.regions as { name?: string } | null;
      return [{
        id: row.id,
        name: row.name,
        email: row.email,
        created_at: row.created_at,
        region_id: membership.region_id,
        region_name: region?.name ?? '区域未命名',
        devices: (devices ?? [])
          .filter((device) => device.terminal_id === row.id)
          .map(({ device_id, created_at, last_seen_at }) => ({ device_id, created_at, last_seen_at })),
      }];
    }),
  );
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await requireSuperAdmin(env, request);
  const body = await readJson<Record<string, unknown>>(request);
  const name = requireString(body.name, '终端名称', { max: 40 });
  const email = requireString(body.email, '邮箱', { max: 100 }).toLowerCase();
  const password = requireString(body.password, '初始密码', { max: 72 });
  const regionId = requireString(body.region_id, '所属区域', { max: 40 });
  if (!EMAIL_PATTERN.test(email)) throw new HttpError(400, '邮箱格式不正确');
  if (password.length < 6) throw new HttpError(400, '初始密码至少 6 位');

  const admin = createAdminClient(env);
  const { data: region, error: regionError } = await admin
    .from('regions')
    .select('id')
    .eq('id', regionId)
    .maybeSingle();
  if (regionError) throw new HttpError(500, '校验终端区域失败');
  if (!region) throw new HttpError(404, '区域不存在');

  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (authError || !authData.user) {
    if (authError?.message.includes('already')) throw new HttpError(409, '该邮箱已被注册');
    throw new HttpError(500, '创建终端登录账号失败');
  }

  const userId = authData.user.id;
  const { error: profileError } = await admin.from('students').insert({
    id: userId,
    name,
    student_no: null,
    email,
    role: 'terminal',
    points: 0,
    region_id: null,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(userId);
    if (profileError.code === '23505') throw new HttpError(409, '该邮箱已被注册');
    throw new HttpError(500, '创建终端资料失败');
  }

  const { error: membershipError } = await admin
    .from('region_members')
    .insert({ user_id: userId, region_id: regionId });
  if (membershipError) {
    await admin.from('students').delete().eq('id', userId);
    await admin.auth.admin.deleteUser(userId);
    throw new HttpError(500, '绑定终端区域失败');
  }

  return jsonResponse({ id: userId, name, email, region_id: regionId }, 201);
};
