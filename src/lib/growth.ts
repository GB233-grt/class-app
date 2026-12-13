import type { GrowthLedgerEntry } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface GrowthWeek {
  key: string;
  label: string;
  balance: number;
  recordCount: number;
  netChange: number;
}

export interface GrowthMilestone {
  weekKey: string;
  descriptions: string[];
}

export interface GrowthViewData {
  weeks: GrowthWeek[];
  summaries: string[];
  milestones: GrowthMilestone[];
}

function getWeekStart(date: Date): Date {
  const start = new Date(date);
  const daysSinceMonday = (start.getUTCDay() + 6) % 7;
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - daysSinceMonday);
  return start;
}

function addWeeks(date: Date, count: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + count * 7);
  return result;
}

function getWeekKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatDelta(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

function formatRecordDate(timestamp: string): string {
  return new Date(timestamp).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

export function buildGrowthViewData(
  entries: readonly GrowthLedgerEntry[],
  now: Date = new Date(),
): GrowthViewData {
  if (entries.length === 0) {
    return { weeks: [], summaries: [], milestones: [] };
  }

  const sortedEntries = [...entries].sort((a, b) => {
    const timeDifference = Date.parse(a.created_at) - Date.parse(b.created_at);
    return timeDifference || a.id.localeCompare(b.id);
  });
  const buckets = new Map<string, { balance: number; recordCount: number; netChange: number }>();

  for (const entry of sortedEntries) {
    const weekStart = getWeekStart(new Date(entry.created_at));
    const key = getWeekKey(weekStart);
    const bucket = buckets.get(key);
    buckets.set(key, {
      balance: entry.balance_after,
      recordCount: (bucket?.recordCount ?? 0) + 1,
      netChange: (bucket?.netChange ?? 0) + entry.delta,
    });
  }

  const firstWeek = getWeekStart(new Date(sortedEntries[0].created_at));
  const currentWeek = getWeekStart(now);
  const lastEntryWeek = getWeekStart(new Date(sortedEntries[sortedEntries.length - 1].created_at));
  const finalWeek = lastEntryWeek > currentWeek ? lastEntryWeek : currentWeek;
  const weeks: GrowthWeek[] = [];
  let balance = buckets.get(getWeekKey(firstWeek))?.balance ?? 0;

  for (let weekStart = firstWeek; weekStart <= finalWeek; weekStart = addWeeks(weekStart, 1)) {
    const key = getWeekKey(weekStart);
    const bucket = buckets.get(key);
    if (bucket) balance = bucket.balance;
    weeks.push({
      key,
      label: key,
      balance,
      recordCount: bucket?.recordCount ?? 0,
      netChange: bucket?.netChange ?? 0,
    });
  }

  const recentTwoWeeksStart = addWeeks(currentWeek, -1);
  const previousTwoWeeksStart = addWeeks(currentWeek, -3);
  const recentTwoWeeksCount = sortedEntries.filter((entry) => {
    const key = getWeekKey(getWeekStart(new Date(entry.created_at)));
    return key >= getWeekKey(recentTwoWeeksStart) && key <= getWeekKey(currentWeek);
  }).length;
  const previousTwoWeeksCount = sortedEntries.filter((entry) => {
    const key = getWeekKey(getWeekStart(new Date(entry.created_at)));
    return key >= getWeekKey(previousTwoWeeksStart) && key < getWeekKey(recentTwoWeeksStart);
  }).length;
  const countDifference = recentTwoWeeksCount - previousTwoWeeksCount;

  const lastEntry = sortedEntries[sortedEntries.length - 1];
  const lastRecordDay = new Date(lastEntry.created_at);
  const today = new Date(now);
  lastRecordDay.setUTCHours(0, 0, 0, 0);
  today.setUTCHours(0, 0, 0, 0);
  const daysSinceLastRecord = Math.max(0, Math.floor((today.getTime() - lastRecordDay.getTime()) / DAY_MS));
  const currentWeekBucket = buckets.get(getWeekKey(currentWeek));
  const summaries = [
    countDifference === 0
      ? `最近两周共 ${recentTwoWeeksCount} 次记录，与此前两周相同。`
      : `最近两周共 ${recentTwoWeeksCount} 次记录，比此前两周${countDifference > 0 ? `多 ${countDifference}` : `少 ${Math.abs(countDifference)}`} 次。`,
    daysSinceLastRecord === 0
      ? '最近一次记录发生在今天。'
      : `最近一次记录在 ${daysSinceLastRecord} 天前。`,
    `本周净变化 ${formatDelta(currentWeekBucket?.netChange ?? 0)} 积分。`,
  ];

  const largestChange = sortedEntries.reduce((largest, entry) =>
    Math.abs(entry.delta) > Math.abs(largest.delta) ? entry : largest,
  );
  const milestoneDescriptions = new Map<string, string[]>();
  const addMilestone = (weekKey: string, description: string) => {
    const descriptions = milestoneDescriptions.get(weekKey) ?? [];
    descriptions.push(description);
    milestoneDescriptions.set(weekKey, descriptions);
  };

  addMilestone(
    getWeekKey(getWeekStart(new Date(sortedEntries[0].created_at))),
    `首次记录：${formatRecordDate(sortedEntries[0].created_at)}，变动 ${formatDelta(sortedEntries[0].delta)} 积分。`,
  );
  addMilestone(
    getWeekKey(getWeekStart(new Date(largestChange.created_at))),
    `单次变动幅度最大：${formatRecordDate(largestChange.created_at)}，变动 ${formatDelta(largestChange.delta)} 积分。`,
  );
  addMilestone(
    getWeekKey(currentWeek),
    `本周净变化 ${formatDelta(currentWeekBucket?.netChange ?? 0)} 积分。`,
  );

  return {
    weeks,
    summaries,
    milestones: [...milestoneDescriptions].map(([weekKey, descriptions]) => ({
      weekKey,
      descriptions,
    })),
  };
}
