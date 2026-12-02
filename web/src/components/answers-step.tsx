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

import { useAppDispatch, useAppSelector } from '../hooks';
import { parseTable, withoutHeaderRow } from '../marking/table-import';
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

interface AnswersStepProps {
  focusOnMount: boolean;
}

export function AnswersStep({ focusOnMount }: AnswersStepProps) {
  const dispatch = useAppDispatch();
  const key = useAppSelector((state) => selectedKey(state.cluas));
  const rows = useAppSelector((state) => state.cluas.rows);
  const status = useAppSelector((state) => state.cluas.markingStatus);
  const heading = useFocusOnMount<HTMLHeadingElement>(focusOnMount);

  if (!key) {
    return null;
  }

  // A paste of more than one cell, from a spreadsheet or a form export, fills the grid from this cell.
  function handlePaste(event: ClipboardEvent<HTMLInputElement>, row: number, column: number) {
    const text = event.clipboardData.getData('text/plain');
    if (!text.includes('\t') && !text.includes('\n')) {
      return;
    }
    event.preventDefault();
    dispatch(gridPasted({ start: { row, column }, cells: parseTable(text) }));
  }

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
    <section aria-labelledby="answers-heading" className="cluas-reveal">
      <div className="cluas-panel">
        <h2 id="answers-heading" ref={heading} tabIndex={-1} className="cluas-step-heading">
          Enter each student's answers
        </h2>
        <Paragraph>
          Type what each student wrote, or paste rows from a spreadsheet. Use Tab to move between
          boxes. Empty rows are skipped.
        </Paragraph>

        <div className="cluas-import">
          <FormField>
            <FormFieldLabel
              htmlFor="answers-file"
              text="Import answers from a CSV file (optional)"
            />
            <FormFieldHint text="One row per student: initials first, then one column per question. A Microsoft Forms or Google Forms export works. The file stays on your computer." />
            <InputFile
              id="answers-file"
              accept=".csv,text/csv"
              onChange={(event) => void handleFile(event.target)}
            />
          </FormField>
        </div>
      </div>

      <div className="cluas-scroll" role="region" aria-labelledby="answers-grid-label" tabIndex={0}>
        <p id="answers-grid-label" className="cluas-visually-hidden">
          Student answers, {rows.length} students by {key.questions.length} questions
        </p>
        <Table className="answer-grid">
          <TableHead>
            <TableRow>
              <TableHeader>Student</TableHeader>
              {key.questions.map((question) => (
                <TableHeader key={question.label}>
                  <span lang="ga">{question.label}</span>
                </TableHeader>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                <TableData>
                  <InputText
                    aria-label={`Student ${rowIndex + 1} label`}
                    autoComplete="off"
                    value={row.label}
                    onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
                      handlePaste(event, rowIndex, 0);
                    }}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      dispatch(labelChanged({ row: rowIndex, value: event.target.value }))
                    }
                  />
                </TableData>
                {key.questions.map((question, questionIndex) => (
                  <TableData key={question.label}>
                    <InputText
                      aria-label={`${row.label || `Student ${rowIndex + 1}`}, ${question.label}`}
                      lang="ga"
                      autoComplete="off"
                      spellCheck={false}
                      value={row.answers[questionIndex] ?? ''}
                      onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
                        handlePaste(event, rowIndex, questionIndex + 1);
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
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="cluas-actions">
        <Button variant="secondary" onClick={() => dispatch(stepChanged(0))}>
          Back
        </Button>
        <Button variant="secondary" onClick={() => dispatch(rowAdded())}>
          Add a student
        </Button>
        <Button
          disabled={status === 'loading'}
          onClick={() => void dispatch(submitForMarking({ keyId: key.id, rows }))}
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
    </section>
  );
}
