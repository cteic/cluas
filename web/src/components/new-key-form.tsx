import {
  Alert,
  Button,
  FormField,
  FormFieldError,
  FormFieldHint,
  FormFieldLabel,
  Heading,
  InputText,
  Paragraph,
  TextArea,
} from '@ogcio/design-system-react';
import { useRef, useState, type ChangeEvent, type RefObject, type SyntheticEvent } from 'react';

import { useAppDispatch } from '../hooks';
import { parseKey } from '../marking/parse-key';
import { saveKey } from '../store';

const KEY_EXAMPLE = '1. Cén áit a bhfuil Seán ag obair? | 2 | san ospidéal; ospidéal';

interface FieldErrors {
  title?: string;
  questions: string[];
}

interface ErrorSummaryProps {
  errors: FieldErrors;
  summary: RefObject<HTMLDivElement | null>;
}

function ErrorSummary({ errors, summary }: ErrorSummaryProps) {
  return (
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
  );
}

interface TitleFieldProps {
  title: string;
  error: string | undefined;
  onChange: (title: string) => void;
}

function TitleField({ title, error, onChange }: TitleFieldProps) {
  return (
    <FormField>
      <FormFieldLabel htmlFor="key-title" text="Title" />
      {error ? <FormFieldError text={error} /> : null}
      <InputText
        id="key-title"
        value={title}
        aria-invalid={error ? true : undefined}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          onChange(event.target.value);
        }}
      />
    </FormField>
  );
}

interface QuestionsFieldProps {
  text: string;
  errors: string[];
  onChange: (text: string) => void;
}

function QuestionsField({ text, errors, onChange }: QuestionsFieldProps) {
  return (
    <FormField>
      <FormFieldLabel htmlFor="key-text" text="Questions" />
      <FormFieldHint text="One question per line: label | marks | accepted answers, separated by semicolons." />
      <p className="cluas-example">
        For example: <code lang="ga">{KEY_EXAMPLE}</code>
      </p>
      {errors.length > 0 ? <FormFieldError text={errors.join('. ')} /> : null}
      <TextArea
        id="key-text"
        rows={6}
        lang="ga"
        spellCheck={false}
        value={text}
        aria-invalid={errors.length > 0 ? true : undefined}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
          onChange(event.target.value);
        }}
      />
    </FormField>
  );
}

export function NewKeyForm() {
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

      {hasErrors ? <ErrorSummary errors={errors} summary={summary} /> : null}

      <TitleField title={title} error={errors.title} onChange={setTitle} />
      <QuestionsField text={text} errors={errors.questions} onChange={setText} />
      <Button type="submit" variant="secondary">
        Save answer key
      </Button>
    </form>
  );
}
