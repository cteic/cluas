import {
  Alert,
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
  TextArea,
} from '@ogcio/design-system-react';
import { useRef, useState, type ChangeEvent, type SyntheticEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../hooks';
import { parseKey } from '../marking/parse-key';
import { keySelected, saveKey, selectedKey, startEntering } from '../store';
import { useFocusOnMount } from '../use-focus-on-mount';
import { Loader } from './loader';

const KEY_EXAMPLE = '1. Cén áit a bhfuil Seán ag obair? | 2 | san ospidéal; ospidéal';
const MAX_STUDENTS = 60;

interface FieldErrors {
  title?: string;
  questions: string[];
}

function NewKeyForm() {
  const dispatch = useAppDispatch();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({ questions: [] });
  const summary = useRef<HTMLDivElement>(null);
  const hasErrors = errors.title !== undefined || errors.questions.length > 0;

  function handleSave(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseKey(text);
    const next: FieldErrors = {
      title: title.trim() === '' ? 'Give the key a title' : undefined,
      questions: parsed.errors,
    };
    setErrors(next);
    if (next.title === undefined && next.questions.length === 0) {
      void dispatch(saveKey({ title: title.trim(), questions: parsed.questions }));
      setTitle('');
      setText('');
      return;
    }
    // Wait for the summary to render, then move focus to it, as the design system's error pattern does.
    requestAnimationFrame(() => summary.current?.focus());
  }

  return (
    <form
      noValidate
      onSubmit={handleSave}
      aria-labelledby="new-key-heading"
      className="cluas-panel"
    >
      <Heading as="h2" size="md" id="new-key-heading">
        Add a new answer key
      </Heading>
      <Paragraph>Type a key once and reuse it with every class that sits the test.</Paragraph>

      {hasErrors ? (
        <div ref={summary} tabIndex={-1} className="cluas-error-summary">
          <Alert variant="danger" title="There is a problem with the answer key">
            <ul>
              {errors.title ? (
                <li>
                  <a href="#key-title">{errors.title}</a>
                </li>
              ) : null}
              {errors.questions.map((message) => (
                <li key={message}>
                  <a href="#key-text">{message}</a>
                </li>
              ))}
            </ul>
          </Alert>
        </div>
      ) : null}

      <FormField>
        <FormFieldLabel htmlFor="key-title" text="Title" />
        {errors.title ? <FormFieldError text={errors.title} /> : null}
        <InputText
          id="key-title"
          value={title}
          aria-invalid={errors.title ? true : undefined}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            setTitle(event.target.value);
          }}
        />
      </FormField>
      <FormField>
        <FormFieldLabel htmlFor="key-text" text="Questions" />
        <FormFieldHint text="One question per line: label | marks | accepted answers, separated by semicolons." />
        <p className="cluas-example">
          For example: <code lang="ga">{KEY_EXAMPLE}</code>
        </p>
        {errors.questions.length > 0 ? <FormFieldError text={errors.questions.join('. ')} /> : null}
        <TextArea
          id="key-text"
          rows={6}
          lang="ga"
          spellCheck={false}
          value={text}
          aria-invalid={errors.questions.length > 0 ? true : undefined}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
            setText(event.target.value);
          }}
        />
      </FormField>
      <Button type="submit" variant="secondary">
        Save answer key
      </Button>
    </form>
  );
}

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

interface KeyStepProps {
  focusOnMount: boolean;
}

export function KeyStep({ focusOnMount }: KeyStepProps) {
  const dispatch = useAppDispatch();
  const keys = useAppSelector((state) => state.cluas.keys);
  const keysStatus = useAppSelector((state) => state.cluas.keysStatus);
  const key = useAppSelector((state) => selectedKey(state.cluas));
  const [students, setStudents] = useState('5');
  const [studentsError, setStudentsError] = useState<string | null>(null);
  const heading = useFocusOnMount<HTMLHeadingElement>(focusOnMount);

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
    <div className="cluas-columns">
      <section aria-labelledby="key-heading" className="cluas-column-main cluas-reveal">
        <div className="cluas-panel">
          <h2 id="key-heading" ref={heading} tabIndex={-1} className="cluas-step-heading">
            Choose an answer key
          </h2>
          <Paragraph>Pick a saved key, or add a new one below.</Paragraph>

          {keysStatus === 'loading' && keys.length === 0 ? (
            <Loader message="Loading answer keys" />
          ) : null}

          <FormField>
            <FormFieldLabel htmlFor="key-select" text="Answer key" />
            {/* The native select suits screen readers better than SelectNext's custom widget. */}
            {/* eslint-disable-next-line @typescript-eslint/no-deprecated */}
            <Select
              id="key-select"
              value={key ? String(key.id) : ''}
              disabled={keysStatus === 'loading' && keys.length === 0}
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

          {key ? (
            <div className="cluas-key-preview">
              <p className="cluas-key-preview-title">
                {key.questions.length} questions, {key.totalMarks} marks
              </p>
              <ol>
                {key.questions.map((question) => (
                  <li key={question.label}>
                    <span lang="ga">{question.label}</span>{' '}
                    <span className="cluas-muted">
                      ({question.marks} {question.marks === 1 ? 'mark' : 'marks'})
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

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
          <Button disabled={!key} onClick={handleStart}>
            Start entering answers
          </Button>
        </div>

        <NewKeyForm />
      </section>

      <HowItWorks />
    </div>
  );
}
