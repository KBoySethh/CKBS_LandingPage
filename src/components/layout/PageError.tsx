import { contact } from '../../content/company';
import { layoutCopy } from '../../content/layout';
import { Button } from '../ui/Button';
import styles from './PageError.module.css';

/** Shown instead of the whole site when something breaks. The link reloads, to start clean. */
export function PageError({ error }: { error: unknown }) {
  return (
    <main className={`container ${styles.page}`} data-surface="hall">
      <h1 className={styles.title}>{layoutCopy.error.title}</h1>
      <p>{layoutCopy.error.text}</p>
      <div className={styles.actions}>
        <Button href="/">{layoutCopy.error.home}</Button>
        <a className="text-link" href={contact.phone.href}>
          {layoutCopy.call} {contact.phone.label}
        </a>
        <a className="text-link" href={contact.telegram} target="_blank" rel="noopener noreferrer">
          {layoutCopy.telegram}
        </a>
      </div>
      {import.meta.env.DEV && (
        <pre className={styles.details}>{error instanceof Error ? error.stack : JSON.stringify(error)}</pre>
      )}
    </main>
  );
}
