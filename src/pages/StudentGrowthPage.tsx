import { useMemo, useState } from 'react';
import { Activity, Home } from 'lucide-react';
import { GrowthChart } from '../components/feature/student/GrowthChart';
import { Card } from '../components/common/Card';
import { EmptyState, ErrorNotice } from '../components/common/States';
import { SidebarLayout, type SidebarNavGroup } from '../components/layout/SidebarLayout';
import { useGrowthLedger } from '../hooks/useGrowthLedger';
import { buildGrowthViewData } from '../lib/growth';

const GROUPS: SidebarNavGroup[] = [
  {
    title: '学生主页',
    items: [{ key: 'home', label: '积分首页', icon: Home }],
  },
  {
    title: '我的记录',
    items: [{ key: 'growth', label: '我的成长', icon: Activity }],
  },
];

export default function StudentGrowthPage() {
  const { entries, loading, error, refresh } = useGrowthLedger();
  const [now] = useState(() => new Date());
  const growth = useMemo(() => buildGrowthViewData(entries, now), [entries, now]);

  return (
    <SidebarLayout
      groups={GROUPS}
      activeKey="growth"
      onNavigate={(key) => {
        if (key === 'home') window.location.assign('/');
      }}
    >
      <div className="space-y-6">
        <header>
          <p className="text-sm font-medium text-brand-700">个人积分记录</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink-950">我的成长</h1>
          <p className="mt-2 text-sm text-ink-500">按自然周查看积分余额轨迹与近期记录变化。</p>
        </header>

        {error && <ErrorNotice message={error} onRetry={() => void refresh()} />}

        <section aria-labelledby="growth-summary-heading" className="space-y-3">
          <div>
            <h2 id="growth-summary-heading" className="text-lg font-semibold text-ink-900">变化摘要</h2>
            <p className="mt-1 text-sm text-ink-500">根据当前账号的积分明细计算。</p>
          </div>
          <Card className="p-5">
            {loading ? (
              <p role="status" className="text-sm text-ink-500">正在读取积分记录…</p>
            ) : error ? (
              <p className="text-sm text-ink-500">暂时无法生成变化摘要。</p>
            ) : growth.summaries.length > 0 ? (
              <ul className="space-y-2 text-sm leading-6 text-ink-700">
                {growth.summaries.map((summary) => <li key={summary}>{summary}</li>)}
              </ul>
            ) : (
              <p className="text-sm leading-6 text-ink-600">
                暂无积分记录，暂时无法生成变化摘要。新增积分明细后，这里会显示相应的记录情况。
              </p>
            )}
          </Card>
        </section>

        <section aria-labelledby="growth-chart-heading" className="space-y-3">
          <div>
            <h2 id="growth-chart-heading" className="text-lg font-semibold text-ink-900">积分轨迹</h2>
            <p className="mt-1 text-sm text-ink-500">展示每周结束时的积分余额。</p>
          </div>
          <Card className="p-4 sm:p-6">
            {loading ? (
              <p role="status" className="py-12 text-center text-sm text-ink-500">正在读取积分轨迹…</p>
            ) : error ? (
              <p className="py-8 text-center text-sm text-ink-500">积分轨迹暂时不可用，请重试加载。</p>
            ) : growth.weeks.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="暂无积分记录"
                description="有了积分明细后，这里会按周展示余额变化。"
              />
            ) : (
              <>
                <GrowthChart weeks={growth.weeks} milestones={growth.milestones} />
                {entries.length === 1 && (
                  <p className="mt-4 rounded-lg bg-ink-50 px-4 py-3 text-sm text-ink-600">
                    当前有 1 条积分记录；图中展示该记录所在周的期末余额，之后未记录的周保持该余额。
                  </p>
                )}
              </>
            )}
          </Card>
        </section>
      </div>
    </SidebarLayout>
  );
}
