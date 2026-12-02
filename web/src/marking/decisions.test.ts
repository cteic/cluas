import {
  applyDecisions,
  classAverage,
  decisionKey,
  nearMisses,
  questionOutcomes,
} from './decisions';
import type { MarkingResponse } from './types';

const response: MarkingResponse = {
  keyId: 1,
  totalMarks: 5,
  questions: [],
  students: [
    {
      label: 'S1',
      score: 2,
      results: [
        { label: 'Q1', answer: 'madra', verdict: 'CORRECT', marksAwarded: 2, marksAvailable: 2 },
        {
          label: 'Q2',
          answer: 'De Sathairn',
          verdict: 'NEAR_MISS_FADA',
          marksAwarded: 0,
          marksAvailable: 3,
        },
      ],
    },
    {
      label: 'S2',
      score: 0,
      results: [
        { label: 'Q1', answer: '', verdict: 'BLANK', marksAwarded: 0, marksAvailable: 2 },
        { label: 'Q2', answer: 'Luan', verdict: 'INCORRECT', marksAwarded: 0, marksAvailable: 3 },
      ],
    },
  ],
};

describe('teacher decisions', () => {
  it('lists only near misses, with any decision already made', () => {
    const list = nearMisses(response, { [decisionKey(0, 1)]: 'reject' });
    expect(list).toEqual([
      expect.objectContaining({
        student: 'S1',
        question: 'Q2',
        verdict: 'NEAR_MISS_FADA',
        decision: 'reject',
      }),
    ]);
  });

  it('awards full marks for an accepted near miss', () => {
    const [s1] = applyDecisions(response, { [decisionKey(0, 1)]: 'accept' });
    expect(s1?.score).toBe(5);
  });

  it('keeps zero for a rejected or undecided near miss', () => {
    expect(applyDecisions(response, { [decisionKey(0, 1)]: 'reject' })[0]?.score).toBe(2);
    expect(applyDecisions(response, {})[0]?.score).toBe(2);
  });

  it('never awards marks for an incorrect answer, whatever the decision', () => {
    expect(applyDecisions(response, { [decisionKey(1, 1)]: 'accept' })[1]?.score).toBe(0);
  });

  it('averages the class', () => {
    expect(classAverage(applyDecisions(response, {}))).toBe(1);
    expect(classAverage([])).toBe(0);
  });
});

describe('questionOutcomes', () => {
  it('counts an accepted near miss as correct and no longer pending', () => {
    const decisions = { [decisionKey(0, 1)]: 'accept' as const };
    const outcomes = questionOutcomes(applyDecisions(response, decisions), decisions);
    expect(outcomes).toEqual([
      { label: 'Q1', correct: 1, nearMisses: 0 },
      { label: 'Q2', correct: 1, nearMisses: 0 },
    ]);
  });

  it('keeps an undecided near miss pending and not correct', () => {
    expect(questionOutcomes(applyDecisions(response, {}), {})[1]).toEqual({
      label: 'Q2',
      correct: 0,
      nearMisses: 1,
    });
  });
});
