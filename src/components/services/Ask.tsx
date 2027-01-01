import { contact, telegramLink } from '../../content/company';
import { actions } from '../../content/services';
import { Button } from '../ui/Button';
import styles from './Ask.module.css';

export function Ask() {
  return (
    <div className={styles.ask}>
      <section className={styles.half} data-surface="blue">
        <h2 className={styles.title}>{actions.repair.title}</h2>
        <p className={styles.text}>{actions.repair.text}</p>
        <div className={styles.links}>
          <Button href={telegramLink(actions.repair.message)}>{actions.repair.button}</Button>
          <a className="text-link" href={contact.phone.href}>
            Call {contact.phone.label}
          </a>
        </div>
      </section>
      <section className={styles.half} data-surface="pedestal">
        <h2 className={styles.title}>{actions.training.title}</h2>
        <p className={styles.text}>{actions.training.text}</p>
        <div className={styles.links}>
          <Button href={telegramLink(actions.training.message)}>{actions.training.button}</Button>
        </div>
      </section>
    </div>
  );
}
