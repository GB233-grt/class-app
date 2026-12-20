interface Assignment {
  id: string;
  subject?: string | null;
}

interface Submission {
  assignment_id: string;
  status: string;
}

export interface AssignmentSubmissionCounts {
  expected: number;
  missing: number;
}

export function summarizeDailyAssignments(
  assignments: Assignment[],
  submissions: Submission[],
): Map<string, AssignmentSubmissionCounts> {
  const counts = new Map(
    assignments.map(({ id }) => [id, { expected: 0, missing: 0 } satisfies AssignmentSubmissionCounts]),
  );

  for (const submission of submissions) {
    const assignmentCounts = counts.get(submission.assignment_id);
    if (!assignmentCounts) continue;
    assignmentCounts.expected += 1;
    if (submission.status === 'missing') assignmentCounts.missing += 1;
  }

  return counts;
}
