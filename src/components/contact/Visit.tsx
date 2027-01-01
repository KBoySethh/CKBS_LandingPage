import { contact } from '../../content/company';
import { visit } from '../../content/contact';
import { isPending } from '../../content/fact';
import { Button } from '../ui/Button';
import { PendingText } from '../ui/Pending';
import styles from './Visit.module.css';

export function Visit() {
  return (
    <section className={`section container ${styles.visit}`} data-surface="pedestal">
      <h2 className={styles.heading}>{visit.heading}</h2>
      <div>
        <address className={styles.address}>{contact.address}</address>
        <Button href={contact.map}>{visit.map}</Button>
        <dl className={styles.details}>
          <div>
            <dt>{visit.hours}</dt>
            <dd>{isPending(contact.hours) ? <PendingText value={contact.hours} /> : contact.hours}</dd>
          </div>
          <div>
            <dt>{visit.facebook}</dt>
            <dd>
              <a className="text-link" href={contact.facebook} target="_blank" rel="noopener noreferrer">
                {visit.facebookLink}
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
