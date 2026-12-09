import { Alert, Heading, Paragraph, ProgressStepper, StepItem } from '@ogcio/design-system-react';
import { useEffect } from 'react';

import { AnswersStep } from './components/answers-step';
import { KeyStep } from './components/key-step';
import { Layout } from './components/layout';
import { Loader } from './components/loader';
import { ResultsStep } from './components/results-step';
import { NotFound, ServiceUnavailable } from './components/status-pages';
import { useAppDispatch, useAppSelector } from './hooks';
import { loadKeys, STEPS } from './store';

function MarkingService() {
  const dispatch = useAppDispatch();
  const step = useAppSelector((state) => state.cluas.step);
  const error = useAppSelector((state) => state.cluas.error);
  const isWaking = useAppSelector((state) => state.cluas.waking);
  const isUnavailable = useAppSelector(
    (state) => state.cluas.keysStatus === 'failed' && state.cluas.keys.length === 0
  );
  // False until the teacher changes step, so the first step does not take focus on page load.
  const hasNavigated = useAppSelector((state) => state.cluas.navigated);

  useEffect(() => {
    void dispatch(loadKeys());
  }, [dispatch]);

  useEffect(() => {
    if (!isUnavailable) {
      document.title = `${STEPS[step] ?? 'Mark aural papers'}: Cluas`;
    }
  }, [step, isUnavailable]);

  if (isUnavailable) {
    return <ServiceUnavailable onRetry={() => void dispatch(loadKeys())} />;
  }

  return (
    <>
      <div className="cluas-intro cluas-reveal">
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

      {isWaking ? (
        <Loader message="Starting the marking service. This takes a few seconds." />
      ) : null}

      {error ? (
        <Alert variant="danger" title="There is a problem">
          {error}
        </Alert>
      ) : null}

      {step === 0 ? <KeyStep focusOnMount={hasNavigated} /> : null}
      {step === 1 ? <AnswersStep focusOnMount={hasNavigated} /> : null}
      {step === 2 ? <ResultsStep focusOnMount={hasNavigated} /> : null}
    </>
  );
}

function Announcer() {
  const announcement = useAppSelector((state) => state.cluas.announcement);
  return (
    <div role="status" aria-live="polite" className="cluas-visually-hidden">
      {announcement}
    </div>
  );
}

export function App() {
  // The Worker serves this page for every unknown address, with a 404 status.
  const isHome = window.location.pathname === '/';
  return (
    <Layout>
      <Announcer />
      {isHome ? <MarkingService /> : <NotFound />}
    </Layout>
  );
}
