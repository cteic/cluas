import type { StudentResult } from './types';

function cell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(students: StudentResult[], totalMarks: number): string {
  const questionLabels = students[0]?.results.map((result) => result.label) ?? [];
  const header = ['Student', ...questionLabels, `Total (out of ${totalMarks})`];
  const rows = students.map((student) => [
    student.label,
    ...student.results.map((result) => result.marksAwarded),
    student.score,
  ]);
  return [header, ...rows].map((row) => row.map(cell).join(',')).join('\n');
}
