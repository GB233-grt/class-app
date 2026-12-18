import { describe, expect, it } from 'vitest';
import { getSchoolDate, getSchoolDayEnd, normalizeSubjectName, subjectKey } from './schoolDate';

describe('school date helpers', () => {
  it('uses the Asia/Shanghai date across UTC midnight boundaries', () => {
    expect(getSchoolDate(new Date('2026-12-18T16:30:00.000Z'))).toBe('2026-12-19');
  });

  it('calculates the end of the school day in Asia/Shanghai', () => {
    expect(getSchoolDayEnd('2026-12-19')).toBe('2026-12-19T15:59:59.999Z');
  });

  it('normalizes whitespace and unicode-equivalent subject names', () => {
    expect(normalizeSubjectName('  数学  ')).toBe('数学');
    expect(subjectKey('e\u0301')).toBe(subjectKey('é'));
  });
});
