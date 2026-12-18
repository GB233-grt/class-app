const SCHOOL_TIME_ZONE = 'Asia/Shanghai';

export function getSchoolDate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SCHOOL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = new Map(parts.map(({ type, value }) => [type, value]));
  const year = values.get('year');
  const month = values.get('month');
  const day = values.get('day');
  if (!year || !month || !day) {
    throw new Error('无法计算学校本地日期');
  }
  return `${year}-${month}-${day}`;
}

export function getSchoolDayEnd(date: string): string {
  return new Date(`${date}T23:59:59.999+08:00`).toISOString();
}

export function normalizeSubjectName(subject: string): string {
  return subject.normalize('NFC').trim();
}

export function subjectKey(subject: string): string {
  return normalizeSubjectName(subject).toLocaleLowerCase('zh-CN');
}
