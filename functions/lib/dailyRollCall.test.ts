import { describe, expect, it } from 'vitest';
import { summarizeDailyAssignments } from './dailyRollCall';

describe('summarizeDailyAssignments', () => {
  it('keeps counts isolated for multiple assignments of the same subject', () => {
    const result = summarizeDailyAssignments(
      [
        { id: 'physics-homework', subject: '物理' },
        { id: 'physics-dictation', subject: '物理' },
      ],
      [
        { assignment_id: 'physics-homework', status: 'missing' },
        { assignment_id: 'physics-homework', status: 'submitted' },
        { assignment_id: 'physics-dictation', status: 'submitted' },
      ],
    );

    expect(result.get('physics-homework')).toEqual({ expected: 2, missing: 1 });
    expect(result.get('physics-dictation')).toEqual({ expected: 1, missing: 0 });
  });
});
