/**
 * GET /api/terminal/assignments/:id/roster —— 作业区域的应交学生名单
 */
import { HttpError, jsonResponse } from '../../../../lib/http';
import { requireTerminal } from '../../../../lib/auth';
import { createAdminClient } from '../../../../lib/supabase';
import type { Env } from '../../../../lib/types';

export const onRequestGet: PagesFunction<Env, 'id'> = async ({ params, request, env }) => {
  const ctx = await requireTerminal(env, request);
  const assignmentId = String(params.id);
  const admin = createAdminClient(env);
  const { data: assignment, error: assignmentError } = await admin
    .from('assignments')
    .select('id, title, due_at, region_id')
    .eq('id', assignmentId)
    .maybeSingle();

  if (assignmentError) throw new HttpError(500, '读取作业失败');
  if (!assignment || assignment.region_id !== ctx.terminalRegionId) {
    throw new HttpError(404, '作业不存在或不属于当前终端区域');
  }

  const { data: students, error: studentError } = await admin
    .from('students')
    .select('id, name, student_no')
    .eq('role', 'student')
    .eq('region_id', assignment.region_id)
    .order('name', { ascending: true });
  if (studentError) throw new HttpError(500, '读取应交学生名单失败');

  const { data: existing, error: submissionError } = await admin
    .from('assignment_submissions')
    .select('student_id, status')
    .eq('assignment_id', assignmentId);
  if (submissionError) throw new HttpError(500, '读取现有点名记录失败');

  const statusByStudent = new Map((existing ?? []).map((row) => [row.student_id, row.status]));
  return jsonResponse({
    assignment: { id: assignment.id, title: assignment.title, due_at: assignment.due_at },
    students: (students ?? []).map((student) => ({
      ...student,
      missing: statusByStudent.get(student.id) === 'missing',
    })),
  });
};
