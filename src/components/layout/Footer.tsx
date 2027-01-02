import { useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { company, contact, DRAFT, navigation } from '../../content/company';
import { layoutCopy } from '../../content/layout';
import { DraftNote } from '../ui/Pending';
import styles from './Footer.module.css';

const never = () => () => {};

/** The pages are exported at build time, so the year is left out of the HTML and added in the browser. */
const useYear = () =>
  useSyncExternalStore(
    never,
    () => ` ${new Date().getFullYear()}`,
    () => '',
  );

export function Footer() {
  const year = useYear();

  return (
    <footer className={styles.footer} data-surface="hall">
      <div className={`container ${styles.details}`}>
        <div className={styles.contact}>
          <a className="text-link" href={contact.phone.href}>
            {layoutCopy.call} {contact.phone.label}
          </a>
          <a className="text-link" href={contact.telegram} target="_blank" rel="noopener noreferrer">
            {layoutCopy.telegram}
          </a>
          <a className="text-link" href={contact.facebook} target="_blank" rel="noopener noreferrer">
            {layoutCopy.facebook}
          </a>
        </div>
        <address className={styles.address}>
          <p>{contact.address}</p>
          <a className="text-link" href={contact.map} target="_blank" rel="noopener noreferrer">
            {layoutCopy.map}
          </a>
        </address>
        <nav aria-label="Footer">
          <ul className={styles.pages}>
            {navigation.map(({ to, label }) => (
              <li key={to}>
                <Link className={styles.page} to={to} prefetch="intent">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className={`container ${styles.legal}`}>
        <p>
          ©{year} {company.legalName}
        </p>
        {DRAFT && (
          <p>
            {layoutCopy.draft[0]} <DraftNote>{layoutCopy.draft[1]}</DraftNote>{' '}
            {layoutCopy.draft[2]}
          </p>
        )}
      </div>
      <div className={styles.monument} aria-hidden="true">
        <span className={styles.wordmark}>CKBS</span>
      </div>
    </footer>
  );
}
