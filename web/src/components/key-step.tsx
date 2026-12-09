import {
  Button,
  FormField,
  FormFieldError,
  FormFieldHint,
  FormFieldLabel,
  Heading,
  InputText,
  InsetText,
  Paragraph,
  Select,
  SelectItem,
} from '@ogcio/design-system-react';
import { useState, type ChangeEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../hooks';
import type { AnswerKey } from '../marking/types';
import { keySelected, selectedKey, startEntering } from '../store';
import { useFocusOnMount } from '../use-focus-on-mount';
import { Loader } from './loader';
import { NewKeyForm } from './new-key-form';

const MAX_STUDENTS = 60;

function HowItWorks() {
  return (
    <aside aria-labelledby="how-heading" className="cluas-aside">
      <Heading as="h2" size="sm" id="how-heading">
        How Cluas marks
      </Heading>
      <dl className="cluas-verdicts">
        <dt>Correct</dt>
        <dd>Matches an accepted answer. Capitals, spacing and punctuation are ignored.</dd>
        <dt>Fada missing</dt>
        <dd>
          Right apart from a fada, such as <span lang="ga">ospideal</span>. You decide.
        </dd>
        <dt>Spelling slip</dt>
        <dd>One letter out, in an answer of five letters or more. You decide.</dd>
        <dt>Incorrect or blank</dt>
        <dd>Scores zero.</dd>
      </dl>
      <InsetText>
        Answers are marked and sent back. Cluas does not store them. Use initials or numbers for
        students, never full names.
      </InsetText>
    </aside>
  );
}

function KeyPicker() {
  const dispatch = useAppDispatch();
  const keys = useAppSelector((state) => state.cluas.keys);
  const keysStatus = useAppSelector((state) => state.cluas.keysStatus);
  const key = useAppSelector((state) => selectedKey(state.cluas));
  const isLoading = keysStatus === 'loading' && keys.length === 0;

  return (
    <>
      {isLoading ? <Loader message="Loading answer keys" /> : null}

      <FormField>
        <FormFieldLabel htmlFor="key-select" text="Answer key" />
        {/* The native select suits screen readers better than SelectNext's custom widget. */}
        {/* eslint-disable-next-line @typescript-eslint/no-deprecated */}
        <Select
          id="key-select"
          value={key ? String(key.id) : ''}
          disabled={isLoading}
          onChange={(event: ChangeEvent<HTMLSelectElement>) =>
            dispatch(keySelected(Number(event.target.value)))
          }
        >
          {keys.length === 0 ? <SelectItem value="">Loading answer keys</SelectItem> : null}
          {keys.map((item) => (
            <SelectItem key={item.id} value={String(item.id)}>
              {item.title} ({item.questions.length} questions, {item.totalMarks} marks)
            </SelectItem>
          ))}
        </Select>
      </FormField>
    </>
  );
}

interface KeyPreviewProps {
  answerKey: AnswerKey;
}

function KeyPreview({ answerKey }: KeyPreviewProps) {
  return (
    <div className="cluas-key-preview">
      <p className="cluas-key-preview-title">
        {answerKey.questions.length} questions, {answerKey.totalMarks} marks
      </p>
      <ol>
        {answerKey.questions.map((question) => (
          <li key={question.label}>
            <span lang="ga">{question.label}</span>{' '}
            <span className="cluas-muted">
              ({question.marks} {question.marks === 1 ? 'mark' : 'marks'})
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

interface StartEnteringProps {
  canStart: boolean;
}

function StartEntering({ canStart }: StartEnteringProps) {
  const dispatch = useAppDispatch();
  const [students, setStudents] = useState('5');
  const [studentsError, setStudentsError] = useState<string | null>(null);

  function handleStart() {
    const count = Number(students);
    if (!Number.isInteger(count) || count < 1 || count > MAX_STUDENTS) {
      setStudentsError(`Enter a whole number from 1 to ${MAX_STUDENTS}`);
      return;
    }
    setStudentsError(null);
    dispatch(startEntering({ students: count }));
  }

  return (
    <>
      <FormField>
        <FormFieldLabel htmlFor="student-count" text="Number of students" />
        <FormFieldHint text="You can add more students on the next step." />
        {studentsError ? <FormFieldError text={studentsError} /> : null}
        <InputText
          id="student-count"
          inputMode="numeric"
          autoComplete="off"
          className="cluas-input-short"
          value={students}
          aria-invalid={studentsError ? true : undefined}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            setStudents(event.target.value);
          }}
        />
      </FormField>
      <Button disabled={!canStart} onClick={handleStart}>
        Start entering answers
      </Button>
    </>
  );
}

interface KeyStepProps {
  focusOnMount: boolean;
}

export function KeyStep({ focusOnMount }: KeyStepProps) {
  const key = useAppSelector((state) => selectedKey(state.cluas));
  const heading = useFocusOnMount<HTMLHeadingElement>(focusOnMount);

  return (
    <div className="cluas-columns">
      <section aria-labelledby="key-heading" className="cluas-column-main cluas-reveal">
        <div className="cluas-panel">
          <h2 id="key-heading" ref={heading} tabIndex={-1} className="cluas-step-heading">
            Choose an answer key
          </h2>
          <Paragraph>Pick a saved key, or add a new one below.</Paragraph>
          <KeyPicker />
          {key ? <KeyPreview answerKey={key} /> : null}
          <StartEntering canStart={key !== undefined} />
        </div>

        <NewKeyForm />
      </section>

      <HowItWorks />
    </div>
  );
}
