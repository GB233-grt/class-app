import type { UserRole } from '../types';

const STUDENT_TABS = ['store', 'history', 'ledger', 'leaderboard', 'settings'];
const TEACHER_TABS = [
  'classroom',
  'fulfillment',
  'assignments',
  'award',
  'bulk-award',
  'promo',
  'videos',
  'system',
  'settings',
  'account',
];
const ADMIN_TABS = [
  'items',
  'students',
  'create',
  'system',
  'settings',
  'promo',
  'videos',
  'account',
];

function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

function isPublicPath(pathname: string): boolean {
  return (
    pathname === '/docs/user-terms' ||
    pathname === '/docs/user-terms.md' ||
    pathname === '/docs/privacy-policy' ||
    pathname === '/docs/usage-guide'
  );
}

function isKnownDashboardHash(hash: string, role: UserRole | null): boolean {
  const tab = hash.replace(/^#/, '');
  if (!tab) return true;

  if (role === null) {
    return (
      STUDENT_TABS.includes(tab) ||
      TEACHER_TABS.includes(tab) ||
      ADMIN_TABS.includes(tab) ||
      tab === 'regions' ||
      tab === 'terminals'
    );
  }

  if (role === 'student') return STUDENT_TABS.includes(tab);
  if (role === 'teacher') return TEACHER_TABS.includes(tab);
  if (role === 'admin') return ADMIN_TABS.includes(tab);
  if (role === 'super_admin') {
    return ADMIN_TABS.includes(tab) || tab === 'regions' || tab === 'terminals';
  }
  return false;
}

export function isKnownAppRoute(pathname: string, hash: string, role: UserRole | null): boolean {
  const path = normalizePath(pathname);

  if (isPublicPath(path)) return true;
  if (path === '/growth') return (role === null || role === 'student') && !hash.replace(/^#/, '');
  if (path !== '/') return false;
  return isKnownDashboardHash(hash, role);
}

export function getRoleHomeHref(role: UserRole | null): string {
  if (role === 'student') return '/#store';
  if (role === 'teacher') return '/#fulfillment';
  if (role === 'admin' || role === 'super_admin') return '/#items';
  return '/';
}
