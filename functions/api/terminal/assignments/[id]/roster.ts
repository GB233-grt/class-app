/**
 * GET /api/terminal/assignments/:id/roster —— 作业区域的应交学生名单
 */
import { HttpError, jsonResponse } from '../../../../lib/http';
import { requireTerminal } from '../../../../lib/auth';
import { getSchoolDate } from '../../../../lib/schoolDate';
import { createAdminClient } from '../../../../lib/supabase';
import type { Env } from '../../../../lib/types';

export const onRequestGet: PagesFunction<Env, 'id'> = async ({ params, request, env }) => {
  const ctx = await requireTerminal(env, request);
  const assignmentId = String(params.id);
  const admin = createAdminClient(env);
  const { data: assignment, error: assignmentError } = await admin
    .from('assignments')
    .select('id, title, subject, due_at, region_id, assignment_date')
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
    .select('student_id, student_name, student_no, status')
    .eq('assignment_id', assignmentId)
    .order('student_name', { ascending: true });
  if (snapshotError) throw new HttpError(500, '读取作业应交名单快照失败');

  if ((snapshot ?? []).length > 0) {
    return jsonResponse({
      assignment: {
        id: assignment.id,
        title: assignment.title,
        subject: assignment.subject,
        due_at: assignment.due_at,
      },
      students: (snapshot ?? [])
        .filter((student) => student.student_id !== null)
        .map((student) => ({
          id: student.student_id as string,
          name: student.student_name,
          student_no: student.student_no,
          missing: student.status === 'missing',
        })),
    });
  }

  const { data: students, error: studentError } = await admin
    .from('students')
    .select('id, name, student_no')
    .eq('role', 'student')
    .eq('region_id', assignment.region_id)
    .order('name', { ascending: true });
  if (studentError) throw new HttpError(500, '读取应交学生名单失败');

  return jsonResponse({
    assignment: {
      id: assignment.id,
      title: assignment.title,
      subject: assignment.subject,
      due_at: assignment.due_at,
    },
    students: (students ?? []).map((student) => ({
      ...student,
      missing: false,
    })),
  });
};
