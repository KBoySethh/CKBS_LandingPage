import { company } from './company';
import { type Fact, pending } from './fact';

export interface Photo {
  /** Picture name in src/assets/images. */
  name: string;
  alt: string;
}

interface CompanyFact {
  label: string;
  value: Fact<string>;
  link?: { to: string; label: string };
}

const facts: readonly CompanyFact[] = [
  {
    label: 'What we supply',
    value: 'Beauty machines',
    link: { to: '/equipment', label: 'See the equipment' },
  },
  {
    label: 'Who our machines are for',
    // CONFIRM: the posts on the Facebook page address beauty centres, salons and clinics
    value: 'Beauty centres, salons and clinics',
  },
  {
    label: 'Services',
    // CONFIRM: training, repairs and free maintenance, from Facebook posts
    value: 'Training, repairs and maintenance',
    link: { to: '/services', label: 'More about services and support' },
  },
  {
    label: 'Languages',
    // CONFIRM: customers can talk to CKBS in these three languages. The Facebook page lists them
    value: 'Khmer, English and Chinese',
  },
  {
    label: 'Brands',
    value: pending('The brands or manufacturers whose machines you supply, if you want them named'),
  },
];

export const about = {
  description:
    'CKBS is Cambodian Kalip Beauty Equipment Supply Co., Ltd, a supplier of beauty machines in Phnom Penh.',
  /** The legal name, one line per initial. NameUnfold.module.css places these four letters by width. */
  nameLines: ['Cambodian', 'Kalip', 'Beauty Equipment', 'Supply Co., Ltd'],
  // CONFIRM: the customers named here come from posts on the Facebook page
  lead: 'Beauty machines for beauty centres, salons and clinics, from Phnom Penh.',
  facts,
  story: {
    title: 'How CKBS started',
    founded: `The company was founded in ${company.founded}.`,
    text: pending(
      'The story in two or three short paragraphs: who started the company, why, and what beauty businesses here were missing',
    ) as Fact<readonly string[]>,
    missionTitle: 'In our own words',
    mission: pending('What the company works for, in one or two sentences you would say to a customer') as Fact<string>,
  },
  photos: {
    showroom: pending(
      'A wide photo of the showroom with the machines switched on, at least 2400 pixels wide',
    ) as Fact<Photo>,
    workshop: pending('An upright photo of a repair in progress') as Fact<Photo>,
    delivery: pending('A photo of a machine being delivered to a customer who agrees to be shown') as Fact<Photo>,
    street: pending(
      'An upright photo of the building from the street, so visitors know it when they see it',
    ) as Fact<Photo>,
  },
  visit: {
    title: 'Where to find us',
    map: 'Open the map',
    telegram: 'Message us on Telegram',
  },
} as const;
