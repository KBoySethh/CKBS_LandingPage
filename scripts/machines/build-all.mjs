/**
 * Builds the 3D models of the machines from the code in this folder.
 *
 *   npm run machines                 every machine
 *   npm run machines -- picoevo      one or more machines
 *
 * Writes incoming/<slug>-raw.glb. Then run `npm run model -- incoming/<slug>-raw.glb <slug>` and
 * `npm run stills -- <slug>`, which make the files the site uses.
 */
import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { exportMachine } from './kit.mjs';

const folder = import.meta.dirname;
const target = path.resolve(folder, '../../incoming');
const tools = ['kit.mjs', 'build-all.mjs'];

const all = (await readdir(folder)).filter((file) => file.endsWith('.mjs') && !tools.includes(file)).map((file) => file.slice(0, -4));
const wanted = process.argv.slice(2);
const unknown = wanted.filter((slug) => !existsSync(path.join(folder, `${slug}.mjs`)) || tools.includes(`${slug}.mjs`));

if (unknown.length > 0) {
  console.error(`There is no machine called ${unknown.join(', ')}. Use one of these: ${all.join(', ')}.`);
  process.exitCode = 1;
} else {
  for (const slug of wanted.length > 0 ? wanted : all) {
    const { build } = await import(pathToFileURL(path.join(folder, `${slug}.mjs`)).href);
    const { spots, ...model } = await build();
    const result = await exportMachine(model, path.join(target, `${slug}-raw.glb`), spots);
    console.log(
      `${slug}: ${result.width} m wide, ${result.height} m high, ${result.depth} m deep, ` +
        `${result.triangles.toLocaleString('en')} triangles, ${result.materials} materials`,
    );
    for (const [name, at] of Object.entries(result.spots)) console.log(`  ${name}: [${at.join(', ')}]`);
  }
}
