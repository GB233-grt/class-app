/** POST /api/terminal/assignments —— 创建当天作业条并保存完整应交名单快照 */
import { HttpError, jsonResponse, readJson } from '../../../lib/http';
import { requireTerminal } from '../../../lib/auth';
import { createDailyAssignmentWithSnapshot } from '../../../lib/dailyAssignments';
import { getSchoolDate, getSchoolDayEnd, normalizeSubjectName } from '../../../lib/schoolDate';
import { createAdminClient } from '../../../lib/supabase';
import type { Env } from '../../../lib/types';

interface CreateAssignmentBody {
  date?: unknown;
  subject?: unknown;
  title?: unknown;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireTerminal(env, request);
  const body = await readJson<CreateAssignmentBody>(request);
  const date = getSchoolDate();
  if (body.date !== date) throw new HttpError(409, '日期已变更，请刷新后重试');
  if (typeof body.subject !== 'string' || typeof body.title !== 'string') {
    throw new HttpError(400, '科目和作业内容不能为空');
  }

  const subject = normalizeSubjectName(body.subject);
  const title = body.title.trim();
  if (!subject || subject.length > 40) throw new HttpError(400, '科目名称不能为空且不能超过 40 个字符');
  if (!title || title.length > 120) throw new HttpError(400, '作业内容不能为空且不能超过 120 个字符');

  const { assignment, expected } = await createDailyAssignmentWithSnapshot(
    createAdminClient(env),
    {
      regionId: ctx.terminalRegionId,
      assignmentDate: date,
      subject,
      title,
      dueAt: getSchoolDayEnd(date),
      createdBy: ctx.userId,
    },
  );
  return jsonResponse({ ...assignment, expected_count: expected, missing_count: 0 }, 201);
};
