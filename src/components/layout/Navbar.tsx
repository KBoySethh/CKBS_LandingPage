import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { contact, navigation } from '../../content/company';
import { layoutCopy } from '../../content/layout';
import { Button } from '../ui/Button';
import { MobileMenu } from './MobileMenu';
import styles from './Navbar.module.css';

/** Pixels of scrolling before the bar reacts. */
const NUDGE = 8;
const BAR_HEIGHT = 72;

/** Slides away when scrolling down and comes back when scrolling up. */
export function Navbar() {
  const { pathname } = useLocation();
  const barRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const isNewPage = useRef(false);
  const [shownPath, setShownPath] = useState(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    toggleRef.current?.focus();
  }, []);

  // Done while rendering, so the menu closes in the same step as the page change.
  if (shownPath !== pathname) {
    setShownPath(pathname);
    setMenuOpen(false);
  }

  useLayoutEffect(() => {
    barRef.current?.removeAttribute('data-hidden');
    isNewPage.current = true;
  }, [pathname]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const moved = y - lastY;
      if (Math.abs(moved) < NUDGE) return;
      lastY = y;
      // The jump to where a new page starts is not the visitor scrolling.
      if (!isNewPage.current) barRef.current?.toggleAttribute('data-hidden', moved > 0 && y > BAR_HEIGHT);
      isNewPage.current = false;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header data-surface="hall">
      <div ref={barRef} className={`container ${styles.bar}`} style={{ viewTransitionName: 'header' }}>
        <Link className={styles.wordmark} to="/" aria-label={layoutCopy.home}>
          CKBS
        </Link>
        <nav className={styles.nav} aria-label="Main">
          <ul className={styles.links}>
            {navigation.map(({ to, label }) => (
              <li key={to}>
                <NavLink className={styles.link} to={to} prefetch="intent">
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <Button className={styles.message} href={contact.telegram} size="small">
          {layoutCopy.message}
        </Button>
        <button
          ref={toggleRef}
          type="button"
          className={styles.toggle}
          aria-expanded={menuOpen}
          aria-controls="menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {layoutCopy.menu}
          <span className={styles.icon} aria-hidden="true" />
        </button>
      </div>
      <MobileMenu open={menuOpen} onClose={closeMenu} />
    </header>
  );
}
