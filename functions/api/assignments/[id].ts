/**
 * GET /api/assignments/:id —— 授权区域内的应交快照与未交名单
 */
import { HttpError, jsonResponse } from '../../lib/http';
import { requireStaff } from '../../lib/auth';
import { assertRegionAllowed } from '../../lib/rbac';
import { createAdminClient } from '../../lib/supabase';
import type { Env } from '../../lib/types';

export const onRequestGet: PagesFunction<Env, 'id'> = async ({ params, request, env }) => {
  const ctx = await requireStaff(env, request);
  const assignmentId = String(params.id);
  const admin = createAdminClient(env);
  const { data: assignment, error: assignmentError } = await admin
    .from('assignments')
    .select('id, region_id, title, due_at, created_by, created_at, assignment_date, subject, regions(name)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (assignmentError) throw new HttpError(500, '读取作业失败');
  if (!assignment) throw new HttpError(404, '作业不存在');

  // Check authorization before querying any student or submission data.
  assertRegionAllowed(ctx.regionScope, assignment.region_id);

  const { data: submissions, error: submissionError } = await admin
    .from('assignment_submissions')
    .select('id, student_id, student_name, student_no, status, recorded_at')
    .eq('assignment_id', assignmentId);
  if (submissionError) throw new HttpError(500, '读取作业提交快照失败');

  const snapshot = submissions ?? [];
  const hasSnapshot = snapshot.length > 0;
  let expected = snapshot.length;
  let missingCount = snapshot.filter((item) => item.status === 'missing').length;
  let missing = snapshot
    .filter((item) => item.status === 'missing')
    .map((item) => ({
      id: item.student_id ?? item.id,
      name: item.student_name,
      student_no: item.student_no,
    }));

  if (!hasSnapshot) {
    const { data: students, error: studentError } = await admin
      .from('students')
      .select('id, name, student_no')
      .eq('role', 'student')
      .eq('region_id', assignment.region_id)
      .order('name', { ascending: true });
    if (studentError) throw new HttpError(500, '读取作业学生名单失败');

    expected = (students ?? []).length;
    missingCount = expected;
    missing = (students ?? []).map(({ id, name, student_no }) => ({ id, name, student_no }));
  }

  const submitted = expected - missingCount;

  return jsonResponse({
    assignment,
    expected,
    submitted,
    missing: missingCount,
    completion_rate: expected === 0 ? 0 : Math.round((submitted / expected) * 100),
    missing_students: missing.map(({ id, name, student_no }) => ({ id, name, student_no })),
  });
};
