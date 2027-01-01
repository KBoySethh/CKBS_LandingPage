import { existsSync } from 'node:fs';
import { open, readFile, utimes } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { makeProject, run } from './project';

const fact = await readFile('src/content/fact.ts', 'utf8');
const page = '<meta property="og:image" content="https://ckbs.example/share.jpg"/>';

/** A site with nothing left to do. Each test breaks one thing. */
const ready = {
  'package.json': '{ "type": "module" }',
  'src/content/fact.ts': fact,
  'src/content/company.ts': `
    import { type Fact, pending } from './fact';
    export const DRAFT = false as boolean;
    export const SITE_URL: string = 'https://ckbs.example';
    export const hours: Fact<string> = 'Every day';
    export const unused = typeof pending;`,
  'build/client/index.html': page,
  'build/client/404.html': '',
};

async function check(files: Record<string, string>, ...args: string[]) {
  const folder = await makeProject({ ...ready, ...files });
  // The files are written together, so the build is given a later date.
  const later = new Date(Date.now() + 60_000);
  await utimes(path.join(folder, 'build/client/index.html'), later, later);
  return run('check-launch.mjs', folder, ...args);
}

describe('npm run check:launch', () => {
  it('passes when nothing is left', async () => {
    const { code, output } = await check({});
    expect(output).toContain('Nothing is left');
    expect(code).toBe(0);
  });

  it('finds missing facts through helpers, templates, functions and components', async () => {
    const { code, output } = await check({
      'src/content/equipment.ts': `
        import { type Fact, pending } from './fact';
        // A comment about pending('nothing') is not a missing fact.
        const make = (letter: string) => ({
          placeholderName: \`Machine \${letter}\`,
          photo: pending(\`Photo of \${letter}\`) as Fact<string>,
          parts: [1, 2].map(() => ({ text: pending('Name of this part') })),
        });
        export const machines = [make('A'), make('B')];
        export const later = () => pending('Only when called');`,
      'src/components/Card.tsx': `
        import { pending } from '../content/fact';
        export const Card = () => <p>{pending("In a component").pending}</p>;`,
    });
    expect(code).toBe(1);
    expect(output).toContain('CKBS needs to supply (8)');
    expect(output).toContain('Machine A: Photo of A  [src/content/equipment.ts:6]');
    expect(output).toContain('Machine B: Photo of B  [src/content/equipment.ts:6]');
    expect(output).toContain('Machine A, Machine B: Name of this part (4 of these)  [src/content/equipment.ts:7]');
    expect(output).toContain('Only when called  [src/content/equipment.ts:10]');
    expect(output).toContain('In a component  [src/components/Card.tsx:3]');
    expect(output).not.toContain('nothing');
  });

  it('lists what CKBS has to confirm, with the words it is about', async () => {
    const { code, output } = await check({
      'src/content/about.ts': `
        export const about = {
          // CONFIRM: phone number on the Facebook page,
          // which may be old
          phone: { label: '069', href: 'tel:069' },
          // CONFIRM: the slogan
          slogan: "We're here",
        };`,
    });
    expect(code).toBe(1);
    expect(output).toContain('CKBS needs to confirm (2)');
    expect(output).toContain('"069" (Phone number on the Facebook page, which may be old)  [src/content/about.ts:3]');
    expect(output).toContain(`"We're here" (The slogan)  [src/content/about.ts:6]`);
  });

  it('lists machines that still have a dust cover', async () => {
    const { code, output } = await check({
      'src/content/equipment.ts': `export const machines = [
        { name: 'Real one', model: { kind: 'real' } },
        { name: 'Hidden one', model: { kind: 'cover' } },
      ];`,
    });
    expect(code).toBe(1);
    expect(output).toContain('dust cover (1)');
    expect(output).toContain('Hidden one');
    expect(output).not.toContain('Real one');
  });

  it('asks for the web address and the end of the draft', async () => {
    const { code, output } = await check({
      'src/content/company.ts': 'export const DRAFT = true;',
      'build/client/about.html': '<title>About</title>',
    });
    expect(code).toBe(1);
    expect(output).toContain('Work on the site (2)');
    expect(output).toContain('no web address yet');
    expect(output).toContain('still marked as a draft');
  });

  // Without an address the pages cannot have one: see src/content/meta.ts.
  it('asks for a sharing picture once the site has an address', async () => {
    const { code, output } = await check({ 'build/client/about.html': '<title>About</title>' });
    expect(code).toBe(1);
    expect(output).toContain('Work on the site (1)');
    expect(output).toContain('no sharing picture (og:image) on build/client/about.html,');
  });

  it('says so when a content file cannot be opened', async () => {
    const { code, output } = await check({ 'src/content/broken.ts': 'export const a = ;' });
    expect(code).toBe(1);
    expect(output).toContain('src/content/broken.ts could not be opened');
  });

  it('finds an old build and a file that is too large for the web host', async () => {
    const folder = await makeProject({ ...ready, 'build/client/models/big.glb': '' });
    const file = await open(path.join(folder, 'build/client/models/big.glb'), 'r+');
    await file.truncate(26 * 1024 * 1024);
    await file.close();
    const earlier = new Date(Date.now() - 60_000);
    await utimes(path.join(folder, 'build/client/index.html'), earlier, earlier);
    const { code, output } = await run('check-launch.mjs', folder);
    expect(code).toBe(1);
    expect(output).toContain('build/client/models/big.glb is 26.0 MB');
    expect(output).toContain('older than the latest change');
  });

  it('prints a checklist with --markdown', async () => {
    const { output } = await check({ 'src/content/company.ts': 'export const DRAFT = true;' }, '--markdown');
    expect(output).toContain('## Work on the site (2)');
    expect(output).toMatch(/^- \[ \] The site is still marked as a draft/m);
  });
});

