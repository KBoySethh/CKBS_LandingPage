import { Link } from 'react-router';
import { support } from '../../content/company';
import { machinePage } from '../../content/equipmentPages';
import styles from './MachineSupport.module.css';

export function MachineSupport() {
  return (
    <section className="section container" data-surface="navy">
      <h2 className={styles.title}>{machinePage.support.title}</h2>
      <ul className={styles.list}>
        {support.map(({ id, title, text }) => (
          <li key={id}>
            <h3 className={styles.name}>{title}</h3>
            <p className={styles.text}>{text}</p>
          </li>
        ))}
      </ul>
      <Link className="text-link" to="/services">
        {machinePage.support.link}
      </Link>
    </section>
  );
}
