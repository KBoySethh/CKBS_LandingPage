import { existsSync, readdirSync } from 'node:fs';
import { matchRoutes, type RouteObject } from 'react-router';
import { describe, expect, it } from 'vitest';
import config from '../react-router.config';
import { navigation, telegramLink } from '../src/content/company';
import { findMachine, machineHeight, machines } from '../src/content/equipment';
import { isPending, pending } from '../src/content/fact';
import routes from '../src/routes';

const content = import.meta.glob<Record<string, unknown>>('../src/content/*.ts', { eager: true });
const exported: readonly string[] = config.prerender.paths;

/** Every value in the content files, however deep, with the key it is stored under. */
function* everything(value: unknown, key = ''): Generator<[key: string, value: unknown]> {
  yield [key, value];
  if (typeof value !== 'object' || value === null) return;
  for (const [name, child] of Object.entries(value)) yield* everything(child, name);
}
const values = Object.values(content).flatMap((file) => [...everything({ ...file })]);

/** The path of the route that answers an address, for example "equipment/:slug/*". */
const routeFor = (address: string) =>
  matchRoutes(routes as RouteObject[], address.split(/[?#]/)[0])?.at(-1)?.route.path ?? (address === '/' ? '/' : '*');

describe('facts', () => {
  it('tells a missing fact from a real one', () => {
    expect(isPending(pending('The logo'))).toBe(true);
    for (const real of ['The logo', '', 0, null, undefined, [], ['pending'], { name: 'pending' }]) {
      expect(isPending(real)).toBe(false);
    }
  });
});

describe('telegramLink', () => {
  it.each([
    'A & B = 100% #1 + more?',
    'First line\nSecond line',
    'សួស្តី CKBS',
    'https://example.com/?text=other&x=1',
  ])('delivers %j unchanged', (message) => {
    const link = new URL(telegramLink(message));
    expect(link.origin).toBe('https://t.me');
    expect([...link.searchParams]).toEqual([['text', message]]);
  });
});

describe('machines', () => {
  it('have their own address, safe to use in a link', () => {
    const slugs = machines.map(({ slug }) => slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('are found by their slug', () => {
    for (const machine of machines) expect(findMachine(machine.slug)).toBe(machine);
    expect(findMachine('no-such-machine')).toBeUndefined();
  });

  it('share a route with every wrong address below /equipment, which gets equipment/404.html', () => {
    const route = routeFor('/equipment/404');
    expect(exported).toContain('/equipment/404');
    for (const address of [`/equipment/${machines[0].slug}`, '/equipment/no-such-machine', '/equipment/no/such/page']) {
      expect(routeFor(address), address).toBe(route);
    }
  });

  it('have hotspots inside their own height, each with its own id', () => {
    for (const machine of machines) {
      const { slug, hotspots } = machine;
      expect(new Set(hotspots.map(({ id }) => id)).size, slug).toBe(hotspots.length);
      for (const { id, at } of hotspots) {
        expect(at[1], `${slug} ${id}`).toBeGreaterThanOrEqual(0);
        expect(at[1], `${slug} ${id}`).toBeLessThanOrEqual(machineHeight(machine));
      }
    }
  });
});

describe('links and pages', () => {
  it('exports every page that has a fixed address', () => {
    const fixed = routes.flatMap(({ path, index }) => (index ? '/' : path && !/[:*]/.test(path) ? `/${path}` : []));
    expect(fixed).not.toHaveLength(0);
    expect(exported).toEqual(expect.arrayContaining(fixed));
  });

  it('leads every link in the navigation and the content to an exported page', () => {
    const links = values.filter(([key, value]) => key === 'to' && typeof value === 'string').map(([, to]) => to as string);
    expect(links).toEqual(expect.arrayContaining(navigation.map(({ to }) => to)));
    for (const link of links) {
      expect(routeFor(link), link).not.toBe('*');
      expect(exported).toContain(link.split(/[?#]/)[0]);
    }
  });
});

describe('files named in the content', () => {
  const inFolder = (folder: string, type: RegExp) =>
    existsSync(folder) ? readdirSync(folder).filter((file) => type.test(file)) : [];
  const models = inFolder('public/models', /\.glb$/);
  const pictures = inFolder('src/assets/images', /\.(avif|webp)$/);

  it('has every 3D model', ({ skip }) => {
    skip(models.length === 0, 'public/models is still empty. Run "npm run covers" or "npm run model".');
    const named = machines.flatMap(({ model }) => (model ? [model.src, model.lowSrc ?? model.src] : []));
    expect(named.filter((file) => !existsSync(`public${file}`))).toEqual([]);
  });

  it('has every picture, as AVIF and as WebP', ({ skip }) => {
    skip(pictures.length === 0, 'src/assets/images is still empty. Run "npm run covers" or "npm run images".');
    const named = machines.flatMap(({ still, photos }) => [
      still,
      ...(isPending(photos) ? [] : photos.map(({ name }) => name)),
    ]);
    const missing = named.flatMap((name) =>
      ['avif', 'webp'].filter((type) => !pictures.some((file) => new RegExp(`^${name}-\\d+x\\d+\\.${type}$`).test(file)))
        .map((type) => `${name} (${type})`),
    );
    expect(missing).toEqual([]);
  });
});
