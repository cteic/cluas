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
import {
  applyDecisions,
  classAverage,
  nearMisses,
  questionOutcomes,
  type PendingNearMiss,
  type QuestionOutcome,
} from '../marking/decisions';
import type { StudentResult } from '../marking/types';
import { stepChanged } from '../store';
import { useFocusOnMount } from '../use-focus-on-mount';
import { NearMissPanel } from './near-miss-panel';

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

function shareCorrect(correct: number, studentCount: number): number {
  return studentCount === 0 ? 0 : correct / studentCount;
}

interface MarksGridProps {
  students: StudentResult[];
  totalMarks: number;
}

function MarksGrid({ students, totalMarks }: MarksGridProps) {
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
    { field: 'total', headerName: `Total /${totalMarks}`, type: 'number', width: 120 },
  ];
  const rows = students.map((student, index) => ({
    id: index,
    student: student.label,
    total: student.score,
    ...Object.fromEntries(student.results.map((result, q) => [`q${q}`, result.marksAwarded])),
  }));

  return (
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
  );
}

interface QuestionPanelProps {
  outcomes: QuestionOutcome[];
  studentCount: number;
}

function QuestionPanel({ outcomes, studentCount }: QuestionPanelProps) {
  return (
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
                  {question.correct} of {studentCount}
                </TableData>
                <TableData data-label="Near misses">{question.nearMisses}</TableData>
                <TableData data-label="Action">
                  {shareCorrect(question.correct, studentCount) < RETEACH_BELOW ? (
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
  );
}

interface ResultsSummaryProps {
  students: StudentResult[];
  totalMarks: number;
  outcomes: QuestionOutcome[];
  pending: PendingNearMiss[];
}

function ResultsSummary({ students, totalMarks, outcomes, pending }: ResultsSummaryProps) {
  const toReteach = outcomes.filter(
    (question) => shareCorrect(question.correct, students.length) < RETEACH_BELOW
  ).length;
  const undecided = pending.filter((item) => item.decision === undefined).length;

  return (
    <dl className="cluas-stats">
      <Stat
        label="Class average"
        value={classAverage(students).toFixed(1)}
        detail={`out of ${totalMarks}`}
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
  );
}

interface ResultsStepProps {
  focusOnMount: boolean;
}

/** Works out the results from the marking and the teacher's near-miss decisions. */
function useResults() {
  const marking = useAppSelector((state) => state.cluas.marking);
  const decisions = useAppSelector((state) => state.cluas.decisions);

  const students = useMemo(
    () => (marking ? applyDecisions(marking, decisions) : []),
    [marking, decisions]
  );
  const pending = useMemo(
    () => (marking ? nearMisses(marking, decisions) : []),
    [marking, decisions]
  );
  const outcomes = useMemo(() => questionOutcomes(students, decisions), [students, decisions]);

  return { marking, students, pending, outcomes };
}

export function ResultsStep({ focusOnMount }: ResultsStepProps) {
  const dispatch = useAppDispatch();
  const heading = useFocusOnMount<HTMLHeadingElement>(focusOnMount);
  const { marking, students, pending, outcomes } = useResults();

  if (!marking) {
    return null;
  }

  return (
    <section aria-labelledby="results-heading" className="cluas-reveal">
      <h2 id="results-heading" ref={heading} tabIndex={-1} className="cluas-step-heading">
        Results
      </h2>
      <Paragraph>
        {students.length} {students.length === 1 ? 'student' : 'students'} marked.
      </Paragraph>

      <ResultsSummary
        students={students}
        totalMarks={marking.totalMarks}
        outcomes={outcomes}
        pending={pending}
      />

      {pending.length > 0 ? <NearMissPanel pending={pending} /> : null}
      <MarksGrid students={students} totalMarks={marking.totalMarks} />
      <QuestionPanel outcomes={outcomes} studentCount={students.length} />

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
