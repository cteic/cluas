import { Alert, Heading, Paragraph, ProgressStepper, StepItem } from '@ogcio/design-system-react';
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

  useEffect(() => {
    void dispatch(loadKeys());
  }, [dispatch]);

  return (
    <Layout>
      <Heading as="h1">Mark aural papers</Heading>
      <Paragraph>Type your students' Cluastuiscint answers once. Cluas marks them, flags fada and spelling slips for you to decide, and shows what to re-teach.</Paragraph>

      <ProgressStepper currentStepIndex={step}>
        {STEPS.map((label) => (
          <StepItem key={label} label={label} />
        ))}
      </ProgressStepper>

      {error ? (
        <Alert variant="danger" title="There is a problem">
          {error}
        </Alert>
      ) : null}

      {step === 0 ? <KeyStep /> : null}
      {step === 1 ? <AnswersStep /> : null}
      {step === 2 ? <ResultsStep /> : null}
    </Layout>
  );
}
