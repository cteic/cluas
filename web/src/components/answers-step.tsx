import {
  Button,
  Heading,
  InputText,
  Paragraph,
  Table,
  TableBody,
  TableData,
  TableHead,
  TableHeader,
  TableRow,
} from '@ogcio/design-system-react';
import type { ChangeEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks';
import { answerChanged, labelChanged, rowAdded, selectedKey, stepChanged, submitForMarking } from '../store';

export function AnswersStep() {
  const dispatch = useAppDispatch();
  const key = useAppSelector((state) => selectedKey(state.cluas));
  const rows = useAppSelector((state) => state.cluas.rows);
  const status = useAppSelector((state) => state.cluas.markingStatus);

  if (!key) {
    return null;
  }

  return (
    <section aria-labelledby="answers-heading">
      <Heading as="h2" id="answers-heading">
        Enter each student's answers
      </Heading>
      <Paragraph>
        Type what each student wrote. Use Tab to move to the next box. Use initials or numbers for students, not full
        names. Empty rows are skipped.
      </Paragraph>

      <div style={{ overflowX: 'auto' }}>
        <Table className="answer-grid">
          <TableHead>
            <TableRow>
              <TableHeader>Student</TableHeader>
              {key.questions.map((question) => (
                <TableHeader key={question.label}>{question.label}</TableHeader>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                <TableData>
                  <InputText
                    aria-label={`Student ${rowIndex + 1} label`}
                    value={row.label}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      dispatch(labelChanged({ row: rowIndex, value: event.target.value }))
                    }
                  />
                </TableData>
                {key.questions.map((question, questionIndex) => (
                  <TableData key={question.label}>
                    <InputText
                      aria-label={`${row.label}, ${question.label}`}
                      value={row.answers[questionIndex] ?? ''}
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        dispatch(answerChanged({ row: rowIndex, question: questionIndex, value: event.target.value }))
                      }
                    />
                  </TableData>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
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
          Mark answers
        </Button>
      </div>
    </section>
  );
}
