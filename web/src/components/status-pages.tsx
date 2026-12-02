import { Button, Heading, Link, Paragraph } from '@ogcio/design-system-react';
import { useEffect } from 'react';

import { useFocusOnMount } from '../use-focus-on-mount';

/** The design system's "Page not found" pattern. The Worker serves it with a 404 status. */
export function NotFound() {
  useEffect(() => {
    document.title = 'Page not found: Cluas';
  }, []);

  return (
    <div className="cluas-status-page cluas-reveal">
      <Heading as="h1" size="xl">
        Page not found
      </Heading>
      <Paragraph>If you typed the web address, check it is correct.</Paragraph>
      <Paragraph>If you pasted the web address, check you copied the entire address.</Paragraph>
      <Paragraph>
        <Link href="/">Go to Cluas</Link> to mark a set of aural papers.
      </Paragraph>
    </div>
  );
}

interface ServiceUnavailableProps {
  onRetry: () => void;
}

/** The design system's "Service unavailable" pattern, shown when the services do not answer after retrying. */
export function ServiceUnavailable({ onRetry }: ServiceUnavailableProps) {
  const heading = useFocusOnMount<HTMLHeadingElement>(true);

  useEffect(() => {
    document.title = 'Service unavailable: Cluas';
  }, []);

  return (
    <div className="cluas-status-page cluas-reveal">
      <h1 ref={heading} tabIndex={-1} className="cluas-status-heading">
        Sorry, the service is unavailable
      </h1>
      <Paragraph>You will be able to use the service later. Try again in a minute.</Paragraph>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
