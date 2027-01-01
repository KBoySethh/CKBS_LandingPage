import { Link } from 'react-router';
import { about } from '../../content/about';
import { company } from '../../content/company';
import { isPending } from '../../content/fact';
import { PendingText } from '../ui/Pending';
import styles from './CompanyFacts.module.css';

/** The slogan, with the plain facts under it like the nameplate on a machine. */
export function CompanyFacts() {
  return (
    <section className="section container" data-surface="navy">
      <h2 className={styles.title}>{company.slogan.join(' ')}</h2>
      <dl className={styles.plate}>
        {about.facts.map(({ label, value, link }) => (
          <div key={label} className={styles.row}>
            <dt className={styles.label}>{label}</dt>
            <dd className={isPending(value) ? styles.missing : styles.value}>
              {isPending(value) ? <PendingText value={value} /> : value}
            </dd>
            {link && (
              <dd className={styles.link}>
                <Link className="text-link" to={link.to}>
                  {link.label}
                </Link>
              </dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
