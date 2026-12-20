/** Assignment detail, edit, and delete operations for authorized staff. */
import { HttpError, jsonResponse, readJson } from '../../lib/http';
import { requireStaff } from '../../lib/auth';
import { assertRegionAllowed } from '../../lib/rbac';
import { createAdminClient } from '../../lib/supabase';
import type { Env } from '../../lib/types';

async function getAuthorizedAssignment(assignmentId: string, env: Env, request: Request) {
  const ctx = await requireStaff(env, request);
  const admin = createAdminClient(env);
  const { data: assignment, error } = await admin
    .from('assignments')
    .select('id, region_id, title, due_at, created_by, created_at, assignment_date, subject, regions(name)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (error) throw new HttpError(500, '读取作业失败');
  if (!assignment) throw new HttpError(404, '作业不存在');
  assertRegionAllowed(ctx.regionScope, assignment.region_id);
  return { admin, assignment };
}

export const onRequestGet: PagesFunction<Env, 'id'> = async ({ params, request, env }) => {
  const assignmentId = String(params.id);
  const { admin, assignment } = await getAuthorizedAssignment(assignmentId, env, request);
  const { data: submissions, error } = await admin
    .from('assignment_submissions')
    .select('id, student_id, student_name, student_no, status, recorded_at')
    .eq('assignment_id', assignmentId)
    .order('student_name', { ascending: true });
  if (error) throw new HttpError(500, '读取作业提交快照失败');

  const snapshot = submissions ?? [];
  let expected = snapshot.length;
  let missingCount = snapshot.filter((item) => item.status === 'missing').length;
  let missing = snapshot
    .filter((item) => item.status === 'missing')
    .map((item) => ({
      id: item.student_id ?? item.id,
      name: item.student_name,
      student_no: item.student_no,
    }));
  let students: {
    id: string | null;
    name: string;
    student_no: string | null;
    status: string;
  }[] = snapshot.map((item) => ({
    id: item.student_id,
    name: item.student_name,
    student_no: item.student_no,
    status: item.status,
  }));

  if (snapshot.length === 0) {
    const { data: roster, error: rosterError } = await admin
      .from('students')
      .select('id, name, student_no')
      .eq('role', 'student')
      .eq('region_id', assignment.region_id)
      .order('name', { ascending: true });
    if (rosterError) throw new HttpError(500, '读取作业学生名单失败');

    const currentStudents = roster ?? [];
    expected = currentStudents.length;
    missingCount = expected;
    missing = currentStudents.map(({ id, name, student_no }) => ({ id, name, student_no }));
    students = currentStudents.map(({ id, name, student_no }) => ({
      id,
      name,
      student_no,
      status: 'missing',
    }));
  }

  const submitted = expected - missingCount;
  return jsonResponse({
    assignment,
    expected,
    submitted,
    missing: missingCount,
    completion_rate: expected === 0 ? 0 : Math.round((submitted / expected) * 100),
    missing_students: missing,
    students,
  });
};

interface UpdateAssignmentBody {
  title?: unknown;
  subject?: unknown;
}

export const onRequestPut: PagesFunction<Env, 'id'> = async ({ params, request, env }) => {
  const assignmentId = String(params.id);
  const { admin } = await getAuthorizedAssignment(assignmentId, env, request);
  const body = await readJson<UpdateAssignmentBody>(request);
  if (typeof body.title !== 'string' || typeof body.subject !== 'string') {
    throw new HttpError(400, '科目和作业内容不能为空');
  }

  const title = body.title.trim();
  const subject = body.subject.normalize('NFC').trim();
  if (!title || title.length > 120) throw new HttpError(400, '作业内容不能为空且不能超过 120 个字符');
  if (!subject || subject.length > 40) throw new HttpError(400, '科目名称不能为空且不能超过 40 个字符');

  const { data, error } = await admin
    .from('assignments')
    .update({ title, subject })
    .eq('id', assignmentId)
    .select('id, region_id, title, due_at, created_by, created_at, assignment_date, subject, regions(name)')
    .single();
  if (error) throw new HttpError(500, '更新作业条失败');
  return jsonResponse(data);
};

export const onRequestDelete: PagesFunction<Env, 'id'> = async ({ params, request, env }) => {
  const assignmentId = String(params.id);
  const { admin } = await getAuthorizedAssignment(assignmentId, env, request);
  const { error } = await admin.from('assignments').delete().eq('id', assignmentId);
  if (error) throw new HttpError(500, '删除作业条失败');
  return jsonResponse({ message: '作业条已删除' });
};
