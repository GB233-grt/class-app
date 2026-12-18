import { describe, expect, it } from 'vitest';
import { collectMissingSubjects } from './dailyRollCall';

describe('collectMissingSubjects', () => {
  it('keeps missing states isolated by subject for each student', () => {
    const result = collectMissingSubjects(
      [
        { id: 'physics', subject: '物理' },
        { id: 'math', subject: '数学' },
      ],
      [
        { assignment_id: 'physics', student_id: 'student-a', status: 'missing' },
        { assignment_id: 'math', student_id: 'student-a', status: 'submitted' },
        { assignment_id: 'physics', student_id: 'student-b', status: 'submitted' },
        { assignment_id: 'math', student_id: 'student-b', status: 'missing' },
      ],
    );

    expect([...(result.get('student-a') ?? [])]).toEqual(['物理']);
    expect([...(result.get('student-b') ?? [])]).toEqual(['数学']);
  });
});
