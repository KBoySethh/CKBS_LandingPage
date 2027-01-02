import { contact, telegramLink } from '../../content/company';
import { homeCopy } from '../../content/home';
import { Button } from '../ui/Button';
import styles from './Contact.module.css';

const { title, lead, message, contactPage, map } = homeCopy.contact;

export function Contact() {
  return (
    <section className={styles.contact} data-surface="blue">
      <div className={`container ${styles.layout}`}>
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.lead}>{lead}</p>
        </div>

        <a className={styles.phone} href={contact.phone.href}>
          {contact.phone.label}
        </a>

        <div className={styles.ways}>
          <div className={styles.actions}>
            <Button href={telegramLink(homeCopy.hero.telegram)}>{message}</Button>
            <Button className={styles.secondary} to={contactPage.to}>
              {contactPage.label}
            </Button>
          </div>
          <address className={styles.address}>
            <span>{contact.address}</span>
            <a className="text-link" href={contact.map} target="_blank" rel="noopener noreferrer">
              {map}
            </a>
          </address>
        </div>
      </div>
    </section>
  );
}
