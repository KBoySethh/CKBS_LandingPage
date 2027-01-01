import { support } from '../../content/company';
import { homeCopy } from '../../content/home';
import { Button } from '../ui/Button';
import styles from './Support.module.css';

/** Follows the hall without a visible edge: the last thing the story shows is this same blue. */
export function Support() {
  return (
    <section className={styles.support} data-surface="blue">
      <div className="container">
        <h2 className={styles.title}>{homeCopy.support.title}</h2>
        <ul className={styles.list}>
          {support.map(({ id, title, text }) => (
            <li key={id} className={styles.item}>
              <h3 className={styles.name}>{title}</h3>
              <p className={styles.text}>{text}</p>
            </li>
          ))}
        </ul>
        <div className={styles.more}>
          <Button to="/services">{homeCopy.support.link}</Button>
        </div>
      </div>
    </section>
  );
}
