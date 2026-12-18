/**
 * GET/PUT /api/terminal/today —— 读取或保存当天按科目拆分的完整名单快照
 */
import { HttpError, jsonResponse, readJson } from '../../lib/http';
import { requireTerminal } from '../../lib/auth';
import { createAdminClient } from '../../lib/supabase';
import { collectMissingSubjects } from '../../lib/dailyRollCall';
import { getSchoolDate, getSchoolDayEnd, normalizeSubjectName, subjectKey } from '../../lib/schoolDate';
import type { Env } from '../../lib/types';

interface MissingStudentInput {
  student_id: string;
  subjects: string[];
}

interface TodayBody {
  date?: unknown;
  subjects?: unknown;
  missing_by_student?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireTerminal(env, request);
  const admin = createAdminClient(env);
  const date = getSchoolDate();

  const { data: assignments, error: assignmentError } = await admin
    .from('assignments')
    .select('id, subject')
    .eq('region_id', ctx.terminalRegionId)
    .eq('assignment_date', date)
    .not('subject', 'is', null)
    .order('subject', { ascending: true });
  if (assignmentError) throw new HttpError(500, '读取今日科目记录失败');

  const subjectAssignments = (assignments ?? []).flatMap((assignment) =>
    assignment.subject === null ? [] : [{ id: assignment.id, subject: assignment.subject }],
  );
  const assignmentIds = subjectAssignments.map(({ id }) => id);
  const existingResult = assignmentIds.length
    ? await admin
        .from('assignment_submissions')
        .select('assignment_id, student_id, status')
        .in('assignment_id', assignmentIds)
    : { data: [], error: null };
  if (existingResult.error) throw new HttpError(500, '读取今日点名快照失败');
  const missingByStudent = collectMissingSubjects(subjectAssignments, existingResult.data ?? []);

  const { data: students, error: studentError } = await admin
    .from('students')
    .select('id, name, student_no')
    .eq('role', 'student')
    .eq('region_id', ctx.terminalRegionId)
    .order('name', { ascending: true });
  if (studentError) throw new HttpError(500, '读取应交学生名单失败');

  return jsonResponse({
    date,
    subjects: subjectAssignments.map(({ subject }) => subject),
    students: (students ?? []).map((student) => ({
      ...student,
      missing_subjects: [...(missingByStudent.get(student.id) ?? [])],
    })),
  });
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  const ctx = await requireTerminal(env, request);
  const body = await readJson<TodayBody>(request);
  const date = getSchoolDate();
  if (body.date !== date) {
    throw new HttpError(409, '日期已变更，请刷新后重新点名');
  }
  if (
    !Array.isArray(body.subjects) ||
    body.subjects.length === 0 ||
    body.subjects.length > 30 ||
    !body.subjects.every((subject: unknown) => typeof subject === 'string')
  ) {
    throw new HttpError(400, '请先添加 1 至 30 个今日科目');
  }
  if (!Array.isArray(body.missing_by_student)) {
    throw new HttpError(400, '未交科目名单格式不正确');
  }

  const rawSubjects: unknown[] = body.subjects;
  const subjects = rawSubjects.map((subject) => {
    if (typeof subject !== 'string') throw new HttpError(400, '科目名称格式不正确');
    return normalizeSubjectName(subject);
  });
  if (subjects.some((subject) => !subject || subject.length > 40)) {
    throw new HttpError(400, '科目名称不能为空且不能超过 40 个字符');
  }
  const subjectKeys = subjects.map(subjectKey);
  if (new Set(subjectKeys).size !== subjects.length) {
    throw new HttpError(400, '今日科目名称不能重复');
  }
  const subjectNameByKey = new Map(subjects.map((subject) => [subjectKey(subject), subject]));
  const missingInputs: MissingStudentInput[] = [];
  const seenStudentIds = new Set<string>();

