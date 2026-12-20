/** GET /api/assignments and POST /api/assignments */
import { HttpError, jsonResponse, readJson } from '../../lib/http';
import { requireStaff } from '../../lib/auth';
import { assertRegionAllowed } from '../../lib/rbac';
import { createDailyAssignmentWithSnapshot } from '../../lib/dailyAssignments';
import { getSchoolDayEnd } from '../../lib/schoolDate';
import { createAdminClient } from '../../lib/supabase';
import type { Env } from '../../lib/types';

function isDateOnly(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

interface CreateAssignmentBody {
  region_id?: unknown;
  assignment_date?: unknown;
  subject?: unknown;
  title?: unknown;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireStaff(env, request);
  const date = new URL(request.url).searchParams.get('date');
  if (date && !isDateOnly(date)) {
    throw new HttpError(400, '日期格式不正确');
  }

  let query = createAdminClient(env)
    .from('assignments')
    .select('id, region_id, title, due_at, created_by, created_at, assignment_date, subject, regions(name)')
    .order('assignment_date', { ascending: false, nullsFirst: false })
    .order('subject', { ascending: true })
    .order('created_at', { ascending: true });

  if (date) query = query.eq('assignment_date', date);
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
  const body = await readJson<CreateAssignmentBody>(request);
  if (typeof body.region_id !== 'string' || !body.region_id) {
    throw new HttpError(400, '请选择授权区域');
  }
  if (!isDateOnly(body.assignment_date)) throw new HttpError(400, '日期格式不正确');
  if (typeof body.subject !== 'string' || typeof body.title !== 'string') {
    throw new HttpError(400, '科目和作业内容不能为空');
  }
  const subject = body.subject.normalize('NFC').trim();
  const title = body.title.trim();
  if (!subject || subject.length > 40) throw new HttpError(400, '科目名称不能为空且不能超过 40 个字符');
  if (!title || title.length > 120) throw new HttpError(400, '作业内容不能为空且不能超过 120 个字符');

  assertRegionAllowed(ctx.regionScope, body.region_id);
  const result = await createDailyAssignmentWithSnapshot(createAdminClient(env), {
    regionId: body.region_id,
    assignmentDate: body.assignment_date,
    subject,
    title,
    dueAt: getSchoolDayEnd(body.assignment_date),
    createdBy: ctx.userId,
  });
  return jsonResponse(result.assignment, 201);
};
