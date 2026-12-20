import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { assignmentsApi } from '../../../api';
import { Button } from '../../common/Button';
import { Card } from '../../common/Card';
import { Input } from '../../common/Input';
import { EmptyState, ErrorNotice } from '../../common/States';
import { getSchoolDate } from '../../../lib/schoolDate';
import { getErrorMessage } from '../../../lib/utils';
import type { AssignmentDetail, AssignmentRegion } from '../../../types';

export function AssignmentsPanel() {
  const [assignments, setAssignments] = useState<AssignmentDetail[]>([]);
  const [regions, setRegions] = useState<AssignmentRegion[]>([]);
  const [date, setDate] = useState(getSchoolDate);
  const [regionId, setRegionId] = useState('');
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [editingId, setEditingId] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [statusDrafts, setStatusDrafts] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [assignmentList, regionList] = await Promise.all([
      assignmentsApi.list(date),
      assignmentsApi.regions(),
    ]);
    const details = await Promise.all(assignmentList.map((assignment) => assignmentsApi.detail(assignment.id)));
    setRegions(regionList);
    setRegionId((current) => regionList.some((region) => region.id === current) ? current : regionList[0]?.id ?? '');
    setAssignments(details);
    setStatusDrafts({});
  }, [date]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await loadData();
      setNotice('作业数据已刷新');
    } catch (err) {
      setError(getErrorMessage(err, '刷新作业数据失败'));
    } finally {
      setLoading(false);
    }
  }, [loadData]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createAssignment = async () => {
    if (!regionId) {
      setError('当前账号没有可用的授权区域');
      return;
    }
    if (!subject.trim() || !title.trim()) {
      setError('请填写科目和作业内容');
      return;
    }
    setCreating(true);
    setError(null);
    setNotice(null);
    let created = false;
    try {
      await assignmentsApi.create({
        region_id: regionId,
        assignment_date: date,
        subject: subject.trim(),
        title: title.trim(),
      });
      created = true;
      setSubject('');
      setTitle('');
      await loadData();
      setNotice('作业条已补录');
    } catch (err) {
      const message = getErrorMessage(err, '补录作业条失败');
      setError(created ? `作业条已补录，但刷新列表失败：${message}` : message);
    } finally {
      setCreating(false);
    }
  };

  const startEditing = (detail: AssignmentDetail) => {
    setEditingId(detail.assignment.id);
    setEditSubject(detail.assignment.subject ?? '');
    setEditTitle(detail.assignment.title);
    setError(null);
    setNotice(null);
  };

  const saveAssignment = async (assignmentId: string) => {
    setSavingId(assignmentId);
    setError(null);
    setNotice(null);
    let updated = false;
    try {
      await assignmentsApi.update(assignmentId, { subject: editSubject, title: editTitle });
      updated = true;
      setEditingId('');
      await loadData();
      setNotice('作业条已更新');
    } catch (err) {
      const message = getErrorMessage(err, '更新作业条失败');
      setError(updated ? `作业条已更新，但刷新列表失败：${message}` : message);
    } finally {
      setSavingId('');
    }
  };

  const deleteAssignment = async (assignmentId: string) => {
    if (!window.confirm('删除这条作业及其提交快照？此操作无法撤销。')) return;
    setSavingId(assignmentId);
    setError(null);
    setNotice(null);
    let deleted = false;
    try {
      await assignmentsApi.remove(assignmentId);
      deleted = true;
      await loadData();
      setNotice('作业条已删除');
    } catch (err) {
      const message = getErrorMessage(err, '删除作业条失败');
      setError(deleted ? `作业条已删除，但刷新列表失败：${message}` : message);
    } finally {
      setSavingId('');
    }
  };

  const saveStatuses = async (detail: AssignmentDetail) => {
    const assignmentId = detail.assignment.id;
    const missingIds = statusDrafts[assignmentId] ??
      detail.students.flatMap((student) =>
        student.status === 'missing' && student.id !== null ? [student.id] : [],
      );
    setSavingId(assignmentId);
    setError(null);
    setNotice(null);
    let updated = false;
    try {
      await assignmentsApi.saveSubmissions(assignmentId, missingIds);
      updated = true;
      await loadData();
      setNotice('提交状态已更新');
    } catch (err) {
      const message = getErrorMessage(err, '更新提交状态失败');
      setError(updated ? `提交状态已保存，但刷新列表失败：${message}` : message);
    } finally {
      setSavingId('');
    }
  };

  return (
    <div className="animate-fade-up space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">作业情况</h2>
          <p className="mt-1 text-sm text-ink-500">每条作业独立统计，只显示当前账号获授权区域。</p>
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

      <Card className="p-5">
        <h3 className="mb-4 text-lg font-semibold text-ink-900">补录作业条</h3>
        <div className="grid items-end gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="block text-sm font-medium text-ink-700">
            授权区域
            <select
              value={regionId}
              onChange={(event) => setRegionId(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-lg border border-ink-200 bg-white px-3 text-base text-ink-900"
              disabled={regions.length === 0}
            >
              {regions.length === 0 && <option value="">没有可用区域</option>}
              {regions.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
            </select>
          </label>
          <Input label="科目" placeholder="例如：物理" value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={40} />
          <Input label="作业内容" placeholder="例如：格物致知做一页" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} />
          <Button onClick={() => void createAssignment()} loading={creating} disabled={loading || regions.length === 0}>
            <Plus className="h-4 w-4" />
            补录作业条
          </Button>
        </div>
      </Card>

      {loading && assignments.length === 0 ? (
        <p role="status" className="py-8 text-center text-sm text-ink-500">正在读取作业记录…</p>
      ) : assignments.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={ClipboardCheck}
            title="该日期还没有作业条"
            description="终端录入后会显示在这里；也可以由教师在上方补录。"
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {assignments.map((detail) => {
            const assignment = detail.assignment;
            const missingIds = statusDrafts[assignment.id] ??
              detail.students.flatMap((student) =>
                student.status === 'missing' && student.id !== null ? [student.id] : [],
              );
            const missingSet = new Set(missingIds);
            return (
              <Card key={assignment.id} className="space-y-5 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-brand-700">
                      {assignment.regions?.name ?? '授权区域'} · {assignment.subject ?? '未分类'}
                    </p>
                    {editingId === assignment.id ? (
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <Input label="科目" value={editSubject} onChange={(event) => setEditSubject(event.target.value)} maxLength={40} />
                        <Input label="作业内容" value={editTitle} onChange={(event) => setEditTitle(event.target.value)} maxLength={120} />
                      </div>
                    ) : (
                      <h3 className="mt-1 text-xl font-bold text-ink-900">{assignment.title}</h3>
                    )}
                    <p className="mt-1 text-sm text-ink-500">{assignment.assignment_date ?? date}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {editingId === assignment.id ? (
                      <>
                        <Button size="sm" onClick={() => void saveAssignment(assignment.id)} loading={savingId === assignment.id}>
                          <Save className="h-4 w-4" />保存
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingId('')}>取消</Button>
                      </>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => startEditing(detail)}>编辑作业</Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-700 hover:bg-red-50"
                      onClick={() => void deleteAssignment(assignment.id)}
                      loading={savingId === assignment.id}
                    >
                      <Trash2 className="h-4 w-4" />删除
                    </Button>
                  </div>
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

                <section>
                  <h4 className="mb-3 text-lg font-semibold text-ink-900">未交名单（{detail.missing_students.length} 人）</h4>
                  {detail.missing_students.length === 0 ? (
                    <p className="rounded-lg bg-emerald-50 px-4 py-5 text-sm text-emerald-800">当前作业没有未交记录。</p>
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

                <details className="rounded-lg border border-ink-100 p-4">
                  <summary className="cursor-pointer font-medium text-ink-800">修改这条作业的提交状态</summary>
                  <ul className="mt-3 max-h-80 divide-y divide-ink-100 overflow-y-auto">
                    {detail.students.map((student, index) => (
                      <li key={`${student.id ?? 'removed'}-${index}`} className="flex items-center gap-3 py-2">
                        <input
                          type="checkbox"
                          checked={student.id !== null && missingSet.has(student.id)}
                          disabled={student.id === null}
                          onChange={(event) => {
                            if (student.id === null) return;
                            const studentId = student.id;
                            setStatusDrafts((current) => {
                              const next = new Set(current[assignment.id] ?? detail.students.flatMap((item) =>
                                item.status === 'missing' && item.id !== null ? [item.id] : [],
                              ));
                              if (event.target.checked) next.add(studentId);
                              else next.delete(studentId);
                              return { ...current, [assignment.id]: [...next] };
                            });
                          }}
                          className="h-4 w-4 accent-red-600"
                        />
                        <span className="font-medium text-ink-800">{student.name}</span>
                        {student.student_no && <span className="text-sm text-ink-500">{student.student_no}</span>}
                        <span className="ml-auto text-sm text-ink-500">
                          {student.id === null ? '账号已删除' : missingSet.has(student.id) ? '未交' : '已交'}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex justify-end">
                    <Button size="sm" onClick={() => void saveStatuses(detail)} loading={savingId === assignment.id}>
                      <Save className="h-4 w-4" />保存状态
                    </Button>
                  </div>
                </details>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
