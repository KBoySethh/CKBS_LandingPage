import { company } from './company';
import { type Machine, type MachineModel, machines } from './equipment';

/** The machines standing in the 3D hall: the first three that have a model. The hall needs at least one. */
export const hallMachines = machines
  .filter((machine): machine is Machine & { model: MachineModel } => machine.model !== undefined)
  .slice(0, 3);

export const homeCopy = {
  // CONFIRM: training, repairs, warranty and maintenance, from Facebook posts
  description:
    'CKBS supplies beauty machines from Phnom Penh, with training, repairs, a 1-year hardware warranty and 1 year of free maintenance.',
  hero: {
    title: company.slogan[0],
    lead: company.slogan[1],
    message: 'Message us on Telegram',
    equipment: 'See the equipment',
    // Typed into the Telegram chat for the visitor.
    telegram: 'Hello CKBS, I found you on your website and would like to know more about your machines.',
  },
  equipment: {
    // CONFIRM: the Facebook page says CKBS supplies "all types of beauty care machines"
    title: 'All types of beauty care machines',
    text: 'Each machine has its own page with the details.',
    /** Added while a machine in the hall is still a dust cover. */
    covered: 'The covered shapes are placeholders, not CKBS machines.',
    link: 'See the equipment',
  },
  support: {
    title: 'Support for your machine',
    link: 'More about services and support',
  },
  audience: {
    // CONFIRM: posts on the Facebook page address beauty centres, salons and clinics
    title: ['For beauty centres,', 'salons and clinics'],
    // CONFIRM: founding year, training and repairs, from the Facebook page
    text: `CKBS started in ${company.founded} and works from Phnom Penh. We supply the machine, train your team on it and repair it.`,
    link: 'About CKBS',
  },
  contact: {
    title: 'Which machine do you need?',
    message: 'Message us on Telegram',
    map: 'Open the map',
  },
} as const;
