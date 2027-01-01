import { isPending } from '../../content/fact';
import type { Question } from '../../content/services';
import { PendingText } from '../ui/Pending';
import styles from './Questions.module.css';

/** What a buyer will ask, with the answer or a marked gap. */
export function Questions({ items }: { items: readonly Question[] }) {
  return (
    <dl className={styles.list}>
      {items.map(({ question, answer }) => (
        <div key={question} className={styles.item}>
          <dt>{question}</dt>
          <dd>{isPending(answer) ? <PendingText value={answer} /> : answer}</dd>
        </div>
      ))}
    </dl>
  );
}
