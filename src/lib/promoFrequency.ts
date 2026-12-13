/**
 * 启幕宣传页的展示频次控制（纯本地记录，不上传）
 *
 * 三种策略：
 *   once_per_launch   每个浏览器标签页会话展示一次（刷新后仍保持）
 *   daily             每天一次（localStorage，按用户本地日期）
 *   once_per_content  同一条内容只展示一次（localStorage，永久）
 *
 * key 里都带 userId，换账号不会互相影响。
 */
import type { PromoFrequency, PromoPublicItem } from '../types';

/** 内存兜底：sessionStorage 不可用时仍避免同一页面会话内重复展示 */
const launchShown = new Set<string>();

function dailyKey(userId: string, contentId: string): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  return `promo_daily:${userId}:${contentId}:${ymd}`;
}

function contentKey(userId: string, contentId: string): string {
  return `promo_seen:${userId}:${contentId}`;
}

function launchKey(userId: string, contentId: string): string {
  return `${userId}:${contentId}`;
}

function safeSessionGet(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key: string): void {
  try {
    window.sessionStorage.setItem(key, '1');
  } catch {
    // 内存标记仍可避免当前页面会话内重复展示
  }
}

/** 读取 localStorage 时不抛错（隐私模式下可能不可用） */
function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string): void {
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    // 忽略：存储不可用时退化为“总是展示”
  }
}

/** 判断这条内容现在是否应该展示 */
export function shouldShowPromo(item: PromoPublicItem, userId: string): boolean {
  const frequency: PromoFrequency = item.frequency;
  if (frequency === 'once_per_launch') {
    const key = launchKey(userId, item.id);
    return !launchShown.has(key) && safeSessionGet(`promo_launch:${key}`) === null;
  }
  if (frequency === 'daily') {
    return safeGet(dailyKey(userId, item.id)) === null;
  }
  return safeGet(contentKey(userId, item.id)) === null;
}

/** 记录“已展示”，下次按频次策略跳过 */
export function markPromoShown(item: PromoPublicItem, userId: string): void {
  const frequency: PromoFrequency = item.frequency;
  if (frequency === 'once_per_launch') {
    const key = launchKey(userId, item.id);
    launchShown.add(key);
    safeSessionSet(`promo_launch:${key}`);
    return;
  }
  if (frequency === 'daily') {
    safeSet(dailyKey(userId, item.id));
    return;
  }
  safeSet(contentKey(userId, item.id));
}
