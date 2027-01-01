/**
 * The site never makes anything up. A value CKBS has not supplied yet is written as
 * `pending('what we need')`. The page then shows a marked placeholder, and `npm run check:launch`
 * lists it.
 *
 * Something CKBS published but has not confirmed for this website is written normally, with a
 * comment that starts with CONFIRM on the line above. check:launch lists those too.
 */
export interface Pending {
  /** What CKBS needs to supply, in plain words. Shown on the page. */
  readonly pending: string;
}

export type Fact<T> = T | Pending;

export const pending = (need: string): Pending => ({ pending: need });

export function isPending(value: unknown): value is Pending {
  return typeof value === 'object' && value !== null && 'pending' in value;
}
