import { Container } from '@ogcio/design-system-react';
import { Footer, FooterSection, Header, HeaderSection, HeaderTitle } from '@ogcio/design-system-react/next';
import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <>
      <Header>
        <HeaderSection>
          <HeaderTitle>
            <span className="cteic-wordmark">
              Cluas <span>by Cteic</span>
            </span>
          </HeaderTitle>
        </HeaderSection>
      </Header>
      <div className="cteic-brand-bar" />
      <Container>
        <main>{children}</main>
      </Container>
      <Footer>
        <FooterSection>
          Cluas is built by Cteic. It is not a government service. Student answers are marked and returned, never
          stored.
        </FooterSection>
      </Footer>
    </>
  );
}
