import { contact } from './company';

export const contactMeta = {
  title: 'Contact',
  description: `Call CKBS on ${contact.phone.label} or write on Telegram about buying a beauty machine, training or a repair. Address in Phnom Penh, with a map.`,
};

export const callWall = {
  heading: 'Call us',
  telegram: 'Message us on Telegram',
  write: 'Prepare your message first',
  /** Shown instead once something is chosen. */
  check: 'Check your message first',
};

export const greeting = 'Hello CKBS.';

/**
 * What a message can be about. `/contact?about=<id>` preselects one.
 * `{machine}` is replaced with the chosen machine.
 */
export const topics = [
  {
    id: 'buying',
    label: 'Buying a machine',
    sentence: 'I am interested in buying a machine.',
    withMachine: 'I am interested in buying {machine}.',
  },
  {
    id: 'training',
    label: 'Training',
    sentence: 'I have a question about training.',
    withMachine: 'I have a question about training on {machine}.',
  },
  {
    id: 'repairs',
    label: 'A repair',
    sentence: 'I need a repair.',
    withMachine: 'I need a repair for {machine}.',
  },
  {
    id: 'other',
    label: 'Something else',
    sentence: 'I have a question.',
    withMachine: 'I have a question about {machine}.',
  },
] as const;

export const anotherMachine = {
  value: 'another',
  label: 'Another machine',
  inMessage: 'a machine that is not on your website',
};

/**
 * Longest note the field accepts. Chrome on Windows does not pass a link of more than 2,048
 * characters to the Telegram app, and one Khmer letter takes nine of them.
 */
export const NOTE_LIMIT = 200;

export const builder = {
  heading: 'Tell us what you need',
  intro: 'Choose a subject and a machine. This page writes the message, and you send it in Telegram.',
  topic: 'What is it about?',
  machine: 'Which machine?',
  noMachine: 'No specific machine',
  note: 'Anything to add?',
  noteHint: `Up to ${NOTE_LIMIT} characters.`,
  messageLabel: 'Your message',
  send: 'Open in Telegram',
  copy: 'Copy message',
  copied: 'Copied. Paste it into any chat.',
  copyFailed: 'Your browser blocked copying. The message is selected, so you can copy it yourself.',
  help: 'If Telegram opens without your message, copy it here and paste it there.',
  privacy: 'This website stores nothing you write. CKBS gets the message only when you press send in Telegram.',
};

export const visit = {
  heading: 'Where to find us',
  map: 'Open the map',
  hours: 'Opening hours',
  facebook: 'Facebook',
  facebookLink: 'Open our Facebook page',
};
