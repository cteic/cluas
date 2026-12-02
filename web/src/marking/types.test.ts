import { isAnswerKey, isMarkingResponse } from './types';

describe('API type guards', () => {
  it('accepts a well-formed answer key', () => {
    expect(
      isAnswerKey({
        id: 1,
        title: 'T',
        totalMarks: 2,
        questions: [{ label: 'Q1', marks: 2, acceptedAnswers: ['a'] }],
      })
    ).toBe(true);
  });

  it('rejects a key whose marks arrive as a string', () => {
    expect(
      isAnswerKey({
        id: 1,
        title: 'T',
        totalMarks: 2,
        questions: [{ label: 'Q1', marks: '2', acceptedAnswers: ['a'] }],
      })
    ).toBe(false);
  });

  it('rejects a marking response with an unknown verdict', () => {
    expect(
      isMarkingResponse({
        keyId: 1,
        totalMarks: 2,
        questions: [],
        students: [
          {
            label: 'S1',
            score: 0,
            results: [
              { label: 'Q1', answer: '', verdict: 'MAYBE', marksAwarded: 0, marksAvailable: 2 },
            ],
          },
        ],
      })
    ).toBe(false);
  });
});
