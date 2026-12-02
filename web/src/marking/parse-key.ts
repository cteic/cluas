import type { Question } from './types';

export interface ParsedKey {
  questions: Question[];
  errors: string[];
}

/**
 * Teachers type a key as one line per question:
 *   label | marks | answer one; answer two
 * Example: "1. Cén áit? | 2 | san ospidéal; ospidéal"
 */
export function parseKey(text: string): ParsedKey {
  const questions: Question[] = [];
  const errors: string[] = [];

  text
    .split('\n')
    .map((line) => line.trim())
    .forEach((line, index) => {
      if (line === '') {
        return;
      }
      const lineNumber = index + 1;
      const [label = '', marksText = '', answersText = ''] = line
        .split('|')
        .map((part) => part.trim());
      const marks = Number(marksText);
      const acceptedAnswers = answersText
        .split(';')
        .map((answer) => answer.trim())
        .filter((answer) => answer !== '');

      if (label === '') {
        errors.push(`Line ${lineNumber}: add a question label before the first |`);
      } else if (!Number.isInteger(marks) || marks < 1) {
        errors.push(`Line ${lineNumber}: marks must be a whole number of 1 or more`);
      } else if (acceptedAnswers.length === 0) {
        errors.push(`Line ${lineNumber}: add at least one accepted answer after the second |`);
      } else {
        questions.push({ label, marks, acceptedAnswers });
      }
    });

  if (questions.length === 0 && errors.length === 0) {
    errors.push('Add at least one question');
  }
  return { questions, errors };
}
