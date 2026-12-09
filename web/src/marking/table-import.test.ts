import { parseTable, pasteIntoRows, withoutHeaderRow } from './table-import';

function emptyRows(count: number, questions: number) {
  return Array.from({ length: count }, (_, i) => ({
    label: `S${i + 1}`,
    answers: Array.from({ length: questions }, () => ''),
  }));
}

describe('parseTable', () => {
  it('splits a spreadsheet paste on tabs and line breaks', () => {
    expect(parseTable('S1\tsan ospidéal\tSatharn\r\nS2\tsa scoil\t\n')).toEqual([
      ['S1', 'san ospidéal', 'Satharn'],
      ['S2', 'sa scoil', ''],
    ]);
  });

  it('reads CSV with quoted commas, quotes and line breaks', () => {
    expect(
      parseTable('Student,Q1\nS1,"ar an mbus, go luath"\nS2,"a ""quote"""\nS3,"two\nlines"')
    ).toEqual([
      ['Student', 'Q1'],
      ['S1', 'ar an mbus, go luath'],
      ['S2', 'a "quote"'],
      ['S3', 'two\nlines'],
    ]);
  });

  it('returns no rows for empty text', () => {
    expect(parseTable('\n')).toEqual([]);
  });
});

describe('withoutHeaderRow', () => {
  it('drops a header row that names the student column', () => {
    expect(
      withoutHeaderRow([
        ['Student', 'Q1'],
        ['S1', 'a'],
      ])
    ).toEqual([['S1', 'a']]);
  });

  it('keeps the first row when it is a student', () => {
    expect(withoutHeaderRow([['S1', 'a']])).toEqual([['S1', 'a']]);
  });
});

describe('pasteIntoRows', () => {
  it('fills answers from the cell where the paste started', () => {
    const result = pasteIntoRows(emptyRows(2, 3), 3, {
      start: { row: 0, column: 2 },
      cells: [['Satharn', 'rothar'], ['Domhnach']],
    });
    expect(result[0]?.answers).toEqual(['', 'Satharn', 'rothar']);
    expect(result[1]?.answers).toEqual(['', 'Domhnach', '']);
  });

  it('sets student labels from the first column and adds rows as needed', () => {
    const result = pasteIntoRows(emptyRows(1, 2), 2, {
      start: { row: 0, column: 0 },
      cells: [
        ['AB', 'x', 'y'],
        ['CD', 'z', 'w'],
      ],
    });
    expect(result).toEqual([
      { label: 'AB', answers: ['x', 'y'] },
      { label: 'CD', answers: ['z', 'w'] },
    ]);
  });

  it('ignores cells beyond the last question and keeps a label when its cell is empty', () => {
    const result = pasteIntoRows(emptyRows(1, 1), 1, {
      start: { row: 0, column: 0 },
      cells: [['', 'a', 'extra']],
    });
    expect(result).toEqual([{ label: 'S1', answers: ['a'] }]);
  });

  it('does not change the rows it was given', () => {
    const rows = emptyRows(1, 1);
    pasteIntoRows(rows, 1, { start: { row: 0, column: 1 }, cells: [['a']] });
    expect(rows[0]?.answers).toEqual(['']);
  });
});
