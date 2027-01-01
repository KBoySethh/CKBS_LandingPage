import { useLayoutEffect } from 'react';
import { NavLink, useLocation } from 'react-router';
import { MEDIA } from '../../animations/gsapConfig';
import { lockScroll } from '../../animations/SmoothScroll';
import { contact, navigation } from '../../content/company';
import { layoutCopy } from '../../content/layout';
import styles from './MobileMenu.module.css';

interface MobileMenuProps {
  open: boolean;
  /** Keep this function the same between renders. */
  onClose: () => void;
}

/** A roller shutter that comes down from the bar, with the links painted on its slats. */
export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const { pathname } = useLocation();

  // A layout effect, so the new page can take focus again as soon as it is there.
  useLayoutEffect(() => {
    if (!open) return;

    // With the page inert, focus stays between the bar and the menu.
    const page = document.querySelectorAll('main, footer, .skip-link');
    const setInert = (inert: boolean) => page.forEach((part) => part.toggleAttribute('inert', inert));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const desktop = window.matchMedia(MEDIA.isDesktop);

    setInert(true);
    lockScroll(true);
    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onClose);
    return () => {
      setInert(false);
      lockScroll(false);
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onClose);
    };
  }, [open, onClose]);

  return (
    <div
      id="menu"
      className={styles.menu}
      data-open={open}
      data-lenis-prevent
      style={{ viewTransitionName: 'menu' }}
    >
      <nav aria-label="Main">
        <ul>
          {navigation.map(({ to, label }) => (
            <li key={to} className={styles.slat}>
              <NavLink
                className={({ isPending }) => `${styles.link} ${isPending ? styles.pending : ''}`}
                to={to}
                prefetch={open ? 'render' : 'none'}
                // Another page closes the menu when it is ready. See Navbar.
                onClick={to === pathname ? onClose : undefined}
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.actions}>
        <a className={styles.action} href={contact.phone.href}>
          {layoutCopy.call}
          <strong>{contact.phone.label}</strong>
        </a>
        <a
          className={styles.action}
          href={contact.telegram}
          target="_blank"
          rel="noopener noreferrer"
          data-surface="blue"
        >
          {layoutCopy.messageOn[0]}
          <strong>{layoutCopy.messageOn[1]}</strong>
        </a>
      </div>
    </div>
  );
}
