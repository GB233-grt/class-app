const DEVICE_STORAGE_KEY = 'attendance-terminal-device-id';

export function getTerminalDeviceId(): string {
  try {
    const stored = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (stored) return stored;

    const deviceId = crypto.randomUUID();
    localStorage.setItem(DEVICE_STORAGE_KEY, deviceId);
    return deviceId;
  } catch {
    throw new Error('无法保存终端设备标识，请允许浏览器使用本地存储后重试');
  }
}
