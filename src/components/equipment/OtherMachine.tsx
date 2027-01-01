import { contact, telegramLink } from '../../content/company';
import { overview, reach } from '../../content/equipmentPages';
import { Button } from '../ui/Button';
import styles from './Ask.module.css';

/** The end of the overview, for visitors whose machine is not in the row. */
export function OtherMachine() {
  return (
    <section className={`section container ${styles.ask}`} data-surface="blue">
      <h2 className={styles.title}>{overview.ask.title}</h2>
      <div className={styles.side}>
        <p>{overview.ask.text}</p>
        <div className={styles.links}>
          <Button href={telegramLink(overview.ask.message)}>{reach.telegram}</Button>
          <a className="text-link" href={contact.phone.href}>
            {reach.call(contact.phone.label)}
          </a>
        </div>
      </div>
    </section>
  );
}
