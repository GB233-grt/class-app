import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, Tablet, Trash2 } from 'lucide-react';
import { adminApi } from '../../../api';
import { useToast } from '../../../hooks/useToast';
import { Button } from '../../common/Button';
import { Card } from '../../common/Card';
import { Input } from '../../common/Input';
import { Select } from '../../common/Select';
import { ErrorNotice } from '../../common/States';
import { getErrorMessage } from '../../../lib/utils';
import type { Region, TerminalAccount } from '../../../types';

export function TerminalsPanel() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState<TerminalAccount[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [deviceLimit, setDeviceLimit] = useState<1 | 2>(1);
  const [savedDeviceLimit, setSavedDeviceLimit] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regionId, setRegionId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [terminalList, regionList, settings] = await Promise.all([
        adminApi.terminals.list(),
        adminApi.regions.list(),
        adminApi.systemSettings.list(),
      ]);
      setAccounts(terminalList);
      setRegions(regionList);
      const setting = settings.find((item) => item.key === 'terminal_device_limit');
      const maxDevices = setting?.value?.max_devices === 2 ? 2 : 1;
      setDeviceLimit(maxDevices);
      setSavedDeviceLimit(maxDevices);
    } catch (err) {
      setError(getErrorMessage(err, '读取终端设置失败'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createTerminal = async () => {
    if (!name.trim() || !email.trim() || !password || !regionId) {
      setError('请填写终端名称、邮箱、初始密码和绑定区域');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminApi.terminals.create({ name: name.trim(), email: email.trim(), password, region_id: regionId });
      setName('');
      setEmail('');
      setPassword('');
      setRegionId('');
      showToast('success', '终端账号已创建并绑定区域');
      await load();
    } catch (err) {
      setError(getErrorMessage(err, '创建终端账号失败'));
    } finally {
      setBusy(false);
    }
  };

  const clearDevices = async (account: TerminalAccount) => {
    if (!window.confirm(`确认清空「${account.name}」的全部设备登记？`)) return;
    setBusy(true);
    try {
      await adminApi.terminals.clearDevices(account.id);
      showToast('success', '设备记录已清空');
      await load();
    } catch (err) {
      setError(getErrorMessage(err, '清空设备记录失败'));
    } finally {
      setBusy(false);
    }
  };

  const saveDeviceLimit = async () => {
    setBusy(true);
    setError(null);
    try {
      await adminApi.systemSettings.update('terminal_device_limit', { max_devices: deviceLimit });
      setSavedDeviceLimit(deviceLimit);
      showToast('success', `终端设备上限已设为 ${deviceLimit} 台`);
    } catch (err) {
      setError(getErrorMessage(err, '保存终端设备上限失败'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Card className="flex items-center justify-center gap-2 p-10 text-sm text-ink-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        正在读取终端账号…
      </Card>
    );
  }

  return (
    <div className="animate-fade-up space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">点名终端管理</h2>
          <p className="mt-1 text-sm text-ink-500">创建终端登录账号、绑定单一区域并管理已登记设备。</p>
        </div>
        <Button variant="outline" onClick={() => void load()}>
          <RefreshCw className="h-4 w-4" />
          刷新
        </Button>
      </header>

      {error && <ErrorNotice message={error} onRetry={() => void load()} />}

      <Card className="p-5">
        <h3 className="mb-4 flex items-center gap-2 font-semibold text-ink-900">
          <Tablet className="h-4 w-4 text-brand-600" />
          新建终端账号
        </h3>
        <div className="grid items-end gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Input label="终端名称" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} />
          <Input label="登录邮箱" type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} />
          <Input label="初始密码" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          <Select label="绑定区域" value={regionId} onChange={(event) => setRegionId(event.target.value)}>
            <option value="">选择一个区域</option>
            {regions.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
          </Select>
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={() => void createTerminal()} loading={busy}>创建终端账号</Button>
        </div>
      </Card>

      <Card className="flex flex-wrap items-end justify-between gap-4 p-5">
        <div>
          <h3 className="font-semibold text-ink-900">每个终端账号的设备上限</h3>
          <p className="mt-1 text-sm text-ink-500">新账号默认 1 台，可调至最多 2 台。已登记设备不自动移除。</p>
        </div>
        <div className="flex items-end gap-3">
          <Select label="设备上限" value={deviceLimit} onChange={(event) => setDeviceLimit(Number(event.target.value) as 1 | 2)}>
            <option value={1}>1 台</option>
            <option value={2}>2 台</option>
          </Select>
          <Button onClick={() => void saveDeviceLimit()} loading={busy} disabled={deviceLimit === savedDeviceLimit}>
            保存上限
          </Button>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="mb-4 font-semibold text-ink-900">已创建终端</h3>
        {accounts.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-400">暂无终端账号</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {accounts.map((account) => (
              <li key={account.id} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div>
                  <p className="font-medium text-ink-900">{account.name}</p>
                  <p className="mt-1 text-sm text-ink-500">{account.email} · {account.region_name}</p>
                  <p className="mt-1 text-xs text-ink-400">
                    已登记 {account.devices.length} 台设备
                    {account.devices.length > 0 && ` · 最近使用 ${new Date(account.devices[account.devices.length - 1].last_seen_at).toLocaleString()}`}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void clearDevices(account)}
                  loading={busy}
                  disabled={account.devices.length === 0}
                >
                  <Trash2 className="h-4 w-4" />
                  清空设备登记
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
