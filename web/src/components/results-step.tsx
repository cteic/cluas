import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import {
  Button,
  Heading,
  Paragraph,
  Table,
  TableBody,
  TableData,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@ogcio/design-system-react';
import { useMemo } from 'react';

import { useAppDispatch, useAppSelector } from '../hooks';
import { toCsv } from '../marking/csv';
import { applyDecisions, classAverage, nearMisses, questionOutcomes } from '../marking/decisions';
import { decisionMade, stepChanged } from '../store';
import { useFocusOnMount } from '../use-focus-on-mount';

const RETEACH_BELOW = 0.5;

function downloadCsv(csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cluas-results.csv';
  link.click();
  URL.revokeObjectURL(url);
}

interface StatProps {
  label: string;
  value: string;
  detail?: string;
}

function Stat({ label, value, detail }: StatProps) {
  return (
    <div className="cluas-stat">
      <dt>{label}</dt>
      <dd>
        <span className="cluas-stat-value">{value}</span>
        {detail ? <span className="cluas-stat-detail">{detail}</span> : null}
      </dd>
    </div>
  );
}

interface ResultsStepProps {
  focusOnMount: boolean;
}

export function ResultsStep({ focusOnMount }: ResultsStepProps) {
  const dispatch = useAppDispatch();
  const marking = useAppSelector((state) => state.cluas.marking);
  const decisions = useAppSelector((state) => state.cluas.decisions);
  const heading = useFocusOnMount<HTMLHeadingElement>(focusOnMount);

  const students = useMemo(
    () => (marking ? applyDecisions(marking, decisions) : []),
    [marking, decisions]
  );
  const pending = useMemo(
    () => (marking ? nearMisses(marking, decisions) : []),
    [marking, decisions]
  );
  const outcomes = useMemo(() => questionOutcomes(students, decisions), [students, decisions]);

  if (!marking) {
    return null;
  }

  const shareCorrect = (correct: number) => (students.length === 0 ? 0 : correct / students.length);
  const toReteach = outcomes.filter(
    (question) => shareCorrect(question.correct) < RETEACH_BELOW
  ).length;
  const undecided = pending.filter((item) => item.decision === undefined).length;

  const questionLabels = students[0]?.results.map((result) => result.label) ?? [];
  const columns: GridColDef[] = [
    { field: 'student', headerName: 'Student', width: 110 },
    ...questionLabels.map((label, index) => ({
      field: `q${index}`,
      headerName: label,
      type: 'number' as const,
      minWidth: 120,
      flex: 1,
    })),
    { field: 'total', headerName: `Total /${marking.totalMarks}`, type: 'number', width: 120 },
  ];
  const rows = students.map((student, index) => ({
    id: index,
    student: student.label,
    total: student.score,
    ...Object.fromEntries(student.results.map((result, q) => [`q${q}`, result.marksAwarded])),
  }));

  return (
    <section aria-labelledby="results-heading" className="cluas-reveal">
      <h2 id="results-heading" ref={heading} tabIndex={-1} className="cluas-step-heading">
        Results
      </h2>
      <Paragraph>
        {students.length} {students.length === 1 ? 'student' : 'students'} marked.
      </Paragraph>

      <dl className="cluas-stats">
        <Stat
          label="Class average"
          value={classAverage(students).toFixed(1)}
          detail={`out of ${marking.totalMarks}`}
        />
        <Stat
          label="Questions to re-teach"
          value={String(toReteach)}
          detail={`of ${outcomes.length}`}
        />
        <Stat
          label="Near misses to check"
          value={String(undecided)}
          detail={`of ${pending.length}`}
        />
      </dl>

      {pending.length > 0 ? (
        <div className="cluas-panel">
          <Heading as="h3" size="sm">
            Check near misses
          </Heading>
          <Paragraph>
            These answers match apart from a fada or one letter. They score zero until you accept
            them.
          </Paragraph>
          <div
            className="cluas-scroll cluas-stack-table"
            role="region"
            aria-label="Near misses"
            tabIndex={0}
          >
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Student</TableHeader>
                  <TableHeader>Question</TableHeader>
                  <TableHeader>Answer</TableHeader>
                  <TableHeader>Why</TableHeader>
                  <TableHeader>Decision</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {pending.map((item) => {
                  const context = `${item.answer} for ${item.student}, ${item.question}`;
                  return (
                    <TableRow key={item.key}>
                      <TableData data-label="Student">{item.student}</TableData>
                      <TableData data-label="Question">
                        <span lang="ga">{item.question}</span>
                      </TableData>
                      <TableData data-label="Answer">
                        <span lang="ga">{item.answer}</span>
                      </TableData>
                      <TableData data-label="Why">
                        <Tag
                          type="warning"
                          text={
                            item.verdict === 'NEAR_MISS_FADA' ? 'Fada missing' : 'Spelling slip'
                          }
                        />
                      </TableData>
                      <TableData data-label="Decision">
                        <div className="cluas-decision">
                          <Button
                            size="sm"
                            variant={item.decision === 'accept' ? 'primary' : 'secondary'}
                            ariaPressed={item.decision === 'accept'}
                            onClick={() =>
                              dispatch(
                                decisionMade({
                                  key: item.key,
                                  decision: 'accept',
                                  student: item.student,
                                })
                              )
                            }
                          >
                            Accept<span className="cluas-visually-hidden"> {context}</span>
                          </Button>
                          <Button
                            size="sm"
                            variant={item.decision === 'reject' ? 'primary' : 'secondary'}
                            ariaPressed={item.decision === 'reject'}
                            onClick={() =>
                              dispatch(
                                decisionMade({
                                  key: item.key,
                                  decision: 'reject',
                                  student: item.student,
                                })
                              )
                            }
                          >
                            Reject<span className="cluas-visually-hidden"> {context}</span>
                          </Button>
                        </div>
                      </TableData>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : null}

      <div className="cluas-panel">
        <Heading as="h3" size="sm">
          Marks by student
        </Heading>
        <div className="cluas-scroll" data-testid="results-grid">
          <DataGrid
            rows={rows}
            columns={columns}
            autoHeight
            disableRowSelectionOnClick
            hideFooter
            aria-label="Marks by student"
          />
        </div>
      </div>

      <div className="cluas-panel">
        <Heading as="h3" size="sm">
          How the class did on each question
        </Heading>
        <Paragraph>
          Fewer than half the class correct means the question is worth re-teaching.
        </Paragraph>
        <div
          className="cluas-scroll cluas-stack-table"
          role="region"
          aria-label="Results by question"
          tabIndex={0}
        >
          <Table>
            <TableHead>
              <TableRow>
                <TableHeader>Question</TableHeader>
                <TableHeader>Correct</TableHeader>
                <TableHeader>Near misses</TableHeader>
                <TableHeader>Action</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {outcomes.map((question) => (
                <TableRow key={question.label}>
                  <TableData data-label="Question">
                    <span lang="ga">{question.label}</span>
                  </TableData>
                  <TableData data-label="Correct">
                    {question.correct} of {students.length}
                  </TableData>
                  <TableData data-label="Near misses">{question.nearMisses}</TableData>
                  <TableData data-label="Action">
                    {shareCorrect(question.correct) < RETEACH_BELOW ? (
                      <Tag type="error" text="Re-teach" />
                    ) : (
                      <Tag type="success" text="OK" />
                    )}
                  </TableData>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="cluas-actions">
        <Button variant="secondary" onClick={() => dispatch(stepChanged(1))}>
          Back to answers
        </Button>
        <Button
          onClick={() => {
            downloadCsv(toCsv(students, marking.totalMarks));
          }}
        >
          Download CSV
        </Button>
      </div>
    </section>
  );
}
