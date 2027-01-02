import { type ReactNode, useEffect, useState, ViewTransition } from 'react';
import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from 'react-router';
import type { Route } from './+types/root';
import { SmoothScroll } from './animations/SmoothScroll';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { PageError } from './components/layout/PageError';
import { DRAFT } from './content/company';
import { layoutCopy } from './content/layout';
import displayFont from './assets/fonts/special-gothic-expanded-latin.woff2?url';
import bodyFont from './assets/fonts/special-gothic-latin-var.woff2?url';
// Global styles come before the components' CSS Modules, which can then override them.
import './styles/tokens.css';
import './styles/global.css';

export function Layout({ children }: { children: ReactNode }) {
  return (
    // The name is written here so React always includes the whole screen in a page change.
    <html lang="en" style={{ viewTransitionName: 'root' }}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#010A16" />
        {DRAFT && <meta name="robots" content="noindex, nofollow" />}
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="preload" href={displayFont} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={bodyFont} as="font" type="font/woff2" crossOrigin="anonymous" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function Root() {
  const { pathname } = useLocation();
  // Only a new page raises the shutter, not a part of a page that finishes loading later.
  const [shownPath, setShownPath] = useState(pathname);
  useEffect(() => setShownPath(pathname), [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">
        {layoutCopy.skip}
      </a>
      <SmoothScroll />
      <Navbar />
      <ViewTransition default={pathname === shownPath ? 'none' : 'page'}>
        <main id="main" tabIndex={-1}>
          <Outlet />
        </main>
      </ViewTransition>
      <Footer />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <PageError error={error} />;
}
