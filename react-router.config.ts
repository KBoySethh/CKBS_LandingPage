import type { Config } from '@react-router/dev/config';
import { machines } from './src/content/equipment';

/** Every page is written to a plain HTML file at build time. There is no server. */
export default {
  appDirectory: 'src',
  ssr: false,
  prerender: {
    paths: [
      '/',
      '/about',
      '/equipment',
      ...machines.map(({ slug }) => `/equipment/${slug}`),
      '/services',
      '/team',
      '/contact',
      // Pages for wrong addresses. finish-build.mjs turns them into 404.html files, and Cloudflare
      // shows the nearest one. Each must match the route a wrong address there would match.
      '/404',
      '/equipment/404',
    ],
    concurrency: 4,
  },
} satisfies Config;
