import { contact, telegramLink } from '../../content/company';
import { homeCopy } from '../../content/home';
import { Button } from '../ui/Button';
import styles from './Contact.module.css';

const { title, message, map } = homeCopy.contact;

export function Contact() {
  return (
    <section className={styles.contact} data-surface="blue">
      <div className={`container ${styles.layout}`}>
        <h2 className={styles.title}>{title}</h2>
        <a className={styles.phone} href={contact.phone.href}>
          {contact.phone.label}
        </a>
        <div className={styles.ways}>
          <Button href={telegramLink(homeCopy.hero.telegram)}>{message}</Button>
          <address className={styles.address}>
            {contact.address}{' '}
            <a className="text-link" href={contact.map} target="_blank" rel="noopener noreferrer">
              {map}
            </a>
          </address>
        </div>
      </div>
    </section>
  );
}
