import { gsap, SCRUB } from '../../animations/gsapConfig';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { support } from '../../content/company';
import { firstYear } from '../../content/services';
import styles from './FirstYear.module.css';
import { Questions } from './Questions';

const periods = firstYear.periods.map((period) => ({
  ...period,
  title: support.find(({ id }) => id === period.id)?.title,
}));

function Periods() {
  return periods.map(({ id, title, when }) => (
    <li key={id} className={`${styles.period} ${styles[id]}`}>
      <span className={styles.label}>
        <strong>{title}</strong>
        <span>{when}</span>
      </span>
    </li>
  ));
}

/**
 * The year as a chart. The outlined copy is the real list; a filled copy on top is uncovered as the
 * visitor scrolls through the year. On a desktop the chart stands still meanwhile.
 */
export function FirstYear() {
  const ref = useSectionAnimation<HTMLElement>(({ section, isDesktop }) => {
    gsap
      .timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: section.querySelector(isDesktop ? '[data-track]' : '[data-chart]'),
          start: isDesktop ? 'top 45%' : 'top 75%',
          end: isDesktop ? 'bottom bottom' : 'bottom 60%',
          scrub: SCRUB,
        },
      })
      .fromTo('[data-filled]', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }, 0)
      .fromTo('[data-today]', { x: 0, xPercent: 0 }, { x: 0, xPercent: 100 }, 0);
  });

  return (
    <section ref={ref} data-surface="hall">
      <div className={styles.track} data-track>
        <div className={styles.stage}>
          <div className={`container ${styles.header}`}>
            <h2 className={styles.title}>{firstYear.title}</h2>
            <p className={styles.lead}>{firstYear.lead}</p>
          </div>

          <div className={styles.chart} data-chart>
            <div className={styles.axis} aria-hidden="true">
              <span className={styles.start}>Start</span>
              <span className={styles.half}>6 months</span>
              <span className={styles.end}>12 months</span>
            </div>
            {/* Safari stops announcing a list that has no bullets, unless it has a role. */}
            <ul role="list" className={styles.periods}>
              <Periods />
            </ul>
            <ul className={`${styles.periods} ${styles.filled}`} data-filled aria-hidden="true">
              <Periods />
            </ul>
            <span className={styles.today} data-today aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className={`container ${styles.open}`}>
        <Questions items={firstYear.questions} />
      </div>
    </section>
  );
}
