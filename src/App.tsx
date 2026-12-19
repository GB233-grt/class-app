/**
 * 根组件：根据登录状态与角色渲染对应页面
 */
import { useEffect, useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { PageLoader } from './components/common/Spinner';
import LoginPage from './pages/LoginPage';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';
import UserTermsPage from './pages/UserTermsPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import UsageGuidePage from './pages/UsageGuidePage';
import StudentGrowthPage from './pages/StudentGrowthPage';
import TerminalPage from './pages/TerminalPage';
import NotFoundPage from './pages/NotFoundPage';
import { getRoleHomeHref, isKnownAppRoute } from './lib/routes';

/** 用户守则公开路径：兼容站内无后缀路由与 README 中既有的 .md 链接 */
function isPublicTermsPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized === '/docs/user-terms' || normalized === '/docs/user-terms.md';
}

function isPublicPrivacyPath(pathname: string): boolean {
  return (pathname.replace(/\/+$/, '') || '/') === '/docs/privacy-policy';
}

/** 未登录访问业务页时，记下目标，登录后可返回原页 */
function redirectToLogin(pathname: string, search: string, hash: string): void {
  const target = `${pathname}${search}${hash}`;
  const query = target && target !== '/' ? `?redirect=${encodeURIComponent(target)}` : '';
  window.location.replace(`/${query}`);
}

export default function App() {
  const { profile, initializing } = useAuth();
  const [location, setLocation] = useState(() => ({
    pathname: window.location.pathname,
    hash: window.location.hash,
  }));
  useEffect(() => {
    const updateLocation = () =>
      setLocation({ pathname: window.location.pathname, hash: window.location.hash });
    window.addEventListener('hashchange', updateLocation);
    window.addEventListener('popstate', updateLocation);
    return () => {
      window.removeEventListener('hashchange', updateLocation);
      window.removeEventListener('popstate', updateLocation);
    };
  }, []);

  const { pathname, hash } = location;
  const isGrowthPage = pathname.replace(/\/+$/, '') === '/growth';
  const isTermsPage = isPublicTermsPath(pathname);
  const isPrivacyPage = isPublicPrivacyPath(pathname);
  const isUsageGuide = pathname.replace(/\/+$/, '') === '/docs/usage-guide';

  // 法律文件与功能指南均为公开静态路由，不经过 Auth 登录守卫
  if (isTermsPage) {
    return <UserTermsPage />;
  }
  if (isPrivacyPage) {
    return <PrivacyPolicyPage />;
  }
  if (isUsageGuide) {
    return <UsageGuidePage />;
  }

  if (initializing) {
    return <PageLoader />;
  }

  if (!isKnownAppRoute(pathname, hash, profile?.role ?? null)) {
    return <NotFoundPage homeHref={getRoleHomeHref(profile?.role ?? null)} />;
  }

  // 根路径保持登录页行为；其他未登录业务路由记下原路径并跳到根路径登录页
  if (!initializing && !profile && pathname !== '/') {
    redirectToLogin(pathname, window.location.search, window.location.hash);
    return <PageLoader />;
  }

  // 未登录
  if (!profile) {
    return <LoginPage />;
  }

  if (isGrowthPage) {
    if (profile.role === 'student') {
      return <StudentGrowthPage />;
    }
  }

  if (profile.role === 'terminal') {
    return <TerminalPage />;
  }

  // 按角色进入对应仪表盘
  // 注意：super_admin 也属于管理端，必须显式判断，否则会掉进学生端兜底分支
  const isAdmin = profile.role === 'admin' || profile.role === 'super_admin';

  return isAdmin ? (
    <AdminDashboard />
  ) : profile.role === 'teacher' ? (
    <TeacherDashboard />
  ) : (
    <StudentDashboard />
  );
}
