import { anotherMachine, greeting, NOTE_LIMIT, topics } from '../../content/contact';
import { findMachine } from '../../content/equipment';
import { isPending } from '../../content/fact';

export interface Draft {
  /** Id of a topic, or empty. */
  topic: string;
  /** Slug of a machine, `anotherMachine.value`, or empty. */
  machine: string;
  note: string;
}

function machineWords(value: string) {
  if (value === anotherMachine.value) return anotherMachine.inMessage;
  const machine = findMachine(value);
  if (!machine) return undefined;
  return isPending(machine.name) ? machine.placeholderName : machine.name;
}

/** The message as CKBS will read it. */
export function composeMessage({ topic, machine, note }: Draft) {
  const about = machineWords(machine);
  const chosen = topics.find(({ id }) => id === topic) ?? (about && topics.find(({ id }) => id === 'other'));
  const opening = [greeting];
  if (chosen) opening.push(about ? chosen.withMachine.replace('{machine}', () => about) : chosen.sentence);

  // Half an emoji, left by a cut, would make encodeURIComponent throw.
  const words = note.slice(0, NOTE_LIMIT).replace(/\p{Surrogate}/gu, '').trim();
  return [opening.join('\n'), words].filter(Boolean).join('\n\n');
}
