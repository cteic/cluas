export const VERDICTS = [
  'CORRECT',
  'NEAR_MISS_FADA',
  'NEAR_MISS_SPELLING',
  'INCORRECT',
  'BLANK',
] as const;
export type Verdict = (typeof VERDICTS)[number];

export interface Question {
  label: string;
  marks: number;
  acceptedAnswers: string[];
}

export interface AnswerKey {
  id: number;
  title: string;
  totalMarks: number;
  questions: Question[];
}

export interface QuestionResult {
  label: string;
  answer: string;
  verdict: Verdict;
  marksAwarded: number;
  marksAvailable: number;
}

export interface StudentResult {
  label: string;
  score: number;
  results: QuestionResult[];
}

export interface QuestionSummary {
  label: string;
  correct: number;
  nearMisses: number;
}

export interface MarkingResponse {
  keyId: number;
  totalMarks: number;
  students: StudentResult[];
  questions: QuestionSummary[];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function isVerdict(value: unknown): value is Verdict {
  return VERDICTS.some((verdict) => verdict === value);
}

export function isQuestion(value: unknown): value is Question {
  return (
    isRecord(value) &&
    typeof value.label === 'string' &&
    typeof value.marks === 'number' &&
    isStringArray(value.acceptedAnswers)
  );
}

export function isAnswerKey(value: unknown): value is AnswerKey {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.title === 'string' &&
    typeof value.totalMarks === 'number' &&
    Array.isArray(value.questions) &&
    value.questions.every(isQuestion)
  );
}

function isQuestionResult(value: unknown): value is QuestionResult {
  return (
    isRecord(value) &&
    typeof value.label === 'string' &&
    typeof value.answer === 'string' &&
    isVerdict(value.verdict) &&
    typeof value.marksAwarded === 'number' &&
    typeof value.marksAvailable === 'number'
  );
}

function isStudentResult(value: unknown): value is StudentResult {
  return (
    isRecord(value) &&
    typeof value.label === 'string' &&
    typeof value.score === 'number' &&
    Array.isArray(value.results) &&
    value.results.every(isQuestionResult)
  );
}

function isQuestionSummary(value: unknown): value is QuestionSummary {
  return (
    isRecord(value) &&
    typeof value.label === 'string' &&
    typeof value.correct === 'number' &&
    typeof value.nearMisses === 'number'
  );
}

export function isMarkingResponse(value: unknown): value is MarkingResponse {
  return (
    isRecord(value) &&
    typeof value.keyId === 'number' &&
    typeof value.totalMarks === 'number' &&
    Array.isArray(value.students) &&
    value.students.every(isStudentResult) &&
    Array.isArray(value.questions) &&
    value.questions.every(isQuestionSummary)
  );
}
