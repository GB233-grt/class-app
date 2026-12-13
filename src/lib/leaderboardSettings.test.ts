import { describe, expect, it } from 'vitest';
import { isLeaderboardEnabled } from './leaderboardSettings';

describe('isLeaderboardEnabled', () => {
  it('fails closed when the setting is missing', () => {
    expect(isLeaderboardEnabled([])).toBe(false);
  });

  it('fails closed unless enabled is exactly true', () => {
    expect(isLeaderboardEnabled([{ key: 'leaderboard_enabled', value: { enabled: false } }])).toBe(
      false,
    );
    expect(isLeaderboardEnabled([{ key: 'leaderboard_enabled', value: {} }])).toBe(false);
  });

  it('reads the enabled value from the centralized setting', () => {
    expect(
      isLeaderboardEnabled([{ key: 'leaderboard_enabled', value: { enabled: true } }]),
    ).toBe(true);
  });
});
