import { Link } from 'react-router';
import { contact, telegramLink } from '../../content/company';
import { type Machine, machineName } from '../../content/equipment';
import { machinePage, reach } from '../../content/equipmentPages';
import { Button } from '../ui/Button';
import styles from './Ask.module.css';

export function MachineAsk({ machine }: { machine: Machine }) {
  const { title, text, message } = machinePage.ask;
  const name = machineName(machine);

  return (
    <section id="ask" className={`section container ${styles.ask}`} data-surface="blue">
      <h2 className={styles.title}>{title(name)}</h2>
      <div className={styles.side}>
        <p>{text}</p>
        <p className={styles.message}>{message(name)}</p>
        <div className={styles.links}>
          <Button href={telegramLink(message(name))}>{reach.telegram}</Button>
          <a className="text-link" href={contact.phone.href}>
            {reach.call(contact.phone.label)}
          </a>
          <Link className="text-link" to={`/contact?machine=${machine.slug}`}>
            {reach.contact}
          </Link>
        </div>
      </div>
    </section>
  );
}
