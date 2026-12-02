import { toCsv } from './csv';

describe('toCsv', () => {
  it('writes one row per student with marks per question and a total', () => {
    const csv = toCsv(
      [
        {
          label: 'S1',
          score: 5,
          results: [
            { label: 'Q1', answer: 'a', verdict: 'CORRECT', marksAwarded: 2, marksAvailable: 2 },
            {
              label: 'Q2, part b',
              answer: 'b',
              verdict: 'CORRECT',
              marksAwarded: 3,
              marksAvailable: 3,
            },
          ],
        },
      ],
      5
    );
    expect(csv).toBe('Student,Q1,"Q2, part b",Total (out of 5)\nS1,2,3,5');
  });
});
