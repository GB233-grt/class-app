import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Trophy } from 'lucide-react';
import { adminApi } from '../../../api';
import { useLeaderboardVisibility } from '../../../hooks/useLeaderboardVisibility';
import { useToast } from '../../../hooks/useToast';
import { LEADERBOARD_SETTING_KEY } from '../../../lib/leaderboardSettings';
import { cn, getErrorMessage } from '../../../lib/utils';
import { Button } from '../../common/Button';
import { Card } from '../../common/Card';

export function LeaderboardSettingsPanel() {
  const { enabled, loading, error, refresh } = useLeaderboardVisibility();
  const { showToast } = useToast();
  const [draftEnabled, setDraftEnabled] = useState(enabled);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!dirty) setDraftEnabled(enabled);
  }, [dirty, enabled]);

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await adminApi.systemSettings.update(LEADERBOARD_SETTING_KEY, { enabled: draftEnabled });
      setDirty(false);
      await refresh();
      showToast('success', draftEnabled ? '排行榜已开启' : '排行榜已关闭');
    } catch (err) {
      const message = getErrorMessage(err, '保存排行榜设置失败');
      setSaveError(message);
      showToast('error', message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-ink-900">
        <Trophy className="h-5 w-5 text-brand-600" />
        排行榜可见性
      </h2>
      <p className="mb-6 text-sm text-ink-500">
        控制学生是否可以看到排行榜入口和排名数据。关闭时，学生访问排行榜接口也会被拒绝。
        默认关闭。
      </p>

      {(error || saveError) && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error ?? saveError}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-sm text-ink-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          正在读取排行榜设置…
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between rounded-lg border border-ink-200 px-4 py-4">
            <div>
              <h3 className="text-sm font-medium text-ink-900">允许学生查看排行榜</h3>
              <p className="mt-1 text-xs text-ink-500">
                当前状态：
                <span
                  className={cn(
                    'ml-1 font-semibold',
                    enabled ? 'text-emerald-600' : 'text-red-600',
                  )}
                >
                  {enabled ? '已开启' : '已关闭'}
                </span>
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draftEnabled}
              aria-label="允许学生查看排行榜"
              disabled={Boolean(error) || saving}
              onClick={() => {
                setDraftEnabled((previous) => !previous);
                setDirty(true);
              }}
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                draftEnabled ? 'bg-brand-600' : 'bg-ink-300',
              )}
            >
              <span
                className={cn(
                  'inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
                  draftEnabled ? 'translate-x-[22px]' : 'translate-x-0.5',
                )}
              />
            </button>
          </div>

          <div className="mt-6 flex justify-end">
            <Button
              onClick={() => void handleSave()}
              loading={saving}
              disabled={Boolean(error) || !dirty}
            >
              保存设置
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
