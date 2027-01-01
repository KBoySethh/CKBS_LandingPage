/**
 * Runs after `react-router build`. Turns about/index.html into about.html, which Cloudflare Pages
 * serves at /about without a redirect, puts the "not found" page where Cloudflare looks for it, and
 * writes robots.txt and sitemap.xml.
 */
import { existsSync } from 'node:fs';
import { readdir, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { importContent, siteAddress } from './check-launch.mjs';

const root = path.resolve('build/client');

async function flatten(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const child = path.join(folder, entry.name);
    await flatten(child);
    const page = path.join(child, 'index.html');
    if (existsSync(page)) {
      await rename(page, `${child}.html`);
      if ((await readdir(child)).length === 0) await rmdir(child);
    }
  }
}

/** equipment/machine-a.html is served at /equipment/machine-a, and index.html at /. */
async function listPages() {
  const files = await readdir(root, { recursive: true });
  return files
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('.html') && path.basename(file) !== '404.html')
    .map((file) => `/${file.replace(/\.html$/, '')}`.replace(/^\/index$/, '/'))
    .sort();
}

/**
 * A draft asks search engines not to list anything, pictures and models included. They must be able
 * to open the site to read that, so robots.txt lets them in.
 */
async function hideDraft() {
  const file = path.join(root, '_headers');
  const headers = existsSync(file) ? await readFile(file, 'utf8') : '';
  const hide = '/*\n  X-Robots-Tag: noindex, nofollow\n';
  const everywhere = /^\/\*\r?\n/m;
  await writeFile(file, everywhere.test(headers) ? headers.replace(everywhere, hide) : headers + hide);
}

/** A public site shows search engines the way to every page. */
async function writeSearchFiles() {
  const company = await importContent('src/content/company.ts');
  const address = siteAddress(company);
  const robots = path.join(root, 'robots.txt');
  await rm(path.join(root, 'sitemap.xml'), { force: true });

  if (company.DRAFT !== false) {
    await Promise.all([writeFile(robots, 'User-agent: *\nAllow: /\n'), hideDraft()]);
    return 'Search engines are asked not to list the site, because it is still a draft.';
  }
  if (!address) {
    await writeFile(robots, 'User-agent: *\nAllow: /\n');
    return 'Search engines are welcome, but there is no sitemap: SITE_URL is missing in src/content/company.ts.';
  }
  const pages = await listPages();
  const urls = pages.map((page) => `  <url><loc>${address}${encodeURI(page)}</loc></url>\n`).join('');
  await Promise.all([
    writeFile(robots, `User-agent: *\nAllow: /\n\nSitemap: ${address}/sitemap.xml\n`),
    writeFile(
      path.join(root, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`,
    ),
  ]);
  return `Search engines are welcome. sitemap.xml lists ${pages.length} pages.`;
}

await flatten(root);
// Every page is exported, so an unknown address must be a real 404 and not an empty app.
await rm(path.join(root, '__spa-fallback.html'), { force: true });
if (!existsSync(path.join(root, '404.html'))) throw new Error('404.html was not exported');
console.log(await writeSearchFiles());
console.log('Pages are ready in build/client');
