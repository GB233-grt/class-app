import { useCallback, useEffect, useState } from 'react';
import { userApi } from '../api';
import { isLeaderboardEnabled } from '../lib/leaderboardSettings';
import { getErrorMessage } from '../lib/utils';

export function useLeaderboardVisibility() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const settings = await userApi.getSystemSettings();
      setEnabled(isLeaderboardEnabled(settings));
      setError(null);
    } catch (err) {
      setEnabled(false);
      setError(getErrorMessage(err, '读取排行榜设置失败'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onFocus = () => void refresh();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [refresh]);

  return { enabled, loading, error, refresh };
}
