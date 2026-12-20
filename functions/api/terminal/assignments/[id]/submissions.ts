/**
 * PUT /api/terminal/assignments/:id/submissions —— 保存完整应交名单快照
 */
import { HttpError, jsonResponse, readJson } from '../../../../lib/http';
import { requireTerminal } from '../../../../lib/auth';
import { getSchoolDate } from '../../../../lib/schoolDate';
import { createAdminClient } from '../../../../lib/supabase';
import type { Env } from '../../../../lib/types';

interface SubmissionBody {
  missing_student_ids?: unknown;
}

export const onRequestPut: PagesFunction<Env, 'id'> = async ({ params, request, env }) => {
  const ctx = await requireTerminal(env, request);
  const body = await readJson<SubmissionBody>(request);
  if (
    !Array.isArray(body.missing_student_ids) ||
    !body.missing_student_ids.every((id) => typeof id === 'string')
  ) {
    throw new HttpError(400, '未交名单格式不正确');
  }

  const assignmentId = String(params.id);
  const admin = createAdminClient(env);
  const { data: assignment, error: assignmentError } = await admin
    .from('assignments')
    .select('id, region_id, due_at, assignment_date')
    .eq('id', assignmentId)
    .maybeSingle();
  if (assignmentError) throw new HttpError(500, '读取作业失败');
  if (
    !assignment ||
    assignment.region_id !== ctx.terminalRegionId ||
    assignment.assignment_date !== getSchoolDate()
  ) {
    throw new HttpError(404, '作业不存在或不属于当前终端区域');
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
    const { data: students, error: studentError } = await admin
      .from('students')
      .select('id, name, student_no')
      .eq('role', 'student')
      .eq('region_id', assignment.region_id);
    if (studentError) throw new HttpError(500, '读取应交学生名单失败');
    roster = students ?? [];
  }
  const rosterSet = new Set(roster.map((student) => student.id));
  const missingIds = [...new Set(body.missing_student_ids)];
  if (missingIds.some((id) => !rosterSet.has(id))) {
    throw new HttpError(400, '未交名单包含不属于当前作业区域的学生');
  }

  const recordedAt = new Date().toISOString();
  const isLate = Date.parse(recordedAt) > Date.parse(assignment.due_at);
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
    if (error) throw new HttpError(500, '保存作业点名结果失败');
  }

  return jsonResponse({ submitted: true, expected: rows.length, missing: missingIds.length });
};
