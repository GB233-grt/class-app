import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, LogOut, Plus, RefreshCw, Users, X } from 'lucide-react';
import { terminalApi } from '../api';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState, ErrorNotice } from '../components/common/States';
import { Input } from '../components/common/Input';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../lib/utils';
import type { DailyRollCall } from '../types';

type RollCallStudent = DailyRollCall['students'][number] & { markedMissing: boolean };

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
  const [savedSubjects, setSavedSubjects] = useState<string[]>([]);
  const [subjectInput, setSubjectInput] = useState('');
  const [students, setStudents] = useState<RollCallStudent[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return students;
    return students.filter((student) =>
      `${student.name} ${student.student_no ?? ''}`.toLocaleLowerCase().includes(query),
    );
  }, [search, students]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const result: DailyRollCall = await terminalApi.today();
      setDate(result.date);
      setSubjects(result.subjects);
      setSavedSubjects(result.subjects);
      setStudents(
        result.students.map((student) => ({
          ...student,
          markedMissing: student.missing_subjects.length > 0,
        })),
      );
    } catch (err) {
      setError(getErrorMessage(err, '读取今日名单失败'));
    } finally {
      setLoading(false);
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
    if (subjects.some((item) => subjectKey(item) === subjectKey(subject))) {
      setError('今天已经添加过这个科目');
      return;
    }
    if (subjects.length >= 30) {
      setError('当天最多添加 30 个科目');
      return;
    }
    setSubjects((current) => [...current, subject]);
    setSubjectInput('');
    setError(null);
    setSuccess(null);
  };

  const removeSubject = (subject: string) => {
    if (savedSubjects.some((item) => subjectKey(item) === subjectKey(subject))) return;
    setSubjects((current) => current.filter((item) => subjectKey(item) !== subjectKey(subject)));
    setStudents((current) =>
      current.map((student) => ({
        ...student,
        missing_subjects: student.missing_subjects.filter((item) => subjectKey(item) !== subjectKey(subject)),
      })),
    );
    setSuccess(null);
  };

  const toggleStudentMissing = (studentId: string, markedMissing: boolean) => {
    setStudents((current) =>
      current.map((student) =>
        student.id === studentId
          ? {
              ...student,
              markedMissing,
              missing_subjects: markedMissing ? student.missing_subjects : [],
            }
          : student,
      ),
    );
    setSuccess(null);
  };

  const toggleStudentSubject = (studentId: string, subject: string) => {
    setStudents((current) =>
      current.map((student) => {
        if (student.id !== studentId) return student;
        const alreadySelected = student.missing_subjects.some((item) => subjectKey(item) === subjectKey(subject));
        const missingSubjects = alreadySelected
          ? student.missing_subjects.filter((item) => subjectKey(item) !== subjectKey(subject))
          : [...student.missing_subjects, subject];
        return { ...student, markedMissing: true, missing_subjects: missingSubjects };
      }),
    );
    setSuccess(null);
  };

  const submit = async () => {
    if (!date) return;
    if (subjects.length === 0) {
      setError('请先添加今天的科目');
      return;
    }
    if (students.some((student) => student.markedMissing && student.missing_subjects.length === 0)) {
      setError('已标记未交的学生，请至少勾选一门科目');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const result = await terminalApi.saveToday({
        date,
        subjects,
        missing_by_student: students
          .filter((student) => student.missing_subjects.length > 0)
          .map(({ id, missing_subjects }) => ({ student_id: id, subjects: missing_subjects })),
      });
      await refresh();
      setSuccess(`今日科目已保存：${result.subject_count} 科，未交 ${result.missing_count} 人次`);
    } catch (err) {
      setError(getErrorMessage(err, '保存今日点名失败'));
    } finally {
      setSubmitting(false);
    }
  };

  const missingCount = students.reduce((count, student) => count + student.missing_subjects.length, 0);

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
              <p className="mt-1 text-sm text-white/60">
                {profile?.name ?? '今日作业'}{date ? ` · ${date}` : ''}
              </p>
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
          <Card className="space-y-5 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-ink-900">今日科目</h2>
                <p className="mt-1 text-sm text-ink-500">按北京时间自动记录当天</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void refresh()} loading={loading}>
                <RefreshCw className="h-4 w-4" />
                刷新
              </Button>
            </div>

            <div className="flex items-end gap-2">
              <Input
                label="添加科目"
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
              <Button aria-label="添加科目" onClick={addSubject} disabled={loading || submitting}>
                <Plus className="h-4 w-4" />
                添加
              </Button>
            </div>

            {subjects.length === 0 ? (
              <p className="rounded-lg border border-dashed border-ink-200 px-4 py-6 text-center text-sm text-ink-500">
                添加今天要记录的科目，再为未交学生选择科目。
              </p>
            ) : (
              <ul className="space-y-2">
                {subjects.map((subject) => {
                  const isSaved = savedSubjects.some((item) => subjectKey(item) === subjectKey(subject));
                  return (
                    <li key={subject} className="flex items-center justify-between rounded-lg bg-brand-50 px-4 py-3">
                      <span className="font-medium text-ink-900">{subject}</span>
                      {isSaved ? (
                        <span className="text-xs text-ink-500">已保存</span>
                      ) : (
                        <button
                          type="button"
                          aria-label={`移除${subject}`}
                          onClick={() => removeSubject(subject)}
                          className="rounded p-1 text-ink-400 hover:bg-white hover:text-red-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="min-h-[520px] p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-ink-900">今日名单</h2>
                <p className="mt-1 text-sm text-ink-500">点选未交，再勾选对应科目；未选中的科目按已交记录。</p>
              </div>
              <span className="rounded-full bg-ink-100 px-3 py-1 text-sm text-ink-600">
                应交 {students.length} 人 · 未交 {missingCount} 人次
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

            {loading ? (
              <p role="status" className="py-12 text-center text-sm text-ink-500">正在读取今日名单…</p>
            ) : students.length === 0 ? (
              <EmptyState icon={Users} title="该区域暂无学生" />
            ) : (
              <ul className="max-h-[55vh] overflow-y-auto rounded-lg border border-ink-100">
                {visibleStudents.map((student) => (
                  <li key={student.id} className="border-b border-ink-100 px-5 py-4 last:border-b-0">
                    <div className="flex items-center gap-4">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-4">
                        <input
                          type="checkbox"
                          checked={student.markedMissing}
                          onChange={(event) => toggleStudentMissing(student.id, event.target.checked)}
                          className="h-6 w-6 accent-red-600"
                        />
                        <span className="truncate text-lg font-medium text-ink-900">{student.name}</span>
                        {student.student_no && <span className="text-sm text-ink-400">{student.student_no}</span>}
                      </label>
                      <span className={`min-w-16 text-right text-sm font-semibold ${student.markedMissing ? 'text-red-600' : 'text-emerald-700'}`}>
                        {student.markedMissing ? '未交' : '已交'}
                      </span>
                    </div>
                    {student.markedMissing && (
                      <div className="ml-10 mt-3 flex flex-wrap gap-x-5 gap-y-2">
                        {subjects.length === 0 ? (
                          <span className="text-sm text-amber-700">请先添加今日科目</span>
                        ) : (
                          subjects.map((subject) => (
                            <label key={subject} className="flex cursor-pointer items-center gap-2 text-sm text-ink-700">
                              <input
                                type="checkbox"
                                checked={student.missing_subjects.some((item) => subjectKey(item) === subjectKey(subject))}
                                onChange={() => toggleStudentSubject(student.id, subject)}
                                className="h-4 w-4 accent-red-600"
                              />
                              {subject}
                            </label>
                          ))
                        )}
                      </div>
                    )}
                  </li>
                ))}
                {visibleStudents.length === 0 && (
                  <li className="px-5 py-8 text-center text-sm text-ink-400">没有匹配的学生</li>
                )}
              </ul>
            )}

            <div className="mt-5 flex items-center justify-between gap-4">
              <p className="text-sm text-ink-500">每个科目都会保存一份完整的今日名单。</p>
              <Button
                size="lg"
                onClick={() => void submit()}
                loading={submitting}
                disabled={loading || students.length === 0 || subjects.length === 0}
              >
                保存今日记录
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}
