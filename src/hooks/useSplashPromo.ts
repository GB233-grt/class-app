/**
 * 启幕宣传页数据 Hook
 * 拉取当前应展示的内容列表 → 按频次过滤 → 在公告导航中切换
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { promoApi } from '../api';
import { useAuth } from './useAuth';
import { markPromoShown, shouldShowPromo } from '../lib/promoFrequency';
import type { PromoPublicItem } from '../types';

export function useSplashPromo() {
  const { profile } = useAuth();
  /** 待展示队列（已按频次过滤） */
  const [queue, setQueue] = useState<PromoPublicItem[]>([]);
  /** 当前展示到第几条 */
  const [index, setIndex] = useState(0);
  /** 防止 StrictMode 下重复拉取 */
  const loadedRef = useRef(false);

  const item = queue[index] ?? null;
  const visible = Boolean(item);

  useEffect(() => {
    if (!profile || loadedRef.current) return;
    loadedRef.current = true;
    let cancelled = false;

    void (async () => {
      try {
        const result = await promoApi.active();
        if (cancelled) return;
        const pending = (result.items ?? []).filter((entry) =>
          shouldShowPromo(entry, profile.id),
        );
        if (pending.length === 0) return;
        setQueue(pending);
        setIndex(0);
      } catch {
        // 宣传页失败一律静默，不能影响主流程
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [profile]);

  // 每展示一条，上报一次曝光（失败静默）
  useEffect(() => {
    if (!item) return;
    void promoApi.event(item.id, 'view');
  }, [item]);

  /** 关闭公告时记录当前列表，避免已展示的公告在下次启动重复出现 */
  const close = useCallback(() => {
    if (profile) {
      queue.forEach((entry) => markPromoShown(entry, profile.id));
    }
    setIndex(queue.length);
  }, [profile, queue]);

  const select = useCallback((nextIndex: number) => {
    setIndex(nextIndex);
  }, []);

  /** 点击主按钮时上报点击 */
  const trackClick = useCallback(() => {
    if (item) void promoApi.event(item.id, 'click');
  }, [item]);

  return { item, items: queue, index, visible, close, select, trackClick };
}
