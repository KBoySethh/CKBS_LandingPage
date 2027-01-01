/** Words around the pages: header, menu, footer and the error page. */
export const layoutCopy = {
  skip: 'Skip to content',
  home: 'CKBS home',
  menu: 'Menu',
  message: 'Message us',
  messageOn: ['Message us on', 'Telegram'],
  telegram: 'Message us on Telegram',
  facebook: 'Follow us on Facebook',
  call: 'Call',
  map: 'Open the map',
  // Shown while DRAFT is true. The middle part is striped, like the placeholders it explains.
  draft: ['This site is a draft.', 'Striped areas', 'are waiting for content from CKBS.'],
  error: {
    title: 'This page stopped working',
    text: 'Start again from the home page. If it keeps happening, call us or send us a message.',
    home: 'Go to the home page',
  },
} as const;
