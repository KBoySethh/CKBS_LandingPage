import { machinePage } from '../../content/equipmentPages';
import { Button } from '../ui/Button';
import styles from './MachineHero.module.css';

/** Shown for an address that belongs to no machine. */
export function MachineMissing() {
  const { title, text, link } = machinePage.notFound;

  return (
    <section className={`${styles.words} ${styles.missing}`} data-surface="hall">
      <h1 className={styles.name}>{title}</h1>
      <p className={styles.summary}>{text}</p>
      <Button to="/equipment" className={styles.ask}>
        {link}
      </Button>
    </section>
  );
}
