import type { SupportId } from './company';
import { type Fact, pending } from './fact';

export const intro = {
  title: 'After the machine arrives',
  // CONFIRM: the four services, from Facebook posts
  lead: 'Training, a 1-year hardware warranty, 1 year of free maintenance, and repairs.',
  urgent: 'Machine not working? Call us.',
  // CONFIRM: the four services, from Facebook posts
  description:
    'Training, repairs, a 1-year hardware warranty and 1 year of free maintenance for beauty machines in Phnom Penh. Call CKBS or write on Telegram.',
};

export interface Question {
  question: string;
  answer: Fact<string>;
}

export const firstYear = {
  title: 'The first year',
  lead: 'Our support during the first year.',
  // The rows of the chart, from top to bottom. Their place on it is set in FirstYear.module.css.
  periods: [
    // CONFIRM: training is given when the customer gets the machine
    { id: 'training', when: 'At the start' },
    // CONFIRM: the warranty and the free maintenance both start on the first day
    { id: 'warranty', when: 'For twelve months' },
    { id: 'maintenance', when: 'For twelve months' },
    // CONFIRM: CKBS also repairs machines after the first year
    { id: 'repairs', when: 'During the year and after it' },
  ] satisfies { id: SupportId; when: string }[],
  questions: [
    {
      question: 'When the twelve months start',
      answer: pending('The first day of the warranty and of the maintenance: delivery, installation or invoice'),
    },
    {
      question: 'Installation',
      answer: pending('Whether CKBS installs the machine, and what that includes'),
    },
  ] satisfies Question[],
};

/** What a buyer will ask about each service. Replace each `pending` with the answer. */
export const questions: Record<SupportId, Question[]> = {
  training: [
    { question: 'How long it takes', answer: pending('Number of hours or days') },
    { question: 'Where it happens', answer: pending('Whether training is at your place, at CKBS, or both') },
    { question: 'Who can join', answer: pending('How many people can join for one machine') },
  ],
  warranty: [
    { question: 'What it does not cover', answer: pending('Parts or damage left out of the warranty') },
    { question: 'What to keep', answer: pending('Papers needed for a claim, such as an invoice') },
  ],
  maintenance: [
    { question: 'What we do', answer: pending('What the free maintenance includes') },
    { question: 'How often', answer: pending('Number of visits in the year') },
  ],
  repairs: [
    { question: 'Where it is done', answer: pending('Whether repairs are at your place, in a workshop, or both') },
    { question: 'How fast we answer', answer: pending('Usual time from the first call to a reply') },
    { question: 'Spare parts', answer: pending('Whether CKBS keeps parts, and for which machines') },
  ],
};

export const photos = {
  training: pending('A photo of a training session, with hands on a machine. Landscape, 2400 pixels wide or more'),
  repairs: pending('A photo of a technician repairing a machine. Upright, 1600 pixels wide or more'),
};

/** The buttons open Telegram with `message` already typed, ready to complete. */
export const actions = {
  repair: {
    title: 'Need a repair?',
    text: 'Tell us which machine it is, what goes wrong and where you are. A photo or a short video helps.',
    button: 'Ask for a repair on Telegram',
    message: 'Hello CKBS, my machine needs a repair.\nMachine: \nWhat goes wrong: \nWhere it is: ',
  },
  training: {
    title: 'Need training?',
    text: 'Tell us which machine you have or want, and how many people need to learn it.',
    button: 'Ask about training on Telegram',
    message: 'Hello CKBS, I would like to ask about training.\nMachine: \nHow many people: ',
  },
};
