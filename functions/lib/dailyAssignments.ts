import { HttpError } from './http';
import { createAdminClient } from './supabase';

type AdminClient = ReturnType<typeof createAdminClient>;

interface CreateDailyAssignmentInput {
  regionId: string;
  assignmentDate: string;
  subject: string;
  title: string;
  dueAt: string;
  createdBy: string;
}

export async function createDailyAssignmentWithSnapshot(
  admin: AdminClient,
  input: CreateDailyAssignmentInput,
) {
  const { data: students, error: studentsError } = await admin
    .from('students')
    .select('id, name, student_no')
    .eq('role', 'student')
    .eq('region_id', input.regionId);
  if (studentsError) throw new HttpError(500, '读取作业应交名单失败');
  const roster = students ?? [];
  if (roster.length === 0) throw new HttpError(400, '该区域没有学生，无法创建作业条');

  const { data: assignment, error: assignmentError } = await admin
    .from('assignments')
    .insert({
      region_id: input.regionId,
      assignment_date: input.assignmentDate,
      subject: input.subject,
      title: input.title,
      due_at: input.dueAt,
      created_by: input.createdBy,
    })
    .select('id, region_id, title, due_at, created_by, created_at, assignment_date, subject')
    .single();
  if (assignmentError || !assignment) throw new HttpError(500, '创建作业条失败');

  const recordedAt = new Date().toISOString();
  const rows = roster.map((student) => ({
    assignment_id: assignment.id,
    student_id: student.id,
    student_name: student.name,
    student_no: student.student_no,
    status: 'submitted' as const,
    recorded_by: input.createdBy,
    recorded_at: recordedAt,
  }));
  const { error: snapshotError } = await admin.from('assignment_submissions').insert(rows);
  if (snapshotError) {
    const { error: cleanupError } = await admin.from('assignments').delete().eq('id', assignment.id);
    if (cleanupError) {
      throw new HttpError(500, '应交名单保存失败，且作业条清理失败，请联系管理员检查');
    }
    throw new HttpError(500, '创建作业应交名单快照失败');
  }

  return { assignment, expected: rows.length };
}
