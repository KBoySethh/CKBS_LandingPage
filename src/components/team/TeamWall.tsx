import type { CSSProperties } from 'react';
import { raiseShutters } from '../../animations/animationUtils';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { contact } from '../../content/company';
import { people, team } from '../../content/team';
import { Button } from '../ui/Button';
import { PersonEntry } from './PersonEntry';
import styles from './TeamWall.module.css';

export function TeamWall() {
  const ref = useSectionAnimation<HTMLElement>(({ section, isDesktop }) => {
    // The first portraits are on screen before the script runs, so the CSS raises their shutters.
    const later = isDesktop ? 'li:nth-child(n + 3)' : 'li:nth-child(n + 2)';
    section.querySelectorAll(later).forEach(raiseShutters);
  });

  return (
    <section ref={ref} className={styles.wall} data-surface="navy">
      <header className={styles.intro}>
        <h1 className={styles.title}>{team.title}</h1>
        <p className={styles.lead}>{team.intro}</p>
      </header>
      <ul className={styles.people} role="list">
        {people.map((person, i) => (
          <PersonEntry key={i} person={person} index={i} />
        ))}
      </ul>
      <div
        className={`${styles.company} ${people.length % 2 ? styles.left : styles.right}`}
        style={{ '--row': people.length + 1 } as CSSProperties}
        data-surface="blue"
      >
        <h2 className={styles.question}>{team.company.title}</h2>
        <p>{team.company.text}</p>
        <div className={styles.actions}>
          <Button href={contact.telegram}>{team.company.telegram}</Button>
          <a className="text-link" href={contact.phone.href}>
            Call {contact.phone.label}
          </a>
        </div>
      </div>
    </section>
  );
}