describe('finish-build', () => {
  const exported = {
    ...ready,
    'build/client/index.html': 'home',
    'build/client/about/index.html': 'about',
    'build/client/equipment/index.html': 'equipment',
    'build/client/equipment/machine-a/index.html': 'machine',
    'build/client/404/index.html': 'missing',
    'build/client/equipment/404/index.html': 'no such machine',
    'build/client/__spa-fallback.html': 'fallback',
  };
  const company = (draft: boolean, address = '') =>
    `import { pending } from './fact';
     export const DRAFT = ${draft};
     export const SITE_URL = ${address ? `'${address}'` : "pending('The web address')"};`;

  async function finish(files: Record<string, string>) {
    const folder = await makeProject({ ...exported, ...files });
    const result = await run('finish-build.mjs', folder);
    const file = (name: string) => path.join(folder, 'build/client', name);
    const read = (name: string) => (existsSync(file(name)) ? readFile(file(name), 'utf8') : null);
    return { ...result, read };
  }

  it('puts pages where Cloudflare serves them without a redirect', async () => {
    const { code, read } = await finish({});
    expect(code).toBe(0);
    expect(await read('about.html')).toBe('about');
    expect(await read('equipment.html')).toBe('equipment');
    expect(await read('equipment/machine-a.html')).toBe('machine');
    expect(await read('404.html')).toBe('missing');
    expect(await read('equipment/404.html')).toBe('no such machine');
    expect(await read('__spa-fallback.html')).toBeNull();
  });

  it('keeps a draft out of search results, even when it has an address', async () => {
    const { read } = await finish({
      'src/content/company.ts': company(true, 'https://ckbs.example'),
      'build/client/_headers': '/assets/*\n  Cache-Control: immutable\n\n/*\n  Referrer-Policy: no-referrer\n',
    });
    expect(await read('_headers')).toBe(
      '/assets/*\n  Cache-Control: immutable\n\n/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n',
    );
    // A crawler that is locked out never sees the noindex, and may still list the address.
    expect(await read('robots.txt')).not.toContain('Disallow');
    expect(await read('sitemap.xml')).toBeNull();
  });

  it('does not hide a public site', async () => {
    const { read } = await finish({
      'src/content/company.ts': company(false, 'https://ckbs.example'),
      'build/client/_headers': '/*\n  Referrer-Policy: no-referrer\n',
    });
    expect(await read('_headers')).not.toContain('noindex');
  });

  it('lists every page except the 404 pages once the site is public', async () => {
    const { read } = await finish({ 'src/content/company.ts': company(false, 'https://ckbs.example/') });
    expect(await read('robots.txt')).toMatch(/^Sitemap: https:\/\/ckbs\.example\/sitemap\.xml$/m);
    expect(await read('robots.txt')).not.toContain('Disallow');
    const pages = [...(await read('sitemap.xml'))!.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
    expect(pages).toEqual(['', 'about', 'equipment', 'equipment/machine-a'].map((page) => `https://ckbs.example/${page}`));
  });

  it('writes no sitemap without an address, and stops at a wrong one', async () => {
    const without = await finish({ 'src/content/company.ts': company(false) });
    expect(without.code).toBe(0);
    expect(await without.read('robots.txt')).not.toMatch(/Sitemap|Disallow/);
    expect(await without.read('sitemap.xml')).toBeNull();
    const wrong = await finish({ 'src/content/company.ts': company(false, 'www.ckbs.example') });
    expect(wrong.code).toBe(1);
    expect(wrong.output).toContain('must look like https://www.example.com');
  });
});
