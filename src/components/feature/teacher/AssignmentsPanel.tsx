import { useCallback, useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Plus, RefreshCw } from 'lucide-react';
import { assignmentsApi, adminApi } from '../../../api';
import { Button } from '../../common/Button';
import { Card } from '../../common/Card';
import { Input } from '../../common/Input';
import { Select } from '../../common/Select';
import { EmptyState, ErrorNotice } from '../../common/States';
import { getErrorMessage } from '../../../lib/utils';
import type { Assignment, AssignmentDetail, Region } from '../../../types';

export function AssignmentsPanel() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<AssignmentDetail | null>(null);
  const [title, setTitle] = useState('');
  const [regionId, setRegionId] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const regionById = useMemo(() => new Map(regions.map((region) => [region.id, region.name])), [regions]);

  const loadAssignments = useCallback(async () => {
    const result = await assignmentsApi.list();
    setAssignments(result);
    return result;
  }, []);

  const loadDetail = useCallback(async (assignmentId: string) => {
    setDetail(await assignmentsApi.detail(assignmentId));
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([
        loadAssignments(),
        adminApi.regions.list().then(setRegions),
      ]);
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
    void Promise.all([assignmentsApi.list(), adminApi.regions.list()])
      .then(([assignmentList, regionList]) => {
        if (!active) return;
        setAssignments(assignmentList);
        setRegions(regionList);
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
  }, []);

  const selectAssignment = async (assignmentId: string) => {
    setSelectedId(assignmentId);
    setDetail(null);
    setError(null);
    setNotice(null);
    try {
      await loadDetail(assignmentId);
    } catch (err) {
      setError(getErrorMessage(err, '读取作业详情失败'));
    }
  };

  const createAssignment = async () => {
    if (!title.trim() || !regionId || !dueAt) {
      setError('请填写作业名称、授权区域和截止时间');
      return;
    }
    const date = new Date(dueAt);
    if (Number.isNaN(date.getTime())) {
      setError('截止时间格式不正确');
      return;
    }
    if (date.getTime() <= Date.now()) {
      setError('截止时间必须晚于当前时间');
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const created = await assignmentsApi.create({
        title: title.trim(),
        region_id: regionId,
        due_at: date.toISOString(),
      });
      setTitle('');
      setDueAt('');
      setNotice('作业已创建');
      await loadAssignments();
      await selectAssignment(created.id);
    } catch (err) {
      setError(getErrorMessage(err, '创建作业失败'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-up space-y-5">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">作业交齐情况</h2>
          <p className="mt-1 text-sm text-ink-500">仅显示当前账号获授权区域内的作业与提交快照。</p>
        </div>
        <Button variant="outline" onClick={() => void refresh()} loading={loading}>
          <RefreshCw className="h-4 w-4" />
          手动刷新
        </Button>
      </header>

      {error && <ErrorNotice message={error} onRetry={() => void refresh()} />}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

      <Card className="p-5">
        <h3 className="mb-4 flex items-center gap-2 font-semibold text-ink-900">
          <Plus className="h-4 w-4 text-brand-600" />
          创建作业
        </h3>
        <div className="grid items-end gap-3 md:grid-cols-[minmax(12rem,1fr)_minmax(12rem,1fr)_minmax(12rem,1fr)_auto]">
          <Input label="作业名称" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} />
          <Select label="所属区域" value={regionId} onChange={(event) => setRegionId(event.target.value)}>
            <option value="">选择授权区域</option>
            {regions.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
          </Select>
          <Input
            label="截止时间"
            type="datetime-local"
            value={dueAt}
            onChange={(event) => setDueAt(event.target.value)}
          />
          <Button onClick={() => void createAssignment()} loading={saving}>创建</Button>
        </div>
      </Card>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-ink-900">作业列表</h3>
          {loading && assignments.length === 0 ? (
            <p role="status" className="py-8 text-center text-sm text-ink-500">正在读取作业…</p>
          ) : assignments.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="暂无作业" description="创建作业后，可在这里查看交齐情况。" />
          ) : (
            <ul className="space-y-2">
              {assignments.map((assignment) => (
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
                    <span className="mt-1 block text-xs text-ink-500">
                      {regionById.get(assignment.region_id) ?? '已授权区域'} · 截止 {new Date(assignment.due_at).toLocaleString()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="min-h-72 p-5">
          {!selectedId ? (
            <EmptyState icon={ClipboardCheck} title="选择一份作业" description="应交人数、提交人数和未交名单会显示在这里。" />
          ) : !detail ? (
            <p role="status" className="py-12 text-center text-sm text-ink-500">正在读取作业详情…</p>
          ) : (
            <div>
              <div className="mb-5">
                <h3 className="text-xl font-bold text-ink-900">{detail.assignment.title}</h3>
                <p className="mt-1 text-sm text-ink-500">
                  {regionById.get(detail.assignment.region_id) ?? '授权区域'} · 截止 {new Date(detail.assignment.due_at).toLocaleString()}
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
                  <p className="rounded-lg bg-emerald-50 px-4 py-5 text-sm text-emerald-800">当前没有未交记录。</p>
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
