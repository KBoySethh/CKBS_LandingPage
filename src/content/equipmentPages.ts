/** Ways to get in touch, the same on both pages. */
export const reach = {
  telegram: 'Message us on Telegram',
  call: (number: string) => `Call ${number}`,
  contact: 'Go to the contact page',
};

/** Words on the equipment overview. */
export const overview = {
  title: 'Our machines',
  description:
    'Beauty machines from CKBS in Phnom Penh. See each one up close and ask about it on Telegram.',
  intro: 'Choose a machine to see it up close and ask us about it.',
  /** Shown while any machine still stands under a dust cover. */
  covered: 'The covered shapes are placeholders, not CKBS machines.',
  ask: {
    title: 'Looking for a machine you do not see here?',
    text: 'Tell us which machine or treatment you have in mind. Telegram opens with the first words already typed.',
    message: 'Hello CKBS, I am looking for a machine that is not on your website: ',
  },
};

/** Words on the page of one machine. */
export const machinePage = {
  description: (name: string) =>
    `${name} from CKBS in Phnom Penh. See it up close and ask about it on Telegram or by phone.`,
  /** Used while the machine has no name. */
  pendingDescription: 'A placeholder page. CKBS has not supplied this machine yet.',
  workingName: 'Working name until CKBS confirms it',
  viewerLabel: (name: string) => `${name}, seen from the front`,
  coveredLabel: (name: string) => `${name}, a covered shape standing in for the real machine`,
  askButton: 'Ask about this machine',
  uses: 'What it is used for',
  photos: 'Photos',
  video: 'See it at work',
  specs: 'Specifications',
  included: 'In the box',
  support: {
    title: 'Support for your machine',
    link: 'More about services and support',
  },
  ask: {
    title: (name: string) => `Ask about ${name}`,
    text: 'Telegram opens with this message already typed. You can change it before you send it.',
    message: (name: string) => `Hello CKBS, I would like to know more about ${name}.`,
  },
  next: (name: string) => `Next: ${name}`,
  notFound: {
    title: 'We could not find that machine',
    text: 'The address may be wrong, or the page may have moved.',
    link: 'See all equipment',
  },
};

/**
 * What the empty photo places and table rows say until CKBS supplies the real ones. They only
 * describe what to send. Nothing here is a statement about a machine.
 */
export const draft = {
  photos: [
    'The whole machine, from the front',
    'The controls, close up',
    'The parts the user holds or changes',
    'The machine in a treatment room',
  ],
  specs: [
    { label: 'Model number', value: 'As printed on the machine' },
    { label: 'Size', value: 'Width, depth and height in cm' },
    { label: 'Weight', value: 'In kg' },
    { label: 'Power supply', value: 'Volts, hertz and plug' },
    { label: 'Power use', value: 'In watts' },
  ],
};
