import { Link } from 'react-router';
import { contact, navigation } from '../../content/company';
import { notFound } from '../../content/notFound';
import styles from './ClosedShutter.module.css';

const pages = [{ to: '/', label: notFound.home }, ...navigation];

/** The "not found" page: a shutter that is down, with the ways out in the light under it. */
export function ClosedShutter() {
  return (
    <section className={styles.front} data-surface="blue">
      <div className={styles.shutter} data-surface="hall">
        <h1 className={`container ${styles.heading}`}>{notFound.heading}</h1>
      </div>
      <div className={`container ${styles.out}`}>
        <p className={styles.text}>{notFound.text}</p>
        <ul className={styles.pages}>
          {pages.map(({ to, label }) => (
            <li key={to}>
              <Link to={to}>{label}</Link>
            </li>
          ))}
        </ul>
        <p className={styles.call}>
          {notFound.call}{' '}
          <a className="text-link" href={contact.phone.href}>
            {contact.phone.label}
          </a>
        </p>
      </div>
    </section>
  );
}
