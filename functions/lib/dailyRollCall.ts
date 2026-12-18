interface SubjectAssignment {
  id: string;
  subject: string;
}

interface StudentSubmission {
  assignment_id: string;
  student_id: string | null;
  status: string;
}

export function collectMissingSubjects(
  assignments: SubjectAssignment[],
  submissions: StudentSubmission[],
): Map<string, Set<string>> {
  const subjectByAssignment = new Map(assignments.map(({ id, subject }) => [id, subject]));
  const missingByStudent = new Map<string, Set<string>>();

  for (const submission of submissions) {
    if (!submission.student_id || submission.status !== 'missing') continue;
    const subject = subjectByAssignment.get(submission.assignment_id);
    if (!subject) continue;

    const subjects = missingByStudent.get(submission.student_id) ?? new Set<string>();
    subjects.add(subject);
    missingByStudent.set(submission.student_id, subjects);
  }

  return missingByStudent;
}
