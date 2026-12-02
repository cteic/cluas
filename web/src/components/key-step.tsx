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
  Select,
  SelectItem,
  TextArea,
} from '@ogcio/design-system-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks';
import { parseKey } from '../marking/parse-key';
import { keySelected, saveKey, selectedKey, startEntering } from '../store';

const KEY_EXAMPLE = '1. Cén áit a bhfuil Seán ag obair? | 2 | san ospidéal; ospidéal';

function NewKeyForm() {
  const dispatch = useAppDispatch();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseKey(text);
    const problems = title.trim() === '' ? ['Give the key a title', ...parsed.errors] : parsed.errors;
    setErrors(problems);
    if (problems.length === 0) {
      void dispatch(saveKey({ title: title.trim(), questions: parsed.questions }));
      setTitle('');
      setText('');
    }
  }

  return (
    <form noValidate onSubmit={handleSave} aria-labelledby="new-key-heading">
      <Heading as="h3" id="new-key-heading">
        Add a new answer key
      </Heading>
      <FormField>
        <FormFieldLabel htmlFor="key-title" text="Title" />
        <InputText
          id="key-title"
          value={title}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setTitle(event.target.value)}
        />
      </FormField>
      <FormField>
        <FormFieldLabel htmlFor="key-text" text="Questions" />
        <FormFieldHint text={`One question per line: label | marks | accepted answers separated by ;  For example: ${KEY_EXAMPLE}`} />
        {errors.length > 0 ? <FormFieldError text={errors.join('. ')} /> : null}
        <TextArea
          id="key-text"
          rows={6}
          value={text}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setText(event.target.value)}
        />
      </FormField>
      <Button type="submit" variant="secondary">
        Save answer key
      </Button>
    </form>
  );
}

export function KeyStep() {
  const dispatch = useAppDispatch();
  const keys = useAppSelector((state) => state.cluas.keys);
  const key = useAppSelector((state) => selectedKey(state.cluas));
  const [students, setStudents] = useState('5');

  return (
    <section aria-labelledby="key-heading">
      <Heading as="h2" id="key-heading">
        Choose an answer key
      </Heading>
      <Paragraph>Pick a saved key, or add one below. Keys are saved so you can reuse them with the next class.</Paragraph>

      <FormField>
        <FormFieldLabel htmlFor="key-select" text="Answer key" />
        <Select
          id="key-select"
          value={key ? String(key.id) : ''}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => dispatch(keySelected(Number(event.target.value)))}
        >
          {keys.map((item) => (
            <SelectItem key={item.id} value={String(item.id)}>
              {item.title} ({item.questions.length} questions, {item.totalMarks} marks)
            </SelectItem>
          ))}
        </Select>
      </FormField>

      {key ? (
        <Alert variant="info" title={key.title}>
          {key.questions.map((question) => `${question.label} (${question.marks})`).join(' · ')}
        </Alert>
      ) : null}

      <FormField>
        <FormFieldLabel htmlFor="student-count" text="Number of students" />
        <InputText
          id="student-count"
          type="number"
          min={1}
          max={60}
          value={students}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setStudents(event.target.value)}
        />
      </FormField>
      <Button onClick={() => dispatch(startEntering({ students: Math.max(1, Number(students) || 1) }))}>
        Start entering answers
      </Button>

      <hr />
      <NewKeyForm />
    </section>
  );
}
