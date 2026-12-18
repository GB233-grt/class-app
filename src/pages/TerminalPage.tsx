import { useCallback, useEffect, useMemo, useState } from 'react';
import { LogOut, RefreshCw, Tablet, Users } from 'lucide-react';
import { terminalApi } from '../api';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState, ErrorNotice } from '../components/common/States';
import { Input } from '../components/common/Input';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../lib/utils';
import type { Assignment } from '../types';

type TerminalAssignment = Pick<Assignment, 'id' | 'title' | 'due_at'>;
type RosterStudent = { id: string; name: string; student_no: string | null; missing: boolean };

export default function TerminalPage() {
  const { profile, logout } = useAuth();
  const [assignments, setAssignments] = useState<TerminalAssignment[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedAssignment = assignments.find((assignment) => assignment.id === selectedId);
  const visibleStudents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return students;
    return students.filter((student) =>
      `${student.name} ${student.student_no ?? ''}`.toLocaleLowerCase().includes(query),
    );
  }, [search, students]);

  const loadAssignments = useCallback(async () => {
    setError(null);
    setAssignments(await terminalApi.assignments());
  }, []);

  const loadRoster = useCallback(async (assignmentId: string) => {
    setRosterLoading(true);
    setError(null);
    try {
      const result = await terminalApi.roster(assignmentId);
      setStudents(result.students);
    } catch (err) {
      setStudents([]);
      setError(getErrorMessage(err, '读取应交学生名单失败'));
    } finally {
      setRosterLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await loadAssignments();
      if (selectedId) await loadRoster(selectedId);
    } catch (err) {
      setError(getErrorMessage(err, '读取作业列表失败'));
    } finally {
      setLoading(false);
    }
  }, [loadAssignments, loadRoster, selectedId]);

  useEffect(() => {
    let active = true;
    void terminalApi.assignments()
      .then((result) => {
        if (active) setAssignments(result);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err, '读取作业列表失败'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const chooseAssignment = async (assignmentId: string) => {
    setSelectedId(assignmentId);
    setSuccess(null);
    setSearch('');
    await loadRoster(assignmentId);
  };

  const toggleMissing = (studentId: string) => {
    setStudents((current) =>
      current.map((student) =>
        student.id === studentId ? { ...student, missing: !student.missing } : student,
      ),
    );
    setSuccess(null);
  };

  const submit = async () => {
    if (!selectedId) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const missingStudentIds = students.filter((student) => student.missing).map((student) => student.id);
      const result = await terminalApi.submit(selectedId, missingStudentIds);
      setSuccess(`已提交，${result.missing} 人未交`);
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
              <Tablet className="h-6 w-6 text-brand-300" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">课代表点名</h1>
              <p className="mt-1 text-sm text-white/60">{profile?.name ?? '点名终端'}</p>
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

        <div className="grid items-start gap-6 lg:grid-cols-[350px_minmax(0,1fr)]">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink-900">选择作业</h2>
              <Button variant="outline" size="sm" onClick={() => void refresh()} loading={loading}>
                <RefreshCw className="h-4 w-4" />
                刷新
              </Button>
            </div>
            {loading ? (
              <p role="status" className="py-8 text-center text-sm text-ink-500">正在读取作业…</p>
            ) : assignments.length === 0 ? (
              <EmptyState title="暂无未截止作业" description="当前区域没有可点名的作业。" />
            ) : (
              <ul className="space-y-2">
                {assignments.map((assignment) => (
                  <li key={assignment.id}>
                    <button
                      type="button"
                      onClick={() => void chooseAssignment(assignment.id)}
                      className={`w-full rounded-lg border px-4 py-3 text-left transition-colors ${
                        selectedId === assignment.id
                          ? 'border-brand-500 bg-brand-50'
                          : 'border-ink-100 bg-white hover:border-brand-300'
                      }`}
                    >
                      <span className="block font-semibold text-ink-900">{assignment.title}</span>
                      <span className="mt-1 block text-sm text-ink-500">
                        截止：{new Date(assignment.due_at).toLocaleString()}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="min-h-[520px] p-6">
            {!selectedAssignment ? (
              <EmptyState icon={Users} title="请选择一份作业" description="选中作业后会显示该区域的应交学生。" />
            ) : (
              <>
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-ink-900">{selectedAssignment.title}</h2>
                    <p className="mt-1 text-sm text-ink-500">点选未交学生；未选中的学生按已交记录。</p>
                  </div>
                  <span className="rounded-full bg-ink-100 px-3 py-1 text-sm text-ink-600">
                    应交 {students.length} 人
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

                {rosterLoading ? (
                  <p role="status" className="py-12 text-center text-sm text-ink-500">正在读取应交名单…</p>
                ) : students.length === 0 ? (
                  <EmptyState icon={Users} title="该区域暂无应交学生" />
                ) : (
                  <ul className="max-h-[55vh] overflow-y-auto rounded-lg border border-ink-100">
                    {visibleStudents.map((student) => (
                      <li key={student.id} className="border-b border-ink-100 last:border-b-0">
                        <label className="flex cursor-pointer items-center gap-4 px-5 py-4 hover:bg-ink-50">
                          <input
                            type="checkbox"
                            checked={student.missing}
                            onChange={() => toggleMissing(student.id)}
                            className="h-6 w-6 accent-red-600"
                          />
                          <span className="flex-1 text-lg font-medium text-ink-900">{student.name}</span>
                          {student.student_no && <span className="text-sm text-ink-400">{student.student_no}</span>}
                          <span className={`min-w-16 text-right text-sm font-semibold ${student.missing ? 'text-red-600' : 'text-emerald-700'}`}>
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
                  <p className="text-sm text-ink-500">
                    未交 {students.filter((student) => student.missing).length} 人
                  </p>
                  <Button size="lg" onClick={() => void submit()} loading={submitting} disabled={rosterLoading}>
                    提交点名结果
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
