/**
 * Makes the dust covers that stand in for machines until CKBS supplies real models: `npm run covers`.
 * Cloth falls over plain hidden volumes (shapes.mjs). Only the cloth goes into the files.
 */
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { drape } from './cloth.mjs';
import { writeCover } from './export.mjs';
import { covers } from './shapes.mjs';

if (isMainThread) {
  const folder = fileURLToPath(new URL('../../public/models/', import.meta.url));
  await mkdir(folder, { recursive: true });
  await Promise.all(
    Object.keys(covers).map(
      (name) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), { workerData: { name, folder } });
          worker.on('message', (lines) => console.log(lines.join('\n')));
          worker.on('error', reject);
          worker.on('exit', resolve);
        }),
    ),
  );
} else {
  const { name, folder } = workerData;
  parentPort.postMessage(await writeCover(folder, name, drape(covers[name])));
}
