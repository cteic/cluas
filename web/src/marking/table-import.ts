import type { StudentAnswers } from '../api';

/**
 * Splits pasted or uploaded text into rows of cells.
 * Text with tabs is treated as a spreadsheet paste; otherwise as CSV,
 * where a cell in double quotes may contain commas, quotes ("") and line breaks.
 */
export function parseTable(text: string): string[][] {
  const normalised = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  if (normalised === '') {
    return [];
  }
  if (normalised.includes('\t')) {
    return normalised.split('\n').map((line) => line.split('\t').map((cell) => cell.trim()));
  }
  return parseCsv(normalised);
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let isQuoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text.charAt(i);
    if (isQuoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        isQuoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      isQuoted = true;
    } else if (char === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (char === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  row.push(cell.trim());
  rows.push(row);
  return rows;
}

/** A first row whose first cell names the student column is a header, not a student. */
export function withoutHeaderRow(rows: string[][]): string[][] {
  const first = rows[0]?.[0]?.toLowerCase() ?? '';
  return ['student', 'name', 'students', 'dalta'].includes(first) ? rows.slice(1) : rows;
}

/**
 * Writes a block of cells into the grid, starting at the given row and column.
 * Column 0 is the student label; columns 1 onwards are the answers.
 * Rows are added as needed. Cells beyond the last question are ignored.
 */
export interface GridPaste {
  start: { row: number; column: number };
  cells: string[][];
}

export function pasteIntoRows(
  rows: StudentAnswers[],
  questionCount: number,
  { start, cells }: GridPaste
): StudentAnswers[] {
  const next = rows.map((row) => ({ label: row.label, answers: [...row.answers] }));

  cells.forEach((line, offset) => {
    const rowIndex = start.row + offset;
    while (next.length <= rowIndex) {
      next.push({
        label: `S${next.length + 1}`,
        answers: Array.from({ length: questionCount }, () => ''),
      });
    }
    const target = next[rowIndex];
    if (!target) {
      return;
    }
    line.forEach((value, columnOffset) => {
      const column = start.column + columnOffset;
      if (column === 0) {
        target.label = value === '' ? target.label : value;
      } else if (column <= questionCount) {
        target.answers[column - 1] = value;
      }
    });
  });

  return next;
}
