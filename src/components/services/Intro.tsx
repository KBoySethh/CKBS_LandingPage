import { contact, telegramLink } from '../../content/company';
import { actions, intro } from '../../content/services';
import { Button } from '../ui/Button';
import styles from './Intro.module.css';

export function Intro() {
  return (
    <section className={styles.intro} data-surface="blue">
      <div className={`container ${styles.top}`}>
        <h1 className={styles.title}>{intro.title}</h1>
        <p className={styles.lead}>{intro.lead}</p>
      </div>

      <div className={`container ${styles.urgent}`} data-surface="navy">
        <p className={styles.call}>
          {intro.urgent}{' '}
          <a className={styles.number} href={contact.phone.href}>
            {contact.phone.label}
          </a>
        </p>
        <Button href={telegramLink(actions.repair.message)}>{actions.repair.button}</Button>
      </div>
    </section>
  );
}
