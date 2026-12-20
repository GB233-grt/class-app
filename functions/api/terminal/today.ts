/** GET /api/terminal/today —— 读取终端区域当天的作业条 */
import { HttpError, jsonResponse } from '../../lib/http';
import { requireTerminal } from '../../lib/auth';
import { createAdminClient } from '../../lib/supabase';
import { summarizeDailyAssignments } from '../../lib/dailyRollCall';
import { getSchoolDate } from '../../lib/schoolDate';
import type { Env } from '../../lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireTerminal(env, request);
  const admin = createAdminClient(env);
  const date = getSchoolDate();

  const { data: assignments, error: assignmentError } = await admin
    .from('assignments')
    .select('id, region_id, title, subject, due_at, created_at, assignment_date')
    .eq('region_id', ctx.terminalRegionId)
    .eq('assignment_date', date)
    .not('subject', 'is', null)
    .order('subject', { ascending: true });
  if (assignmentError) throw new HttpError(500, '读取今日作业条失败');

  const todaysAssignments = assignments ?? [];
  const assignmentIds = todaysAssignments.map(({ id }) => id);
  const existingResult = assignmentIds.length
    ? await admin
        .from('assignment_submissions')
        .select('assignment_id, status')
        .in('assignment_id', assignmentIds)
    : { data: [], error: null };
  if (existingResult.error) throw new HttpError(500, '读取作业状态失败');

  const { data: students, error: studentError } = await admin
    .from('students')
    .select('id, name, student_no')
    .eq('role', 'student')
    .eq('region_id', ctx.terminalRegionId)
    .order('name', { ascending: true });
  if (studentError) throw new HttpError(500, '读取应交学生名单失败');

  const snapshotCounts = summarizeDailyAssignments(todaysAssignments, existingResult.data ?? []);

  const subjectNames = [...new Set(todaysAssignments.flatMap((assignment) =>
    assignment.subject === null ? [] : [assignment.subject],
  ))];
  return jsonResponse({
    date,
    subjects: subjectNames,
    assignments: todaysAssignments.map((assignment) => {
      const counts = snapshotCounts.get(assignment.id);
      return {
        ...assignment,
        expected_count: counts?.expected || (students ?? []).length,
        missing_count: counts?.expected ? counts.missing : 0,
      };
    }),
  });
};
