import type { MarkingResponse, QuestionResult, StudentResult, Verdict } from './types';

/** A teacher's call on one near miss: give the marks, or not. */
export type Decision = 'accept' | 'reject';

/** Keyed by "studentIndex:questionIndex". */
export type Decisions = Record<string, Decision>;

export function decisionKey(studentIndex: number, questionIndex: number): string {
  return `${studentIndex}:${questionIndex}`;
}

export function isNearMiss(verdict: Verdict): boolean {
  return verdict === 'NEAR_MISS_FADA' || verdict === 'NEAR_MISS_SPELLING';
}

export interface PendingNearMiss {
  key: string;
  student: string;
  question: string;
  answer: string;
  verdict: Verdict;
  decision: Decision | undefined;
}

export function nearMisses(response: MarkingResponse, decisions: Decisions): PendingNearMiss[] {
  return response.students.flatMap((student, studentIndex) =>
    student.results.flatMap((result, questionIndex) => {
      if (!isNearMiss(result.verdict)) {
        return [];
      }
      const key = decisionKey(studentIndex, questionIndex);
      return [
        {
          key,
          student: student.label,
          question: result.label,
          answer: result.answer,
          verdict: result.verdict,
          decision: decisions[key],
        },
      ];
    })
  );
}

function awarded(result: QuestionResult, decision: Decision | undefined): number {
  return isNearMiss(result.verdict) && decision === 'accept'
    ? result.marksAvailable
    : result.marksAwarded;
}

/** Scores after the teacher's decisions. The server's marks never change; decisions are applied on top. */
export function applyDecisions(response: MarkingResponse, decisions: Decisions): StudentResult[] {
  return response.students.map((student, studentIndex) => {
    const results = student.results.map((result, questionIndex) => ({
      ...result,
      marksAwarded: awarded(result, decisions[decisionKey(studentIndex, questionIndex)]),
    }));
    return {
      ...student,
      results,
      score: results.reduce((sum, result) => sum + result.marksAwarded, 0),
    };
  });
}

export function classAverage(students: StudentResult[]): number {
  if (students.length === 0) {
    return 0;
  }
  return students.reduce((sum, student) => sum + student.score, 0) / students.length;
}

export interface QuestionOutcome {
  label: string;
  correct: number;
  nearMisses: number;
}

/** Per-question class results after the teacher's decisions, so an accepted near miss counts as correct. */
export function questionOutcomes(
  students: StudentResult[],
  decisions: Decisions
): QuestionOutcome[] {
  const labels = students[0]?.results.map((result) => result.label) ?? [];
  return labels.map((label, questionIndex) => {
    const results = students.map((student, studentIndex) => ({
      result: student.results[questionIndex],
      decided: decisions[decisionKey(studentIndex, questionIndex)] !== undefined,
    }));
    return {
      label,
      correct: results.filter(
        ({ result }) => result !== undefined && result.marksAwarded === result.marksAvailable
      ).length,
      nearMisses: results.filter(
        ({ result, decided }) => result !== undefined && isNearMiss(result.verdict) && !decided
      ).length,
    };
  });
}
