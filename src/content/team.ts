import { type Fact, pending } from './fact';

export interface Person {
  name: Fact<string>;
  role: Fact<string>;
  languages: Fact<readonly string[]>;
  /** Picture name in src/assets/images. Upright, four wide to five high. */
  photo: Fact<string>;
  /** Only for someone who agreed to be contacted directly. */
  reach?: Fact<{ label: string; href: string }>;
}

export const team = {
  description: 'Who you talk to at CKBS in Phnom Penh, and the languages each person speaks.',
  title: 'Meet the team',
  intro: 'Faces, names and the languages each person speaks, so you know who you are talking to.',
  company: {
    title: 'Not sure who to ask?',
    text: 'Write to the company account on Telegram, or call us.',
    telegram: 'Message us on Telegram',
  },
} as const;

/**
 * The page takes any number of people, in this order. Names, roles and photos may only come from CKBS.
 * The four photo notes together are the brief for the photographer.
 */
export const people: readonly Person[] = [
  {
    name: pending('Name'),
    role: pending('Job title'),
    languages: pending('Languages'),
    photo: pending('An upright portrait, at least 1600 pixels wide'),
    reach: pending('A Telegram link, if this person wants to be contacted directly'),
  },
  {
    name: pending('Name'),
    role: pending('Job title'),
    languages: pending('Languages'),
    photo: pending('A portrait from the waist up, looking at the camera'),
  },
  {
    name: pending('Name'),
    role: pending('Job title'),
    languages: pending('Languages'),
    photo: pending('A portrait in the same light and in front of the same wall as the others'),
  },
  {
    name: pending('Name'),
    role: pending('Job title'),
    languages: pending('Languages'),
    photo: pending('A portrait in the clothes this person wears at work'),
  },
];
