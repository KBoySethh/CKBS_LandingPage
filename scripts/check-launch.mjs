/**
 * Lists everything between this draft and a public launch.
 *
 *   npm run check:launch
 *   npm run check:launch -- --markdown      the same list as a checklist
 *
 * Ends with exit code 1 while anything is left.
 */
import { existsSync, realpathSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = process.cwd();
const COMPANY = 'src/content/company.ts';
/** What Cloudflare Pages takes on the free plan. */
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 20_000;

const shortPath = (file) => path.relative(root, file).replaceAll('\\', '/');
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const isPending = (value) => typeof value === 'object' && value !== null && 'pending' in value;

/*
 * A text search alone would miss how often a helper calls pending(), so the content files are opened
 * for real. Two hooks make that possible in plain Node: one adds the .ts that Vite lets us leave out,
 * the other wraps pending() to note the file and line of every call.
 */
const PROBE = '?probe';
const calls = new Map();
let hooked = false;

function addHooks() {
  if (hooked) return;
  hooked = true;
  globalThis.notePending = (value) => {
    const stack = new Error().stack.split('\n');
    const caller = stack.slice(stack.findIndex((line) => line.includes(PROBE)) + 1).find((line) => line.includes('file:'));
    const [, url, line] = /(file:.+?):(\d+):\d+\)?$/.exec(caller) ?? [];
    calls.set(value, { file: shortPath(fileURLToPath(url)), line: Number(line) });
    return value;
  };
  registerHooks({
    resolve(specifier, context, next) {
      let found;
      try {
        found = next(specifier, context);
      } catch (error) {
        if (!specifier.startsWith('.')) throw error;
        found = next(`${specifier}.ts`, context);
      }
      const isFact = found.url.endsWith('/src/content/fact.ts') && !context.parentURL?.endsWith(PROBE);
      return isFact ? { ...found, url: found.url + PROBE } : found;
    },
    load(url, context, next) {
      if (!url.endsWith(PROBE)) return next(url, context);
      const real = JSON.stringify(url.slice(0, -PROBE.length));
      const source = `import { pending as real } from ${real};
        export * from ${real};
        export const pending = (need) => notePending(real(need));`;
      return { format: 'module', source, shortCircuit: true };
    },
  });
}

/** Opens a content file, for example src/content/company.ts, and returns what it exports. */
export function importContent(file) {
  addHooks();
  return import(pathToFileURL(path.resolve(root, file)).href);
}

/** The address of the site without a slash at the end, or null while there is none. */
export function siteAddress({ SITE_URL }) {
  if (typeof SITE_URL !== 'string' || SITE_URL === '') return null;
  const url = URL.canParse(SITE_URL) ? new URL(SITE_URL) : null;
  if (url?.protocol !== 'https:' || url.pathname !== '/') {
    throw new Error(`SITE_URL in ${COMPANY} must look like https://www.example.com. It is "${SITE_URL}".`);
  }
  return url.origin;
}

async function listFiles(folder) {
  if (!existsSync(folder)) return [];
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
}

/** Visits every object in a value, with the names of the things around it, such as "Machine A". */
function walk(value, visit, labels = [], around = []) {
  if (typeof value !== 'object' || value === null || around.includes(value)) return;
  visit(value, labels);
  const name = ['name', 'placeholderName', 'label', 'question', 'title']
    .map((key) => value[key])
    .find((text) => typeof text === 'string');
  // In a set of lists, such as the questions for each service, the key says what a list is about.
  const lists = Object.values(value).every(Array.isArray) && !Array.isArray(value);
  for (const [key, child] of Object.entries(value)) {
    const label = name ?? (lists ? capital(key) : null);
    walk(child, visit, label ? [...labels, label] : labels, [...around, value]);
  }
}

