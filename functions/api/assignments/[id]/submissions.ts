/** PUT /api/assignments/:id/submissions —— 教职工修正作业条的提交状态 */
import { HttpError, jsonResponse, readJson } from '../../../lib/http';
import { requireStaff } from '../../../lib/auth';
import { assertRegionAllowed } from '../../../lib/rbac';
import { createAdminClient } from '../../../lib/supabase';
import type { Env } from '../../../lib/types';

interface UpdateSubmissionsBody {
  missing_student_ids?: unknown;
}

export const onRequestPut: PagesFunction<Env, 'id'> = async ({ params, request, env }) => {
  const ctx = await requireStaff(env, request);
  const assignmentId = String(params.id);
  const admin = createAdminClient(env);
  const { data: assignment, error: assignmentError } = await admin
    .from('assignments')
    .select('id, region_id, due_at')
    .eq('id', assignmentId)
    .maybeSingle();
  if (assignmentError) throw new HttpError(500, '读取作业失败');
  if (!assignment) throw new HttpError(404, '作业不存在');
  assertRegionAllowed(ctx.regionScope, assignment.region_id);

  const body = await readJson<UpdateSubmissionsBody>(request);
  if (
    !Array.isArray(body.missing_student_ids) ||
    !body.missing_student_ids.every((id) => typeof id === 'string')
  ) {
    throw new HttpError(400, '未交名单格式不正确');
  }

  const { data: snapshot, error: snapshotError } = await admin
    .from('assignment_submissions')
    .select('student_id, student_name, student_no')
    .eq('assignment_id', assignmentId);
  if (snapshotError) throw new HttpError(500, '读取作业应交名单快照失败');

  let roster = (snapshot ?? [])
    .filter((student) => student.student_id !== null)
    .map((student) => ({
      id: student.student_id as string,
      name: student.student_name,
      student_no: student.student_no,
    }));
  if (roster.length === 0) {
    const { data: currentStudents, error: rosterError } = await admin
      .from('students')
      .select('id, name, student_no')
      .eq('role', 'student')
      .eq('region_id', assignment.region_id);
    if (rosterError) throw new HttpError(500, '读取作业应交名单失败');
    roster = currentStudents ?? [];
  }

  const missingIds = [...new Set(body.missing_student_ids)];
  const rosterIds = new Set(roster.map((student) => student.id));
  if (missingIds.some((id) => !rosterIds.has(id))) {
    throw new HttpError(400, '未交名单包含不属于该作业应交快照的学生');
  }

  const now = new Date();
  const recordedAt = now.toISOString();
  const isLate = now.getTime() > Date.parse(assignment.due_at);
  const missingSet = new Set(missingIds);
  const rows = roster.map((student) => ({
    assignment_id: assignmentId,
    student_id: student.id,
    student_name: student.name,
    student_no: student.student_no,
    status: missingSet.has(student.id) ? 'missing' : isLate ? 'late' : 'submitted',
    recorded_by: ctx.userId,
    recorded_at: recordedAt,
  }));
  if (rows.length > 0) {
    const { error } = await admin
      .from('assignment_submissions')
      .upsert(rows, { onConflict: 'assignment_id,student_id' });
    if (error) throw new HttpError(500, '保存作业提交状态失败');
  }

  return jsonResponse({
    updated: true,
    expected: rows.length,
    submitted: rows.length - missingIds.length,
    missing: missingIds.length,
  });
};
