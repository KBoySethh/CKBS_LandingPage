import { company } from './company';
import { type Machine, type MachineModel, machines } from './equipment';

/** The machines standing in the 3D stage: the first three that have a model. */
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
    // CONFIRM: Phnom Penh, training, maintenance and repairs, from Facebook posts
    sublead:
      'Beauty care equipment in Phnom Penh, backed by hands-on training, scheduled maintenance and local repair support.',
    message: 'Message us on Telegram',
    equipment: 'Explore the equipment',
    // Typed into the Telegram chat for the visitor.
    telegram: 'Hello CKBS, I found you on your website and would like to know more about your machines.',
    lineup: {
      // CONFIRM: the Facebook page says CKBS supplies "all types of beauty care machines"
      title: 'All types of beauty care machines',
      text: 'See them side by side, then turn each one in 3D on its own page.',
      /** Added while a machine in the stage is still a dust cover. */
      covered: 'The covered shapes are placeholders, not CKBS machines.',
      link: 'Compare all machines',
    },
  },
  partner: {
    title: 'Buying a machine is one day. Running it is every day after.',
    // CONFIRM: founded early 2022, Phnom Penh, supplies machines, training and repairs, from Facebook
    lead: `CKBS started in ${company.founded} in Phnom Penh. A treatment room needs more than a box at the door—it needs the right machine for your menu, operators who know how to run it, and technicians nearby when something needs attention.`,
    link: { to: '/about', label: 'About CKBS' },
    pillars: [
      {
        id: 'selection',
        title: 'Guided machine selection',
        // CONFIRM: languages Khmer, English and Chinese listed on the Facebook page
        text: 'Talk through the treatments you want to offer before choosing a workstation, in Khmer, English or Chinese.',
      },
      {
        id: 'training',
        title: 'Hands-on team training',
        // CONFIRM: theory and hands-on training, from Facebook posts
        text: 'Theory and practical instruction on controls, handpieces and daily care so your staff work with confidence.',
      },
      {
        id: 'backing',
        title: 'Local technical backing',
        // CONFIRM: 1-year hardware warranty, 1 year of free maintenance, and repairs including laser machines, from Facebook
        text: '1-year hardware warranty, 1 year of free maintenance, and repair service in Phnom Penh—including beauty laser machines.',
      },
    ],
  },
  showcase: {
    title: 'Inspect each machine in 360°',
    text: 'Choose a machine, turn it and look at its main parts. Its own page has the specifications.',
    covered: 'Shown under satin placeholders until CKBS confirms the final machine lineup.',
    detailLink: 'Open machine page',
    askButton: 'Ask on Telegram',
    allLink: { to: '/equipment', label: 'See full equipment lineup' },
    telegram: (name: string) => `Hello CKBS, I would like to know more about ${name}.`,
  },
  journey: {
    title: 'How we work with you from day one',
    intro: 'Every machine is supported beyond delivery so your treatment room stays productive.',
    link: { to: '/services', label: 'See full services and support' },
    steps: [
      {
        id: 'consult',
        title: 'Showroom & Telegram consultation',
        // CONFIRM: Phnom Penh location and Telegram consultation, from Facebook
        text: 'Discuss the treatments your business offers and review suitable machines with our team in Phnom Penh.',
      },
      {
        id: 'train',
        title: 'Theory & hands-on training',
        // CONFIRM: theory and hands-on training, from Facebook posts
        text: 'Your operators learn both the treatment principles and practical machine operation.',
      },
      {
        id: 'maintain',
        title: '1-year warranty & free maintenance',
        // CONFIRM: 1-year hardware warranty and 1 year of free maintenance with each machine, from Facebook
        text: 'Each machine includes a 1-year hardware warranty and 1 year of free scheduled maintenance.',
      },
      {
        id: 'repair',
        title: 'Ongoing repairs & laser service',
        // CONFIRM: repairs including all types of beauty laser machines, from Facebook
        text: 'When a machine needs repair—including beauty laser machines—our technicians handle it locally.',
      },
    ],
  },
  sectors: {
    // CONFIRM: posts on the Facebook page address beauty centres, salons and clinics
    title: ['Built for clinics,', 'beauty centres and salons'],
    intro:
      'Different treatment rooms have different demands. We match equipment and after-sales support to how your team operates.',
    groups: [
      {
        id: 'clinics',
        title: 'Aesthetic & skin clinics',
        // CONFIRM: hardware warranty, maintenance and laser repairs, from Facebook
        text: 'High-duty workstations backed by preventive maintenance, hardware warranty coverage and local laser repair support.',
      },
      {
        id: 'centres',
        title: 'Dedicated beauty centres',
        // CONFIRM: theory and hands-on training, from Facebook
        text: 'Versatile care machines paired with theory and hands-on training so growing staff deliver consistent sessions.',
      },
      {
        id: 'salons',
        title: 'Salons adding machine treatments',
        text: 'Clear guidance on choosing reliable equipment and practical operator instruction from the start.',
      },
    ],
    link: { to: '/contact', label: 'Talk to us about your space' },
  },
  contact: {
    title: 'Ready to discuss equipment for your clinic or salon?',
    // CONFIRM: address north of Sovanna market, Phnom Penh, from Facebook
    lead: 'Call us directly, start a pre-filled chat on Telegram, or visit our showroom north of Sovanna market.',
    message: 'Message us on Telegram',
    contactPage: { to: '/contact', label: 'Build a custom inquiry' },
    map: 'Open in Google Maps',
  },
} as const;
