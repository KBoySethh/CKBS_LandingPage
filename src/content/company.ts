import { type Fact, pending } from './fact';

/** While this is true, search engines are told to stay away and the footer says the site is a draft. */
export const DRAFT = true;

/** Write it as 'https://www.example.com', without a slash at the end. */
export const SITE_URL: Fact<string> = pending('The web address of the site');

export const company = {
  name: 'CKBS',
  // CONFIRM: company name, from the project brief
  legalName: 'Cambodian Kalip Beauty Equipment Supply Co., Ltd',
  // CONFIRM: slogan on the Facebook page
  slogan: ['More than equipment.', 'We’re your beauty business partner.'],
  // CONFIRM: the Facebook page says the company was founded in early 2022
  founded: 'early 2022',
  logo: pending('The logo as a vector file (SVG, AI or PDF)'),
} as const;

export const contact = {
  // CONFIRM: phone number on the Facebook page
  phone: { label: '069 988 985', href: 'tel:+85569988985' },
  // CONFIRM: Telegram account on the Facebook page
  telegram: 'https://t.me/ckbscrm',
  facebook: 'https://web.facebook.com/CKBS.beautyMachine',
  // CONFIRM: Facebook shows two postcodes, 12200 and 12306, so the page leaves the postcode out
  address: 'P-31, Platinum Street, north of Sovanna market, Phnom Penh',
  // CONFIRM: map link on the Facebook page
  map: 'https://maps.app.goo.gl/hF2icDhRQcNcXgEN6',
  hours: pending('When people can call or visit, for each day'),
} as const;

/** Opens the Telegram chat with a message already typed. The visitor still presses send. */
export function telegramLink(message: string) {
  return `${contact.telegram}?text=${encodeURIComponent(message)}`;
}

/** The support CKBS offers. Everything here was read on its Facebook page. */
export const support = [
  {
    id: 'training',
    title: 'Training',
    // CONFIRM: theory and hands-on training, from Facebook posts
    text: 'Theory and hands-on practice.',
  },
  {
    id: 'repairs',
    title: 'Repairs',
    // CONFIRM: repairs, from Facebook posts. One poster says "all types of beauty laser machines"
    text: 'We repair beauty machines, including laser machines.',
  },
  {
    id: 'warranty',
    title: '1-year hardware warranty',
    // CONFIRM: 1-year hardware warranty, from Facebook posts
    text: 'It covers the hardware of your machine.',
  },
  {
    id: 'maintenance',
    title: '1 year of free maintenance',
    // CONFIRM: one year of free maintenance with each machine, from Facebook posts
    text: 'Included with each machine.',
  },
] as const;

export type SupportId = (typeof support)[number]['id'];

export const navigation = [
  { to: '/equipment', label: 'Equipment' },
  { to: '/services', label: 'Services & support' },
  { to: '/about', label: 'About us' },
  { to: '/team', label: 'Team' },
  { to: '/contact', label: 'Contact' },
] as const;
