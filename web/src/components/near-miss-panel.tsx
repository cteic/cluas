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

import { useAppDispatch } from '../hooks';
import type { Decision, PendingNearMiss } from '../marking/decisions';
import { decisionMade } from '../store';

interface DecisionButtonProps {
  item: PendingNearMiss;
  decision: Decision;
  label: string;
  context: string;
}

function DecisionButton({ item, decision, label, context }: DecisionButtonProps) {
  const dispatch = useAppDispatch();
  return (
    <Button
      size="sm"
      variant={item.decision === decision ? 'primary' : 'secondary'}
      ariaPressed={item.decision === decision}
      onClick={() =>
        dispatch(
          decisionMade({
            key: item.key,
            decision,
            student: item.student,
          })
        )
      }
    >
      {label}
      <span className="cluas-visually-hidden"> {context}</span>
    </Button>
  );
}

interface NearMissRowProps {
  item: PendingNearMiss;
}

function NearMissRow({ item }: NearMissRowProps) {
  const context = `${item.answer} for ${item.student}, ${item.question}`;
  return (
    <TableRow>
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
          text={item.verdict === 'NEAR_MISS_FADA' ? 'Fada missing' : 'Spelling slip'}
        />
      </TableData>
      <TableData data-label="Decision">
        <div className="cluas-decision">
          <DecisionButton item={item} decision="accept" label="Accept" context={context} />
          <DecisionButton item={item} decision="reject" label="Reject" context={context} />
        </div>
      </TableData>
    </TableRow>
  );
}

interface NearMissPanelProps {
  pending: PendingNearMiss[];
}

export function NearMissPanel({ pending }: NearMissPanelProps) {
  return (
    <div className="cluas-panel">
      <Heading as="h3" size="sm">
        Check near misses
      </Heading>
      <Paragraph>
        These answers match apart from a fada or one letter. They score zero until you accept them.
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
            {pending.map((item) => (
              <NearMissRow key={item.key} item={item} />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