  const rawMissingByStudent: unknown[] = body.missing_by_student;
  for (const item of rawMissingByStudent) {
    if (
      !isRecord(item) ||
      typeof item.student_id !== 'string' ||
      !Array.isArray(item.subjects) ||
      item.subjects.length === 0 ||
      !item.subjects.every((subject: unknown) => typeof subject === 'string')
    ) {
      throw new HttpError(400, '每位未交学生至少要选择一门科目');
    }

    if (seenStudentIds.has(item.student_id)) {
      throw new HttpError(400, '未交学生名单中存在重复记录');
    }
    seenStudentIds.add(item.student_id);

    const studentSubjects = item.subjects.map((subject: unknown) => {
      if (typeof subject !== 'string') throw new HttpError(400, '科目名称格式不正确');
      const normalized = normalizeSubjectName(subject);
      const canonical = subjectNameByKey.get(subjectKey(normalized));
      if (!canonical) throw new HttpError(400, '未交名单包含不在今日科目清单中的科目');
      return canonical;
    });
    if (new Set(studentSubjects.map(subjectKey)).size !== studentSubjects.length) {
      throw new HttpError(400, '同一学生的未交科目不能重复');
    }
    missingInputs.push({ student_id: item.student_id, subjects: studentSubjects });
  }

  const admin = createAdminClient(env);
  const { data: students, error: studentError } = await admin
    .from('students')
    .select('id, name, student_no')
    .eq('role', 'student')
    .eq('region_id', ctx.terminalRegionId);
  if (studentError) throw new HttpError(500, '读取应交学生名单失败');
  const roster = students ?? [];
  const rosterIds = new Set(roster.map((student) => student.id));
  if (missingInputs.some((item) => !rosterIds.has(item.student_id))) {
    throw new HttpError(400, '未交名单包含不属于当前区域的学生');
  }
  if (roster.length === 0) throw new HttpError(400, '当前区域没有学生，无法保存点名快照');

  const recordedAt = new Date().toISOString();
  const { data: assignments, error: assignmentError } = await admin
    .from('assignments')
    .upsert(
      subjects.map((subject) => ({
        region_id: ctx.terminalRegionId,
        assignment_date: date,
        subject,
        title: subject,
        due_at: getSchoolDayEnd(date),
        created_by: ctx.userId,
      })),
      { onConflict: 'region_id,assignment_date,subject' },
    )
    .select('id, subject');
  if (assignmentError) throw new HttpError(500, '建立今日科目记录失败');

  const assignmentIdBySubject = new Map(
    (assignments ?? [])
      .filter((assignment) => assignment.subject !== null)
      .map((assignment) => [assignment.subject as string, assignment.id]),
  );
  if (assignmentIdBySubject.size !== subjects.length) {
    throw new HttpError(500, '今日科目记录不完整，请刷新后重试');
  }

  const missingSubjectsByStudent = new Map(
    missingInputs.map((item) => [item.student_id, new Set(item.subjects.map(subjectKey))]),
  );
  const rows = subjects.flatMap((subject) => {
    const assignmentId = assignmentIdBySubject.get(subject);
    if (!assignmentId) throw new HttpError(500, '今日科目记录缺失，请重试');
    return roster.map((student) => ({
      assignment_id: assignmentId,
      student_id: student.id,
      student_name: student.name,
      student_no: student.student_no,
      status: missingSubjectsByStudent.get(student.id)?.has(subjectKey(subject)) ? 'missing' : 'submitted',
      recorded_by: ctx.userId,
      recorded_at: recordedAt,
    }));
  });

  const { error: submissionError } = await admin
    .from('assignment_submissions')
    .upsert(rows, { onConflict: 'assignment_id,student_id' });
  if (submissionError) throw new HttpError(500, '保存今日点名快照失败');

  return jsonResponse({
    saved: true,
    date,
    subject_count: subjects.length,
    expected_per_subject: roster.length,
    missing_count: missingInputs.reduce((count, item) => count + item.subjects.length, 0),
  });
};
