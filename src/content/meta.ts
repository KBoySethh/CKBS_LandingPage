import { company, SITE_URL } from './company';
import { isPending } from './fact';

/** Title, description and sharing tags for a page. Use it in the `meta` export of a route. */
export function pageMeta(title: string | null, description: string) {
  const full = title ? `${title} | ${company.name}` : `${company.name} | Beauty equipment in Phnom Penh`;
  return [
    { title: full },
    { name: 'description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: company.name },
    { property: 'og:title', content: full },
    { property: 'og:description', content: description },
    // Telegram and Facebook only accept a full address, so there is no picture before the site has one.
    ...(isPending(SITE_URL)
      ? []
      : [
          { property: 'og:image', content: `${SITE_URL}/share.jpg` },
          { property: 'og:image:width', content: '1200' },
          { property: 'og:image:height', content: '630' },
          { name: 'twitter:card', content: 'summary_large_image' },
        ]),
  ];
}