/** pending() calls that did not run when the files were opened, because they sit in a function or a component. */
function searchPending(file, text) {
  const found = [];
  for (const match of text.matchAll(/(?<!function )\bpending\(\s*(?:(['"`])([\s\S]*?)\1)?/g)) {
    const before = text.slice(text.lastIndexOf('\n', match.index) + 1, match.index);
    if (/^\s*(\*|\/\*)|\/\//.test(before)) continue;
    const line = text.slice(0, match.index).split('\n').length;
    found.push({ need: match[2] ?? 'Something, see the code', file, line });
  }
  return found;
}

/** `// CONFIRM:` comments, with the words on the line below that they are about. */
function searchConfirm(file, text) {
  const lines = text.split(/\r?\n/);
  return lines.flatMap((line, i) => {
    const start = /(?:\/\/|\/\*)\s*CONFIRM:\s*(.*?)\s*(?:\*\/\}?)?$/.exec(line);
    if (!start) return [];
    let note = start[1];
    let next = i + 1;
    for (; /^\s*\/\/(?!\s*CONFIRM:)/.test(lines[next] ?? ''); next++) note += ` ${lines[next].trim().slice(2).trim()}`;
    const words = (code = '') =>
      [...code.matchAll(/(\w+: )?(['"`])(.*?)\2/g)]
        .filter(([, key]) => !/^(id|href|to|src): /.test(key ?? ''))
        .map(([, , , words]) => words.replace(/\$\{.*?\}/g, '...'))
        .join(' ');
    const claim = words(lines[next]) || words(lines[next + 1]);
    return [{ text: capital(note), claim, file, line: i + 1 }];
  });
}

async function readSource() {
  const files = (await listFiles(path.join(root, 'src'))).filter((file) => /\.tsx?$/.test(file)).sort();
  const texts = await Promise.all(files.map((file) => readFile(file, 'utf8')));
  return files.map((file, i) => ({ file: shortPath(file), text: texts[i] }));
}

async function checkContent(source) {
  const needs = [];
  const covered = new Set();
  const broken = [];
  const seen = new Map();

  for (const { file } of source.filter(({ file }) => file.startsWith('src/content/'))) {
    let content;
    try {
      content = await importContent(file);
    } catch (error) {
      broken.push(`${file} could not be opened, so this list may be incomplete: ${error.message}`);
      continue;
    }
    const visit = (value, labels) => {
      if (value.kind === 'cover') covered.add(labels.at(-1) ?? file);
      if (!isPending(value)) return;
      if (!seen.has(value)) seen.set(value, { labels: new Set(), file });
      if (labels.length > 0) seen.get(value).labels.add(labels.join(', '));
    };
    for (const value of Object.values(content)) walk(value, visit);
  }

  for (const value of new Set([...seen.keys(), ...calls.keys()])) {
    const { labels = new Set(), file } = seen.get(value) ?? {};
    needs.push({ need: value.pending, labels, file, ...calls.get(value) });
  }
  const ran = new Set([...calls.values()].map(({ file, line }) => `${file}:${line}`));
  for (const { file, text } of source) {
    if (file === 'src/content/fact.ts') continue;
    const missed = searchPending(file, text).filter(({ line }) => !ran.has(`${file}:${line}`));
    needs.push(...missed.map((item) => ({ ...item, labels: new Set() })));
  }
  needs.sort((a, b) => a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0));
  return { needs, covered: [...covered], broken };
}

/** One line for each call in the code, so a machine helper is not repeated for every machine. */
function groupNeeds(needs) {
  const groups = Map.groupBy(needs, ({ need, file, line }) => `${file}:${line}:${need}`);
  return [...groups.values()].map((group) => {
    const labels = [...new Set(group.flatMap(({ labels }) => [...labels]))];
    const { need, file, line } = group[0];
    const about = labels.length > 0 ? `${labels.join(', ')}: ` : '';
    const times = group.length > Math.max(1, labels.length) ? ` (${group.length} of these)` : '';
    return { text: about + need + times, file, line };
  });
}

async function checkBuild(source) {
  const folder = path.join(root, 'build/client');
  const files = await listFiles(folder);
  const pages = files.filter((file) => file.endsWith('.html') && path.basename(file) !== '404.html');
  if (pages.length === 0) return ['The site is not built, so its files could not be checked. Run npm run build first.'];

  const list = [];
  const changed = await Promise.all(
    [...source.map(({ file }) => file), ...(await listFiles(path.join(root, 'public')))].map(
      async (file) => (await stat(path.resolve(root, file))).mtimeMs,
    ),
  );
  if (Math.max(...changed) > (await stat(path.join(folder, 'index.html'))).mtimeMs) {
    list.push('The built site is older than the latest change. Run npm run build again.');
  }
  const sizes = await Promise.all(files.map(async (file) => (await stat(file)).size));
  files.forEach((file, i) => {
    if (sizes[i] <= MAX_BYTES) return;
    list.push(`${shortPath(file)} is ${(sizes[i] / 1024 / 1024).toFixed(1)} MB. The web host takes no file over 25 MB.`);
  });
  if (files.length > MAX_FILES) {
    list.push(`The site has ${files.length} files. The web host takes no more than ${MAX_FILES}.`);
  }
  const html = await Promise.all(pages.map((page) => readFile(page, 'utf8')));
  // src/content/meta.ts adds the picture as soon as the site has an address.
  const company = await importContent(COMPANY).catch(() => null);
  const hasAddress = typeof company?.SITE_URL === 'string' && company.SITE_URL !== '';
  const without = pages.filter((_, i) => !/<meta[^>]+property="og:image"[^>]+content="https:/.test(html[i]));
  if (hasAddress && without.length > 0) {
    const where = without.length === pages.length ? 'any page' : without.map(shortPath).join(', ');
    list.push(`There is no sharing picture (og:image) on ${where}, so a link sent on Telegram or Facebook shows no photo.`);
  }
  return list;
}

async function checkCompany() {
  const list = [];
  const company = await importContent(COMPANY).catch(() => null);
  if (!company) return list;
  try {
    // A pending address is already on the list of things to supply.
    if (!siteAddress(company) && !isPending(company.SITE_URL)) {
      list.push(`The site has no web address yet. Write it in ${COMPANY} as SITE_URL.`);
    }
  } catch (error) {
    list.push(error.message);
  }
  if (company.DRAFT !== false) {
    list.push(
      `The site is still marked as a draft, so search engines are kept out. When all the rest is done, set DRAFT to false in ${COMPANY} and build again.`,
    );
  }
  return list;
}

/** src/content/equipmentPages.ts becomes "Equipment pages". */
const fileTitle = (file) =>
  capital(
    path
      .parse(file)
      .name.replace(/([A-Z])/g, ' $1')
      .trim()
      .toLowerCase(),
  );

function print({ needs, claims, covered, steps }, markdown) {
  const total = needs.length + claims.length + covered.length + steps.length;
  if (total === 0) {
    console.log('Nothing is left. The site is ready for a public launch.');
    return total;
  }
  const bullet = markdown ? '- [ ]' : '  -';
  const heading = (text, level) => {
    if (markdown) console.log(`\n${'#'.repeat(level)} ${text}\n`);
    else console.log(`\n${level < 3 ? '' : '  '}${text}`);
  };
  const place = ({ file, line }) => {
    const text = line ? `${file}:${line}` : file;
    return markdown ? `\`${text}\`` : text;
  };
  const perFile = (items, render) => {
    for (const [file, group] of Map.groupBy(items, (item) => item.file)) {
      heading(fileTitle(file), 3);
      for (const item of group) console.log(`${bullet} ${render(item)}  [${place(item)}]`);
    }
  };

  console.log(`${markdown ? '# ' : ''}Before the CKBS site can go public`);
  if (needs.length > 0) {
    heading(`CKBS needs to supply (${needs.length})`, 2);
    perFile(groupNeeds(needs), ({ text }) => text);
  }
  if (covered.length > 0) {
    heading(`Machines still under a dust cover (${covered.length})`, 2);
    for (const name of covered) console.log(`${bullet} ${name}: a 3D model of the real machine, as a GLB file`);
  }
  if (claims.length > 0) {
    heading(`CKBS needs to confirm (${claims.length})`, 2);
    console.log('Taken from the public Facebook page, the brochures and the photos. After a yes, delete the CONFIRM comment above the line.');
    perFile(claims, ({ text, claim }) => (claim ? `"${claim}" (${text})` : text));
  }
  if (steps.length > 0) {
    heading(`Work on the site (${steps.length})`, 2);
    for (const step of steps) console.log(`${bullet} ${step}`);
  }
  console.log(`\n${total} things left before launch.`);
  return total;
}

async function main() {
  const source = await readSource();
  const { needs, covered, broken } = await checkContent(source);
  const claims = source.flatMap(({ file, text }) => searchConfirm(file, text));
  const steps = [...broken, ...(await checkBuild(source)), ...(await checkCompany())];
  const total = print({ needs, claims, covered, steps }, process.argv.includes('--markdown'));
  if (total > 0) process.exitCode = 1;
}

// finish-build.mjs imports this file too, and must not start the check.
if (process.argv[1] && path.relative(realpathSync(process.argv[1]), import.meta.filename) === '') await main();
