import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, RefreshCw } from 'lucide-react';
import { assignmentsApi } from '../../../api';
import { Button } from '../../common/Button';
import { Card } from '../../common/Card';
import { Input } from '../../common/Input';
import { EmptyState, ErrorNotice } from '../../common/States';
import { getSchoolDate } from '../../../lib/schoolDate';
import { getErrorMessage } from '../../../lib/utils';
import type { Assignment, AssignmentDetail } from '../../../types';

export function AssignmentsPanel() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [date, setDate] = useState(getSchoolDate);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<AssignmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    const result = await assignmentsApi.list(date);
    setAssignments(result);
    return result;
  }, [date]);

  const loadDetail = useCallback(async (assignmentId: string) => {
    setDetailLoading(true);
    try {
      setDetail(await assignmentsApi.detail(assignmentId));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await loadAssignments();
      if (selectedId) await loadDetail(selectedId);
      setNotice('作业数据已刷新');
    } catch (err) {
      setError(getErrorMessage(err, '刷新作业数据失败'));
    } finally {
      setLoading(false);
    }
  }, [loadAssignments, loadDetail, selectedId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setSelectedId('');
    setDetail(null);
    assignmentsApi
      .list(date)
      .then((assignmentList) => {
        if (active) setAssignments(assignmentList);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err, '读取作业数据失败'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date]);

  const selectAssignment = async (assignmentId: string) => {
    setSelectedId(assignmentId);
    setDetail(null);
    setError(null);
    setNotice(null);
    try {
      await loadDetail(assignmentId);
    } catch (err) {
      setError(getErrorMessage(err, '读取科目详情失败'));
    }
  };

  return (
    <div className="animate-fade-up space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">作业情况</h2>
          <p className="mt-1 text-sm text-ink-500">按日期与科目分别记录；仅显示当前账号获授权区域内的数据。</p>
        </div>
        <div className="flex items-end gap-3">
          <Input label="记录日期" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <Button variant="outline" onClick={() => void refresh()} loading={loading}>
            <RefreshCw className="h-4 w-4" />
            手动刷新
          </Button>
        </div>
      </header>

      {error && <ErrorNotice message={error} onRetry={() => void refresh()} />}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-ink-900">科目记录</h3>
          {loading && assignments.length === 0 ? (
            <p role="status" className="py-8 text-center text-sm text-ink-500">正在读取记录…</p>
          ) : assignments.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="该日期还没有科目记录"
              description="终端提交当天科目清单后，记录会自动显示在这里。"
            />
          ) : (
            <ul className="space-y-2">
              {assignments.map((assignment) => {
                const subject = assignment.subject ?? assignment.title;
                return (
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
                      <span className="block font-medium text-ink-900">{subject}</span>
                      <span className="mt-1 block text-xs text-ink-500">
                        {assignment.regions?.name ?? '授权区域'}
                        {assignment.assignment_date ? ` · ${assignment.assignment_date}` : ''}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="min-h-72 p-5">
          {!selectedId ? (
            <EmptyState icon={ClipboardCheck} title="选择一门科目" description="已交、应交、未交人数与名单会显示在这里。" />
          ) : detailLoading || !detail ? (
            <p role="status" className="py-12 text-center text-sm text-ink-500">正在读取科目详情…</p>
          ) : (
            <div>
              <div className="mb-5">
                <h3 className="text-xl font-bold text-ink-900">{detail.assignment.subject ?? detail.assignment.title}</h3>
                <p className="mt-1 text-sm text-ink-500">
                  {detail.assignment.regions?.name ?? '授权区域'}
                  {detail.assignment.assignment_date ? ` · ${detail.assignment.assignment_date}` : ''}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <div className="rounded-lg bg-ink-50 p-4">
                  <dt className="text-sm text-ink-500">已交</dt>
                  <dd className="mt-1 text-2xl font-bold text-emerald-700">{detail.submitted} 人</dd>
                </div>
                <div className="rounded-lg bg-ink-50 p-4">
                  <dt className="text-sm text-ink-500">应交</dt>
                  <dd className="mt-1 text-2xl font-bold text-ink-900">{detail.expected} 人</dd>
                </div>
                <div className="rounded-lg bg-ink-50 p-4">
                  <dt className="text-sm text-ink-500">未交</dt>
                  <dd className="mt-1 text-2xl font-bold text-red-700">{detail.missing} 人</dd>
                </div>
                <div className="rounded-lg bg-ink-50 p-4">
                  <dt className="text-sm text-ink-500">完成率</dt>
                  <dd className="mt-1 text-2xl font-bold text-ink-900">{detail.completion_rate}%</dd>
                </div>
              </dl>
              <section className="mt-6">
                <h4 className="mb-3 text-lg font-semibold text-ink-900">未交名单（{detail.missing_students.length} 人）</h4>
                {detail.missing_students.length === 0 ? (
                  <p className="rounded-lg bg-emerald-50 px-4 py-5 text-sm text-emerald-800">当前科目没有未交记录。</p>
                ) : (
                  <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {detail.missing_students.map((student) => (
                      <li key={student.id} className="rounded-lg border border-red-100 bg-red-50 px-4 py-3">
                        <span className="font-medium text-ink-900">{student.name}</span>
                        {student.student_no && <span className="ml-2 text-sm text-ink-500">{student.student_no}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
