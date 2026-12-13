import type { SystemSettingRecord } from '../api';

export const LEADERBOARD_SETTING_KEY = 'leaderboard_enabled';

/** Missing or malformed settings fail closed. */
export function isLeaderboardEnabled(settings: SystemSettingRecord[]): boolean {
  const setting = settings.find((item) => item.key === LEADERBOARD_SETTING_KEY);
  return setting?.value?.enabled === true;
}
