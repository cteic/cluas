import {
  Alert,
  Heading,
  Paragraph,
  ProgressStepper,
  Spinner,
  StepItem,
} from '@ogcio/design-system-react';
import { useEffect } from 'react';

import { AnswersStep } from './components/answers-step';
import { KeyStep } from './components/key-step';
import { Layout } from './components/layout';
import { ResultsStep } from './components/results-step';
import { useAppDispatch, useAppSelector } from './hooks';
import { loadKeys, STEPS } from './store';

export function App() {
  const dispatch = useAppDispatch();
  const step = useAppSelector((state) => state.cluas.step);
  const error = useAppSelector((state) => state.cluas.error);
  const waking = useAppSelector((state) => state.cluas.waking);
  const announcement = useAppSelector((state) => state.cluas.announcement);
  // False until the teacher changes step, so the first step does not take focus on page load.
  const navigated = useAppSelector((state) => state.cluas.navigated);

  useEffect(() => {
    void dispatch(loadKeys());
  }, [dispatch]);

  useEffect(() => {
    document.title = `${STEPS[step] ?? 'Mark aural papers'}: Cluas`;
  }, [step]);

  return (
    <Layout>
      <div className="cluas-intro">
        <Heading as="h1" size="xl">
          Mark aural papers
        </Heading>
        <Paragraph size="lg">
          Enter your students' Cluastuiscint answers. Cluas marks them, flags fada and spelling
          slips for you to decide, and shows which questions to re-teach.
        </Paragraph>
      </div>

      <ProgressStepper currentStepIndex={step}>
        {STEPS.map((label) => (
          <StepItem key={label} label={label} />
        ))}
      </ProgressStepper>

      <div role="status" aria-live="polite" className="cluas-visually-hidden">
        {announcement}
      </div>

      {waking ? (
        <div className="cluas-waking">
          <Spinner size="sm" inline />
          <span>Starting the marking service. This takes a few seconds.</span>
        </div>
      ) : null}

      {error ? (
        <Alert variant="danger" title="There is a problem">
          {error}
        </Alert>
      ) : null}

      {step === 0 ? <KeyStep focusOnMount={navigated} /> : null}
      {step === 1 ? <AnswersStep focusOnMount={navigated} /> : null}
      {step === 2 ? <ResultsStep focusOnMount={navigated} /> : null}
    </Layout>
  );
}
