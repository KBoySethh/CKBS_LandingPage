import type { CSSProperties } from 'react';
import { gsap, SCRUB } from '../../animations/gsapConfig';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { about } from '../../content/about';
import { company } from '../../content/company';
import styles from './NameUnfold.module.css';

/**
 * The four initials fill the screen. Scrolling sends each one to its own line, where it opens into
 * the word it stands for. The CSS works out every position from --drop and --pull, so the first
 * screen is already right before the script runs.
 */
export function NameUnfold() {
  const ref = useSectionAnimation<HTMLElement>(({ section }) => {
    gsap
      .timeline({
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: SCRUB },
      })
      .fromTo(section, { '--drop': 0 }, { '--drop': 1, duration: 0.5, ease: 'power2.inOut' }, 0)
      .fromTo(section, { '--pull': 0 }, { '--pull': 1, duration: 0.5, ease: 'power1.inOut' }, 0.4)
      .to({}, { duration: 0.1 });
  });

  return (
    <section ref={ref} className={styles.section} data-surface="blue">
      <div className={`container ${styles.stage}`}>
        <h1 className={styles.name}>
          <span className="visually-hidden">{company.legalName}</span>
          <span className={styles.lines} aria-hidden="true">
            {about.nameLines.map((line, i) => {
              const [first, ...others] = line.split(' ');
              return (
                <span key={line} className={styles.line} style={{ '--i': i } as CSSProperties}>
                  <span className={styles.initial}>{first[0]}</span>
                  <span className={styles.rest}>
                    {first.slice(1)}
                    {others.length > 0 && <span className={styles.others}> {others.join(' ')}</span>}
                  </span>
                </span>
              );
            })}
          </span>
        </h1>
        <p className={styles.lead}>{about.lead}</p>
      </div>
    </section>
  );
}
