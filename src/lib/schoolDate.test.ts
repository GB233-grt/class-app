import { describe, expect, it } from 'vitest';
import { getSchoolDate } from './schoolDate';

describe('getSchoolDate', () => {
  it('uses the Asia/Shanghai date across UTC midnight boundaries', () => {
    expect(getSchoolDate(new Date('2026-12-18T16:30:00.000Z'))).toBe('2026-12-19');
  });
});
