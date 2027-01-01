import styles from './EmptySeat.module.css';

/** People do not all sit at the same height. */
const SEATS = [262, 310, 286, 238];

/** Stands in for a missing portrait: a stool in the photo studio, waiting for someone to sit down. */
export function EmptySeat({ index }: { index: number }) {
  const seat = SEATS[index % SEATS.length];
  const ring = 402;

  return (
    <svg className={styles.studio} viewBox="0 0 400 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect className={styles.floor} y="392" width="400" height="108" />
      <ellipse className={styles.shadow} cx="204" cy="456" rx="104" ry="13" />
      <g className={styles.legs}>
        <path d={`M172 ${seat}h11L171 438h-9z M217 ${seat}h11L238 438h-9z`} />
      </g>
      <path className={styles.ring} d={`M147 ${ring}c18 11 88 11 106 0`} />
      <g className={styles.legs}>
        <path d={`M138 ${seat}h14L133 458h-11z M248 ${seat}h14L278 458h-11z`} />
      </g>
      <path className={styles.edge} d={`M112 ${seat - 12}v13a88 19 0 0 0 176 0v-13z`} />
      <ellipse className={styles.seat} cx="200" cy={seat - 12} rx="88" ry="19" />
    </svg>
  );
}
