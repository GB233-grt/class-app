import { describe, expect, it } from 'vitest';
import { buildGrowthViewData } from './growth';
import type { GrowthLedgerEntry } from '../types';

function makeEntry(
  id: string,
  created_at: string,
  delta: number,
  balance_after: number,
): GrowthLedgerEntry {
  return {
    id,
    delta,
    balance_after,
    created_at,
  };
}

describe('buildGrowthViewData', () => {
  it('fills inactive weeks and keeps the final balance across a calendar-year boundary', () => {
    const entries = [
      makeEntry('2', '2026-01-12T10:00:00.000Z', 3, 8),
      makeEntry('1', '2025-12-29T10:00:00.000Z', 5, 5),
    ];

    const result = buildGrowthViewData(entries, new Date('2026-01-19T12:00:00.000Z'));

    expect(result.weeks.map(({ key, balance }) => [key, balance])).toEqual([
      ['2025-12-29', 5],
      ['2026-01-05', 5],
      ['2026-01-12', 8],
      ['2026-01-19', 8],
    ]);
  });

  it('produces summaries and no more than three milestone annotations from the records', () => {
    const entries = [
      makeEntry('1', '2026-02-02T10:00:00.000Z', 4, 4),
      makeEntry('2', '2026-02-09T10:00:00.000Z', -2, 2),
      makeEntry('3', '2026-02-16T10:00:00.000Z', 7, 9),
    ];

    const result = buildGrowthViewData(entries, new Date('2026-02-16T12:00:00.000Z'));

    expect(result.summaries).toHaveLength(3);
    expect(result.summaries[0]).toContain('最近两周共 2 次记录');
    expect(result.summaries[2]).toBe('本周净变化 +7 积分。');
    expect(result.milestones.reduce((count, item) => count + item.descriptions.length, 0)).toBeLessThanOrEqual(3);
  });

  it('returns empty view data when there are no records', () => {
    expect(buildGrowthViewData([], new Date('2026-02-16T12:00:00.000Z'))).toEqual({
      weeks: [],
      summaries: [],
      milestones: [],
    });
  });
});
