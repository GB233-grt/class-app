/**
 * 教师仪表盘：侧边栏导航（教学工具 / 系统与个人设置）+ 欢迎横幅 + 面板
 */
import { useEffect, useState } from 'react';
import { Award, ClipboardCheck, ClipboardList, FileSpreadsheet, GraduationCap, Megaphone, Presentation, SlidersHorizontal, UserCog, Video } from 'lucide-react';
import { SidebarLayout, type SidebarNavGroup } from '../components/layout/SidebarLayout';
import { FulfillmentPanel } from '../components/feature/teacher/FulfillmentPanel';
import { AssignmentsPanel } from '../components/feature/teacher/AssignmentsPanel';
import { AwardPointsPanel } from '../components/feature/teacher/AwardPointsPanel';
import { BulkAwardPanel } from '../components/feature/teacher/BulkAwardPanel';
import { ClassroomMode } from '../components/feature/teacher/ClassroomMode';
import { PromoPagesPanel } from '../components/feature/promo/PromoPagesPanel';
import { SplashPromo } from '../components/feature/promo/SplashPromo';
import { EasterEggVideosPanel } from '../components/feature/admin/EasterEggVideosPanel';
import { SettingsPanel } from '../components/feature/settings/SettingsPanel';
import { LeaderboardSettingsPanel } from '../components/feature/admin/LeaderboardSettingsPanel';
import { redemptionsApi } from '../api';
import { useAuth } from '../hooks/useAuth';
import type { StaffRedemption } from '../types';

type TeacherTabKey = 'classroom' | 'fulfillment' | 'assignments' | 'award' | 'bulk-award' | 'promo' | 'videos' | 'system' | 'settings';

const TAB_KEYS: TeacherTabKey[] = ['classroom', 'fulfillment', 'assignments', 'award', 'bulk-award', 'promo', 'videos', 'system', 'settings'];

/** 支持通过 #classroom 之类的锚点直达某个标签页（方便老师收藏「课堂模式」） */
function readTabFromHash(): TeacherTabKey {
  const raw = window.location.hash.replace('#', '');
  // 兼容旧链接：以前账户页的锚点是 #account
  const hash = raw === 'account' ? 'settings' : raw;
  return TAB_KEYS.includes(hash as TeacherTabKey) ? (hash as TeacherTabKey) : 'fulfillment';
}

const GROUPS: SidebarNavGroup[] = [
  {
    title: '课堂教学',
    items: [
      { key: 'classroom', label: '课堂模式', icon: Presentation },
      { key: 'award', label: '学生加分', icon: Award },
      { key: 'bulk-award', label: '批量加分', icon: FileSpreadsheet },
    ],
  },
  {
    title: '班级事务',
    items: [
      { key: 'fulfillment', label: '兑换发放', icon: ClipboardList },
      { key: 'assignments', label: '作业情况', icon: ClipboardCheck },
    ],
  },
  {
    title: '校园内容',
    items: [
      { key: 'promo', label: '启幕宣传页', icon: Megaphone },
      { key: 'videos', label: '校园视频审核', icon: Video },
    ],
  },
  {
    title: '系统与账户',
    items: [
      { key: 'system', label: '系统设置', icon: SlidersHorizontal },
      { key: 'settings', label: '个人设置', icon: UserCog },
    ],
  },
];

export default function TeacherDashboard() {
  const { profile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<TeacherTabKey>(readTabFromHash);

  // 标签页与地址栏锚点同步，刷新后仍停在原页面
  useEffect(() => {
    const next = `#${activeTab}`;
    if (window.location.hash !== next) {
      window.history.replaceState(null, '', next);
    }
  }, [activeTab]);

  // 支持浏览器前进/后退
  useEffect(() => {
    const onHashChange = () => {
      const raw = window.location.hash.replace(/^#/, '');
      const hash = raw === 'account' ? 'settings' : raw;
      if (TAB_KEYS.includes(hash as TeacherTabKey)) setActiveTab(hash as TeacherTabKey);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // 侧边栏「最近兑换」与待发放计数（发放面板内部另有独立数据源）
  const [staffRedemptions, setStaffRedemptions] = useState<StaffRedemption[]>([]);

  useEffect(() => {
    let cancelled = false;
    redemptionsApi
      .listForStaff()
      .then((data) => {
        if (!cancelled) setStaffRedemptions(data.items);
      })
      .catch(() => {
        // 侧边栏记录区容忍失败，主面板数据不受影响
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const pendingCount = staffRedemptions.filter((record) => record.status === 'pending').length;
  const isAccount = activeTab === 'settings' || activeTab === 'system';

  // 课堂模式是全屏投屏界面，不套侧边栏
  if (activeTab === 'classroom') {
    return <ClassroomMode onExit={() => setActiveTab('fulfillment')} />;
  }

  return (
    <SidebarLayout
      groups={GROUPS}
      activeKey={activeTab}
      onNavigate={(key) => setActiveTab(key as TeacherTabKey)}
      feature={
        isAccount
          ? undefined
          : {
              title: '兑换发放队列',
              description: `${pendingCount} 件兑换待发放`,
              cta: '去处理',
              onCta: () => setActiveTab('fulfillment'),
            }
      }
      history={
        isAccount
          ? undefined
          : {
              title: '最近兑换',
              items: staffRedemptions.slice(0, 4).map((record) => ({
                id: record.id,
                text: `${record.students?.name ?? '未知学生'} · ${record.item_name}${
                  (record.quantity ?? 1) > 1 ? ` ×${record.quantity}` : ''
                }`,
              })),
              onViewAll: () => setActiveTab('fulfillment'),
            }
      }
    >
      <div className="space-y-6">
        {activeTab === 'fulfillment' && <SplashPromo />}

        {/* 欢迎横幅 */}
        {!isAccount && (
          <section className="animate-fade-up relative overflow-hidden rounded-xl bg-gradient-to-br from-ink-950 via-ink-900 to-brand-800 p-6 text-white shadow-soft sm:p-8">
            <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" />
            <div className="absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-accent-500/10 blur-3xl" />
            <div className="relative flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-sm text-white/60">你好，{profile?.name ?? '老师'}</p>
                <h1 className="mt-2 font-display text-2xl font-bold leading-snug sm:text-3xl">
                  兑换物品待线下发放，课堂表现即时加分
                </h1>
                <p className="mt-2 text-sm text-white/60">
                  学生兑换后请核对名单并当面发放物品，确认后标记「已发放」。
                </p>
              </div>
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
                <GraduationCap className="h-8 w-8 text-brand-300" />
              </div>
            </div>
          </section>
        )}

        {/* 面板内容 */}
        {activeTab === 'fulfillment' && <FulfillmentPanel />}
        {activeTab === 'assignments' && <AssignmentsPanel />}
        {activeTab === 'award' && <AwardPointsPanel />}
        {activeTab === 'bulk-award' && <BulkAwardPanel />}
        {activeTab === 'promo' && <PromoPagesPanel />}
        {activeTab === 'videos' && <EasterEggVideosPanel />}
        {activeTab === 'system' && <LeaderboardSettingsPanel />}
        {activeTab === 'settings' && profile && (
          <SettingsPanel profile={profile} onUpdated={() => void refreshProfile()} />
        )}
      </div>
    </SidebarLayout>
  );
}
