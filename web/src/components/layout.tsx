import { Container, Link, PhaseBanner } from '@ogcio/design-system-react';
import {
  Footer,
  FooterSection,
  Header,
  HeaderSection,
  HeaderTitle,
} from '@ogcio/design-system-react/next';
import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <>
      <a className="cluas-skip-link" href="#main-content">
        Skip to main content
      </a>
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
      <div className="cluas-page">
        <Container>
          <main id="main-content" tabIndex={-1} className="cluas-main">
            <PhaseBanner level="Alpha">
              This is a demo built by Cteic. It is not a government service.
            </PhaseBanner>
            {children}
          </main>
        </Container>
      </div>
      <Footer>
        <FooterSection>
          <p className="cluas-footer">
            Cluas is made in Dublin by <Link href="https://cteic.ie">Cteic</Link>.
          </p>
        </FooterSection>
      </Footer>
    </>
  );
}
