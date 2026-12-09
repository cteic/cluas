import {
  Button,
  FormField,
  FormFieldHint,
  FormFieldLabel,
  InputFile,
  InputText,
  Paragraph,
  Spinner,
  Table,
  TableBody,
  TableData,
  TableHead,
  TableHeader,
  TableRow,
} from '@ogcio/design-system-react';
import type { ChangeEvent, ClipboardEvent } from 'react';

import type { StudentAnswers } from '../api';
import { useAppDispatch, useAppSelector } from '../hooks';
import { parseTable, withoutHeaderRow } from '../marking/table-import';
import type { AnswerKey } from '../marking/types';
import {
  answerChanged,
  gridPasted,
  labelChanged,
  rowAdded,
  rowsImported,
  selectedKey,
  stepChanged,
  submitForMarking,
} from '../store';
import { useFocusOnMount } from '../use-focus-on-mount';

interface CellPosition {
  row: number;
  column: number;
}

// A paste of more than one cell, from a spreadsheet or a form export, fills the grid from this cell.
function usePasteHandler() {
  const dispatch = useAppDispatch();
  return function handlePaste(event: ClipboardEvent<HTMLInputElement>, start: CellPosition) {
    const text = event.clipboardData.getData('text/plain');
    if (!text.includes('\t') && !text.includes('\n')) {
      return;
    }
    event.preventDefault();
    dispatch(gridPasted({ start, cells: parseTable(text) }));
  };
}

function ImportPanel() {
  const dispatch = useAppDispatch();

  // The design system types the file input without its `type` property, so take only what is needed.
  async function handleFile(input: { files: FileList | null; value: string }) {
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const cells = withoutHeaderRow(parseTable(await file.text()));
    dispatch(rowsImported({ cells, fileName: file.name }));
    input.value = '';
  }

  return (
    <div className="cluas-import">
      <FormField>
        <FormFieldLabel htmlFor="answers-file" text="Import answers from a CSV file (optional)" />
        <FormFieldHint text="One row per student: initials first, then one column per question. A Microsoft Forms or Google Forms export works. The file stays on your computer." />
        <InputFile
          id="answers-file"
          accept=".csv,text/csv"
          onChange={(event) => void handleFile(event.target)}
        />
      </FormField>
    </div>
  );
}

interface AnswerRowProps {
  answerKey: AnswerKey;
  row: StudentAnswers;
  rowIndex: number;
}

function AnswerRow({ answerKey, row, rowIndex }: AnswerRowProps) {
  const dispatch = useAppDispatch();
  const handlePaste = usePasteHandler();
  return (
    <TableRow>
      <TableData>
        <InputText
          aria-label={`Student ${rowIndex + 1} label`}
          autoComplete="off"
          value={row.label}
          onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
            handlePaste(event, { row: rowIndex, column: 0 });
          }}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            dispatch(labelChanged({ row: rowIndex, value: event.target.value }))
          }
        />
      </TableData>
      {answerKey.questions.map((question, questionIndex) => (
        <TableData key={question.label}>
          <InputText
            aria-label={`${row.label || `Student ${rowIndex + 1}`}, ${question.label}`}
            lang="ga"
            autoComplete="off"
            spellCheck={false}
            value={row.answers[questionIndex] ?? ''}
            onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
              handlePaste(event, { row: rowIndex, column: questionIndex + 1 });
            }}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              dispatch(
                answerChanged({
                  row: rowIndex,
                  question: questionIndex,
                  value: event.target.value,
                })
              )
            }
          />
        </TableData>
      ))}
    </TableRow>
  );
}

interface AnswerGridProps {
  answerKey: AnswerKey;
  rows: StudentAnswers[];
}

function AnswerGrid({ answerKey, rows }: AnswerGridProps) {
  return (
    <div className="cluas-scroll" role="region" aria-labelledby="answers-grid-label" tabIndex={0}>
      <p id="answers-grid-label" className="cluas-visually-hidden">
        Student answers, {rows.length} students by {answerKey.questions.length} questions
      </p>
      <Table className="answer-grid">
        <TableHead>
          <TableRow>
            <TableHeader>Student</TableHeader>
            {answerKey.questions.map((question) => (
              <TableHeader key={question.label}>
                <span lang="ga">{question.label}</span>
              </TableHeader>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, rowIndex) => (
            <AnswerRow key={rowIndex} answerKey={answerKey} row={row} rowIndex={rowIndex} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

interface AnswersActionsProps {
  answerKey: AnswerKey;
  rows: StudentAnswers[];
}

function AnswersActions({ answerKey, rows }: AnswersActionsProps) {
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.cluas.markingStatus);
  return (
    <div className="cluas-actions">
      <Button variant="secondary" onClick={() => dispatch(stepChanged(0))}>
        Back
      </Button>
      <Button variant="secondary" onClick={() => dispatch(rowAdded())}>
        Add a student
      </Button>
      <Button
        disabled={status === 'loading'}
        onClick={() => void dispatch(submitForMarking({ keyId: answerKey.id, rows }))}
      >
        {status === 'loading' ? (
          <span className="cluas-button-busy">
            <Spinner size="sm" inline />
            Marking
          </span>
        ) : (
          'Mark answers'
        )}
      </Button>
    </div>
  );
}

interface AnswersStepProps {
  focusOnMount: boolean;
}

export function AnswersStep({ focusOnMount }: AnswersStepProps) {
  const key = useAppSelector((state) => selectedKey(state.cluas));
  const rows = useAppSelector((state) => state.cluas.rows);
  const heading = useFocusOnMount<HTMLHeadingElement>(focusOnMount);

  if (!key) {
    return null;
  }

  return (
    <section aria-labelledby="answers-heading" className="cluas-reveal">
      <div className="cluas-panel">
        <h2 id="answers-heading" ref={heading} tabIndex={-1} className="cluas-step-heading">
          Enter each student's answers
        </h2>
        <Paragraph>
          Type what each student wrote, or paste rows from a spreadsheet. Use Tab to move between
          boxes. Empty rows are skipped.
        </Paragraph>
        <ImportPanel />
      </div>

      <AnswerGrid answerKey={key} rows={rows} />
      <AnswersActions answerKey={key} rows={rows} />
    </section>
  );
}
