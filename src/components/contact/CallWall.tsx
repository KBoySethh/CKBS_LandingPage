import { contact, telegramLink } from '../../content/company';
import { callWall, greeting } from '../../content/contact';
import { Button } from '../ui/Button';
import styles from './CallWall.module.css';

/** The first screen: the phone number as large as it fits, and Telegram under it. */
export function CallWall({ message }: { message: string }) {
  return (
    <section className={styles.wall} data-surface="blue">
      <div className={styles.shutter} aria-hidden="true" />
      <div className={`container ${styles.content}`}>
        <h1 className={styles.heading}>
          {callWall.heading}{' '}
          <a className={styles.number} href={contact.phone.href}>
            {contact.phone.label.split(' ').map((group) => (
              <span key={group}>{group} </span>
            ))}
          </a>
        </h1>
        <div className={styles.actions}>
          <Button href={telegramLink(message)}>{callWall.telegram}</Button>
          <a className="text-link" href="#message">
            {message === greeting ? callWall.write : callWall.check}
          </a>
        </div>
      </div>
    </section>
  );
}
