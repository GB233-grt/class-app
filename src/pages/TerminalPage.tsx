import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, ClipboardCheck, LogOut, Plus, RefreshCw, Users } from 'lucide-react';
import { terminalApi } from '../api';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState, ErrorNotice } from '../components/common/States';
import { Input } from '../components/common/Input';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../lib/utils';
import type { AssignmentRoster, DailyRollCall } from '../types';

type RollCallStudent = AssignmentRoster['students'][number];

function normalizeSubject(value: string): string {
  return value.normalize('NFC').trim();
}

function subjectKey(value: string): string {
  return normalizeSubject(value).toLocaleLowerCase('zh-CN');
}

export default function TerminalPage() {
  const { profile, logout } = useAuth();
  const [date, setDate] = useState('');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [assignments, setAssignments] = useState<DailyRollCall['assignments']>([]);
  const [selectedId, setSelectedId] = useState('');
  const [students, setStudents] = useState<RollCallStudent[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedAssignment = assignments.find((assignment) => assignment.id === selectedId) ?? null;
  const subjectAssignments = assignments.filter((assignment) => assignment.subject === selectedSubject);
  const visibleStudents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return students;
    return students.filter((student) =>
      `${student.name} ${student.student_no ?? ''}`.toLocaleLowerCase().includes(query),
    );
  }, [search, students]);
  const missingCount = students.filter((student) => student.missing).length;

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await terminalApi.today();
      setDate(result.date);
      setSubjects(result.subjects);
      setAssignments(result.assignments);
    } catch (err) {
      setError(getErrorMessage(err, '读取今日作业失败'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRoster = useCallback(async (assignmentId: string): Promise<boolean> => {
    setRosterLoading(true);
    setError(null);
    try {
      const result = await terminalApi.roster(assignmentId);
      setStudents(result.students);
      return true;
    } catch (err) {
      setStudents([]);
      setError(getErrorMessage(err, '读取作业应交名单失败'));
      return false;
    } finally {
      setRosterLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addSubject = () => {
    const subject = normalizeSubject(subjectInput);
    if (!subject) {
      setError('请先输入科目名称');
      return;
    }
    if (subject.length > 40) {
      setError('科目名称不能超过 40 个字符');
      return;
    }
    const existing = subjects.find((item) => subjectKey(item) === subjectKey(subject));
    if (existing) {
      setSelectedSubject(existing);
      setSubjectInput('');
      setError(null);
      return;
    }
    setSubjects((current) => [...current, subject]);
    setSelectedSubject(subject);
    setSubjectInput('');
    setError(null);
  };

  const toggleStudentMissing = (studentId: string, missing: boolean) => {
    setStudents((current) =>
      current.map((student) => (student.id === studentId ? { ...student, missing } : student)),
    );
    setSuccess(null);
  };

  const createAssignment = async () => {
    const subject = normalizeSubject(selectedSubject);
    const title = titleInput.trim();
    if (!subject) {
      setError('请先选择或添加科目');
      return;
    }
    if (!title) {
      setError('请填写作业内容');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const assignment = await terminalApi.createAssignment({ date, subject, title });
      setAssignments((current) => [...current.filter((item) => item.id !== assignment.id), assignment]);
      setSubjects((current) =>
        current.some((item) => subjectKey(item) === subjectKey(subject)) ? current : [...current, subject],
      );
      setSelectedSubject(subject);
      setSelectedId(assignment.id);
      setTitleInput('');
      if (await loadRoster(assignment.id)) setSuccess('作业条已添加，应交名单已保存。');
    } catch (err) {
      setError(getErrorMessage(err, '创建作业条失败'));
    } finally {
      setSubmitting(false);
    }
  };

  const selectAssignment = async (assignmentId: string) => {
    setSelectedId(assignmentId);
    setSearch('');
    setSuccess(null);
    await loadRoster(assignmentId);
  };

  const submit = async () => {
    if (!selectedId) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const result = await terminalApi.saveSubmissions(
        selectedId,
        students.filter((student) => student.missing).map((student) => student.id),
      );
      await refresh();
      await loadRoster(selectedId);
      setSuccess(`已提交，${result.missing} 人未交。`);
    } catch (err) {
      setError(getErrorMessage(err, '提交点名结果失败'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-ink-50 px-8 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex items-center justify-between rounded-xl bg-ink-950 px-6 py-5 text-white shadow-soft">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
              <BookOpen className="h-6 w-6 text-brand-300" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">课笺 · 今日</h1>
              <p className="mt-1 text-sm text-white/60">{profile?.name ?? '今日作业'}{date ? ` · ${date}` : ''}</p>
            </div>
          </div>
          <Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => void logout()}>
            <LogOut className="h-4 w-4" />
            退出登录
          </Button>
        </header>

        {error && <ErrorNotice message={error} onRetry={() => void refresh()} />}
        {success && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-4 text-lg font-semibold text-emerald-800">
            {success}
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          <div className="space-y-5">
            <Card className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-ink-900">添加作业条</h2>
                  <p className="mt-1 text-sm text-ink-500">每条作业独立点名</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => void refresh()} loading={loading}>
                  <RefreshCw className="h-4 w-4" />
                  刷新
                </Button>
              </div>

              {subjects.length > 0 && (
                <label className="block text-sm font-medium text-ink-700">
                  选择科目
                  <select
                    value={selectedSubject}
                    onChange={(event) => {
                      setSelectedSubject(event.target.value);
                      setSelectedId('');
                      setStudents([]);
                    }}
                    className="mt-1.5 h-11 w-full rounded-lg border border-ink-200 bg-white px-3 text-base text-ink-900"
                  >
                    <option value="">选择科目</option>
                    {subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
                  </select>
                </label>
              )}

              <div className="flex items-end gap-2">
                <Input
                  label="新增或切换科目"
                  placeholder="例如：数学"
                  value={subjectInput}
                  onChange={(event) => setSubjectInput(event.target.value)}
                  maxLength={40}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addSubject();
                    }
                  }}
                />
                <Button aria-label="添加科目" variant="outline" onClick={addSubject} disabled={loading || submitting}>
                  <Plus className="h-4 w-4" />
                  科目
                </Button>
              </div>

              <Input
                label="作业内容"
                placeholder="例如：完成练习册第 12 页"
                value={titleInput}
                onChange={(event) => setTitleInput(event.target.value)}
                maxLength={120}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    void createAssignment();
                  }
                }}
              />
              <Button className="w-full" onClick={() => void createAssignment()} loading={submitting} disabled={loading}>
                <Plus className="h-4 w-4" />
                添加并开始点名
              </Button>
            </Card>

            <Card className="p-5">
              <h2 className="mb-3 text-lg font-bold text-ink-900">今日作业条</h2>
              {!selectedSubject ? (
                <EmptyState icon={ClipboardCheck} title="选择或添加科目" description="添加作业内容后即可逐条点名。" />
              ) : subjectAssignments.length === 0 ? (
                <p className="rounded-lg border border-dashed border-ink-200 px-4 py-6 text-center text-sm text-ink-500">
                  {selectedSubject}今天还没有作业条。
                </p>
              ) : (
                <ul className="space-y-2">
                  {subjectAssignments.map((assignment) => (
                    <li key={assignment.id}>
                      <button
                        type="button"
                        onClick={() => void selectAssignment(assignment.id)}
                        className={`w-full rounded-lg border px-4 py-3 text-left ${
                          selectedId === assignment.id
                            ? 'border-brand-500 bg-brand-50'
                            : 'border-ink-100 bg-white hover:border-brand-300'
                        }`}
                      >
                        <span className="block font-medium text-ink-900">{assignment.title}</span>
                        <span className="mt-1 block text-sm text-ink-500">
                          应交 {assignment.expected_count} 人 · 未交 {assignment.missing_count} 人
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card className="min-h-[520px] p-6">
            {!selectedAssignment ? (
              <EmptyState icon={Users} title="选择一条作业" description="应交名单和逐条点名状态会显示在这里。" />
            ) : (
              <>
                <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-brand-700">{selectedAssignment.subject}</p>
                    <h2 className="mt-1 text-xl font-bold text-ink-900">{selectedAssignment.title}</h2>
                    <p className="mt-1 text-sm text-ink-500">每条作业各自保存应交名单与状态</p>
                  </div>
                  <span className="rounded-full bg-ink-100 px-3 py-1 text-sm text-ink-600">
                    应交 {students.length} 人 · 未交 {missingCount} 人
                  </span>
                </div>

                <div className="mb-4">
                  <Input
                    label="搜索学生"
                    placeholder="输入姓名或学号"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="max-w-lg"
                  />
                </div>

                {loading || rosterLoading ? (
                  <p role="status" className="py-12 text-center text-sm text-ink-500">正在读取应交名单…</p>
                ) : students.length === 0 ? (
                  <EmptyState icon={Users} title="该作业没有应交名单" />
                ) : (
                  <ul className="max-h-[55vh] overflow-y-auto rounded-lg border border-ink-100">
                    {visibleStudents.map((student) => (
                      <li key={student.id} className="border-b border-ink-100 px-5 py-4 last:border-b-0">
                        <label className="flex cursor-pointer items-center gap-4">
                          <input
                            type="checkbox"
                            checked={student.missing}
                            onChange={(event) => toggleStudentMissing(student.id, event.target.checked)}
                            className="h-6 w-6 accent-red-600"
                          />
                          <span className="truncate text-lg font-medium text-ink-900">{student.name}</span>
                          {student.student_no && <span className="text-sm text-ink-400">{student.student_no}</span>}
                          <span className={`ml-auto min-w-16 text-right text-sm font-semibold ${student.missing ? 'text-red-600' : 'text-emerald-700'}`}>
                            {student.missing ? '未交' : '已交'}
                          </span>
                        </label>
                      </li>
                    ))}
                    {visibleStudents.length === 0 && (
                      <li className="px-5 py-8 text-center text-sm text-ink-400">没有匹配的学生</li>
                    )}
                  </ul>
                )}

                <div className="mt-5 flex items-center justify-between gap-4">
                  <p className="text-sm text-ink-500">提交后，教师端可刷新查看这条作业的状态。</p>
                  <Button size="lg" onClick={() => void submit()} loading={submitting} disabled={loading || rosterLoading || students.length === 0}>
                    提交点名
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>
      </div>
    </main>
  );
}
