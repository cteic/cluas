import { parseKey } from './parse-key';

describe('parseKey', () => {
  it('reads one question per line with several accepted answers', () => {
    const { questions, errors } = parseKey(
      '1. Cén áit? | 2 | san ospidéal; ospidéal\n2. Cén lá? | 3 | Dé Sathairn'
    );
    expect(errors).toEqual([]);
    expect(questions).toEqual([
      { label: '1. Cén áit?', marks: 2, acceptedAnswers: ['san ospidéal', 'ospidéal'] },
      { label: '2. Cén lá?', marks: 3, acceptedAnswers: ['Dé Sathairn'] },
    ]);
  });

  it('skips blank lines', () => {
    expect(parseKey('\nQ1 | 1 | madra\n\n').questions).toHaveLength(1);
  });

  it('reports each broken line by number', () => {
    const { errors } = parseKey('Q1 | two | madra\nQ2 | 2 |\n | 2 | cat');
    expect(errors).toEqual([
      'Line 1: marks must be a whole number of 1 or more',
      'Line 2: add at least one accepted answer after the second |',
      'Line 3: add a question label before the first |',
    ]);
  });

  it('asks for at least one question when the text is empty', () => {
    expect(parseKey('   ').errors).toEqual(['Add at least one question']);
  });
});
