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
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import { useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks';
import { toCsv } from '../marking/csv';
import { applyDecisions, classAverage, nearMisses, questionOutcomes } from '../marking/decisions';
import { decisionMade, stepChanged } from '../store';

const RETEACH_BELOW = 0.5;

function downloadCsv(csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cluas-results.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export function ResultsStep() {
  const dispatch = useAppDispatch();
  const marking = useAppSelector((state) => state.cluas.marking);
  const decisions = useAppSelector((state) => state.cluas.decisions);

  const students = useMemo(() => (marking ? applyDecisions(marking, decisions) : []), [marking, decisions]);
  const pending = useMemo(() => (marking ? nearMisses(marking, decisions) : []), [marking, decisions]);
  const outcomes = useMemo(() => questionOutcomes(students, decisions), [students, decisions]);

  if (!marking) {
    return null;
  }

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
    <section aria-labelledby="results-heading">
      <Heading as="h2" id="results-heading">
        Results
      </Heading>
      <Paragraph>
        {students.length} students marked. Class average: {classAverage(students).toFixed(1)} out of{' '}
        {marking.totalMarks}.
      </Paragraph>

      {pending.length > 0 ? (
        <>
          <Heading as="h3">Check near misses</Heading>
          <Paragraph>
            These answers match apart from a fada or one letter. They score zero until you accept them.
          </Paragraph>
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
              {pending.map((item) => (
                <TableRow key={item.key}>
                  <TableData>{item.student}</TableData>
                  <TableData>{item.question}</TableData>
                  <TableData>{item.answer}</TableData>
                  <TableData>
                    <Tag type="warning" text={item.verdict === 'NEAR_MISS_FADA' ? 'Fada' : 'Spelling'} />
                  </TableData>
                  <TableData>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <Button
                        size="sm"
                        variant={item.decision === 'accept' ? 'primary' : 'secondary'}
                        aria-pressed={item.decision === 'accept'}
                        onClick={() => dispatch(decisionMade({ key: item.key, decision: 'accept' }))}
                      >
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant={item.decision === 'reject' ? 'primary' : 'secondary'}
                        aria-pressed={item.decision === 'reject'}
                        onClick={() => dispatch(decisionMade({ key: item.key, decision: 'reject' }))}
                      >
                        Reject
                      </Button>
                    </div>
                  </TableData>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      ) : null}

      <Heading as="h3">Marks by student</Heading>
      <div style={{ width: '100%' }} data-testid="results-grid">
        <DataGrid rows={rows} columns={columns} autoHeight disableRowSelectionOnClick hideFooter />
      </div>

      <Heading as="h3">How the class did on each question</Heading>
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
          {outcomes.map((question) => {
            const share = students.length === 0 ? 0 : question.correct / students.length;
            return (
              <TableRow key={question.label}>
                <TableData>{question.label}</TableData>
                <TableData>
                  {question.correct} of {students.length}
                </TableData>
                <TableData>{question.nearMisses}</TableData>
                <TableData>
                  {share < RETEACH_BELOW ? <Tag type="error" text="Re-teach" /> : <Tag type="success" text="OK" />}
                </TableData>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
        <Button variant="secondary" onClick={() => dispatch(stepChanged(1))}>
          Back to answers
        </Button>
        <Button onClick={() => downloadCsv(toCsv(students, marking.totalMarks))}>Download CSV</Button>
      </div>
    </section>
  );
}
