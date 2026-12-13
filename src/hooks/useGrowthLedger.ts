/**
 * 当前登录用户的完整积分流水（分页读取）
 */
import { useCallback, useEffect, useState } from 'react';
import { userApi } from '../api';
import { getErrorMessage } from '../lib/utils';
import type { GrowthLedgerEntry } from '../types';
import { useAuth } from './useAuth';

const PAGE_SIZE = 100;

export function useGrowthLedger() {
  const { profile } = useAuth();
  const [entries, setEntries] = useState<GrowthLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!profile) {
      setEntries([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const loaded: GrowthLedgerEntry[] = [];
      let offset = 0;

      while (true) {
        const page = await userApi.ledger({ limit: PAGE_SIZE, offset });
        loaded.push(...page.items);
        if (!page.has_more) break;
        if (page.items.length === 0) {
          throw new Error('积分明细分页结果异常，无法继续加载');
        }
        offset += page.items.length;
      }

      setEntries(loaded);
    } catch (err) {
      setEntries([]);
      setError(getErrorMessage(err, '获取积分明细失败'));
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { entries, loading, error, refresh };
}
