/**
 * Prepares a manufacturer's 3D model for the site.
 *
 *   npm run model -- <in.glb> <slug>
 *
 * Writes public/models/<slug>.glb and a lighter <slug>-low.glb for phones. The original is only read.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  cloneDocument,
  dedup,
  dequantize,
  flatten,
  getBounds,
  getGLPrimitiveCount,
  join,
  meshopt,
  metalRough,
  prune,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const MB = 1024 * 1024;
/** Cloudflare Pages refuses larger files. */
const HARD_LIMIT = 25 * MB;
const DESKTOP = { label: 'computers', texture: 2048, bytes: 5 * MB, triangles: 250_000, drawCalls: 50 };
const PHONE = { label: 'phones', texture: 1024, bytes: 1.5 * MB, triangles: 80_000, drawCalls: 50 };

/** A mistake the person running the script can fix. Shown without a stack trace. */
class Problem extends Error {}

const ASK_FOR_GLB =
  'Ask the manufacturer for a GLB file. Or open the model in Blender, which is free, and choose File, Export, glTF 2.0 with the format "glTF Binary (.glb)".';

/** Looks into the file before it is opened, so a wrong kind of file gets a useful answer. */
function checkFile(bytes, file) {
  const name = path.basename(file);
  if (bytes.toString('latin1', 0, 4) !== 'glTF' || bytes.length < 20) {
    const what = /\.glb$/i.test(name) ? 'is damaged, or not really a GLB file' : 'is not a GLB file, and the site needs GLB';
    throw new Problem(`${name} ${what}. ${ASK_FOR_GLB}`);
  }
  if (bytes.readUInt32LE(4) !== 2) {
    throw new Problem(`${name} uses an old version of the format. Ask for "glTF 2.0", saved as GLB.`);
  }
  if (bytes.readUInt32LE(8) > bytes.length) {
    throw new Problem(`${name} is incomplete. The download or copy probably stopped halfway. Get the file again.`);
  }

  const { extensionsUsed = [] } = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  if (extensionsUsed.includes('KHR_draco_mesh_compression')) {
    throw new Problem(
      `${name} is already compressed with Draco, which this tool cannot open. Ask the manufacturer to export it without Draco compression. ` +
        'In Blender: import it, then export it as GLB with "Compression" switched off.',
    );
  }
  if (extensionsUsed.includes('KHR_texture_basisu')) {
    throw new Problem(
      `The surface pictures in ${name} are KTX2 files, which this tool cannot open. Ask the manufacturer to export it with PNG or JPEG pictures.`,
    );
  }
}

const theScene = (document) => document.getRoot().getDefaultScene() ?? document.getRoot().listScenes()[0];

/** Every surface that is drawn, with the node it hangs on. */
function* surfaces(document) {
  const nodes = [];
  theScene(document)?.traverse((node) => nodes.push(node));
  for (const node of nodes) {
    // Modes 4 and up are triangles. Loose points and lines are not counted.
    for (const part of node.getMesh()?.listPrimitives() ?? []) if (part.getMode() >= 4) yield { node, part };
  }
}

function measure(document, bytes) {
  const parts = [...surfaces(document)];
  return {
    bytes,
    triangles: parts.reduce((total, { part }) => total + getGLPrimitiveCount(part), 0),
    drawCalls: parts.length,
    texture: Math.max(0, ...document.getRoot().listTextures().flatMap((texture) => texture.getSize() ?? 0)),
  };
}

const FRONT_PART = /screen|display|monitor|lcd|touch|panel|button|front|logo/i;
const SIDES = {
  '+z': 'towards you',
  '-z': 'away from you',
  '+x': 'to the right',
  '-x': 'to the left',
};

/**
 * A guess at the front. A part called "screen" and the like settles it by where it sits. Without one,
 * the front is taken to be the side with clearly the most detail.
 */
function guessFront(document, { min, max }) {
  const detail = { '+z': 0, '-z': 0, '+x': 0, '-x': 0 };
  const front = { x: 0, z: 0, points: 0, name: '' };
  const [a, b, c] = [[], [], []];

  for (const { node, part } of surfaces(document)) {
    const position = part.getAttribute('POSITION');
    const indices = part.getIndices();
    const matrix = node.getWorldMatrix();
    const read = (i, out) => {
      const [x, y, z] = position.getElement(indices ? indices.getScalar(i) : i, out);
      for (let k = 0; k < 3; k++) out[k] = matrix[k] * x + matrix[k + 4] * y + matrix[k + 8] * z + matrix[k + 12];
    };
    const name = [part.getMaterial()?.getName(), node.getName(), node.getMesh().getName()].find((text) =>
      FRONT_PART.test(text ?? ''),
    );
    const count = indices ? indices.getCount() : position.getCount();
    for (let i = 0; i + 2 < count; i += 3) {
      read(i, a);
      read(i + 1, b);
      read(i + 2, c);
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.hypot(nx, nz) > Math.abs(ny) / 2) {
        detail[Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? '+x' : '-x') : nz > 0 ? '+z' : '-z'] += 1;
      }
      if (name) {
        front.x += (a[0] + b[0] + c[0]) / 3;
        front.z += (a[2] + b[2] + c[2]) / 3;
        front.points += 1;
        front.name = name;
      }
    }
  }

  if (front.points > 0) {
    // From -1 at one side of the machine to 1 at the other.
    const share = (k, sum) => (2 * (sum / front.points - min[k])) / (max[k] - min[k] || 1) - 1;
    const x = share(0, front.x);
    const z = share(2, front.z);
    if (Math.max(Math.abs(x), Math.abs(z)) > 0.25) {
      const side = Math.abs(x) > Math.abs(z) ? (x > 0 ? '+x' : '-x') : z > 0 ? '+z' : '-z';
      return { side, reason: `the part called "${front.name}" is on that side` };
    }
  }
  const [first, second] = Object.entries(detail).sort((one, two) => two[1] - one[1]);
  if (first[1] > second[1] * 1.3) return { side: first[0], reason: 'that side has the most detail' };
  return null;
}

/** Cameras and lamps saved in the file would fight with the lights of the site. */
function removeStudio(document) {
  const root = document.getRoot();
  for (const camera of root.listCameras()) camera.dispose();
  const lamps = root.listExtensionsUsed().find(({ extensionName }) => extensionName === 'KHR_lights_punctual');
  lamps?.dispose();
}

/** Smaller pictures, then compressed geometry. Normal maps get a higher quality, or shiny panels look dented. */
const pack = (budget) => {
  const pictures = { encoder: sharp, targetFormat: 'webp', resize: [budget.texture, budget.texture] };
  return [
    textureCompress({ ...pictures, slots: /^normalTexture$/, quality: 92 }),
    textureCompress({ ...pictures, slots: /^(?!normalTexture$)/, quality: 82 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  ];
};

const number = (value) => value.toLocaleString('en');
const megabytes = (bytes) => `${(bytes / MB).toFixed(bytes < MB ? 2 : 1)} MB`;

function printTable(columns) {
  const rows = [
    ['', ...columns.map(({ title }) => title)],
    ['File size', ...columns.map(({ bytes }) => megabytes(bytes))],
    ['Triangles', ...columns.map(({ triangles }) => number(triangles))],
    ['Draw calls', ...columns.map(({ drawCalls }) => number(drawCalls))],
    ['Largest picture', ...columns.map(({ texture }) => (texture ? `${texture} px` : 'none'))],
  ];
  for (const [label, ...cells] of rows) console.log(label.padEnd(17) + cells.map((cell) => cell.padStart(16)).join(''));
}

function warnings(result, budget) {
  const list = [];
  if (result.bytes > budget.bytes) {
    list.push(`The file for ${budget.label} is ${megabytes(result.bytes)}. It should stay under ${megabytes(budget.bytes)}.`);
  }
  if (result.triangles > budget.triangles) {
    list.push(
      `The file for ${budget.label} has ${number(result.triangles)} triangles. Under ${number(budget.triangles)} runs smoothly. Ask the manufacturer for a lighter model, made for the web or for games.`,
    );
  }
  if (result.drawCalls > budget.drawCalls) {
    list.push(
      `The file for ${budget.label} is drawn in ${number(result.drawCalls)} steps. Under ${budget.drawCalls} runs smoothly. Ask for a model with fewer separate materials.`,
    );
  }
  return list;
}

async function main() {
  const [file, slug, ...rest] = process.argv.slice(2);
  if (!file || !slug || rest.length > 0) {
    throw new Problem('How to use it:\n  npm run model -- "C:\\Models\\machine.glb" machine-a\nPut the file name in quotes if it has a space.');
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    throw new Problem(`"${slug}" cannot be used in a web address. Use small letters, numbers and single dashes, like machine-a.`);
  }
  const folder = path.resolve('public/models');
  const targets = [`${slug}.glb`, `${slug}-low.glb`].map((name) => path.join(folder, name));
  if (targets.some((target) => path.relative(target, path.resolve(file)) === '')) {
    throw new Problem('This would replace the original with the result. Keep the original outside public/models.');
  }

  const input = await readFile(file).catch((error) => {
    throw new Problem(error.code === 'ENOENT' ? `Nothing found at ${path.resolve(file)}` : error.message);
  });
  checkFile(input, file);

  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const io = new NodeIO()
    .setLogger(new Logger(Logger.Verbosity.WARN))
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const document = await io.readBinary(input).catch((error) => {
    throw new Problem(`${path.basename(file)} could not be opened (${error.message}). ${ASK_FOR_GLB}`);
  });

  const before = measure(document, input.length);
  if (before.triangles === 0) throw new Problem(`${path.basename(file)} opens, but there is no 3D surface in it.`);
  const box = getBounds(theScene(document));
  const [width, height, depth] = box.max.map((value, i) => value - box.min[i]);
  const front = guessFront(document, box);

  removeStudio(document);
  // three.js no longer shows this older kind of material
  if (document.hasExtension('KHR_materials_pbrSpecularGlossiness')) await document.transform(metalRough());
  await document.transform(dedup(), flatten(), dequantize(), join(), weld(), prune());
  const { triangles } = measure(document, 0);
  const phone = cloneDocument(document);
  if (triangles > PHONE.triangles * 0.75) {
    const ratio = (PHONE.triangles * 0.75) / triangles;
    await phone.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.01 }));
  }
  await Promise.all([document.transform(...pack(DESKTOP)), phone.transform(...pack(PHONE))]);

  const files = await Promise.all([document, phone].map((version) => io.writeBinary(version)));
  const computers = measure(document, files[0].length);
  const phones = measure(phone, files[1].length);

  printTable([
    { title: 'Original', ...before },
    { title: 'Computers', ...computers },
    { title: 'Phones', ...phones },
  ]);
  console.log(`\nSize in the file: ${width.toFixed(2)} m wide, ${height.toFixed(2)} m high, ${depth.toFixed(2)} m deep`);
  console.log(
    front
      ? `Front: seems to face ${SIDES[front.side]} (${front.side}), because ${front.reason}`
      : 'Front: no side stands out, so look at it on the site',
  );

  const tooBig = [computers, phones].find(({ bytes }) => bytes > HARD_LIMIT);
  if (tooBig) {
    throw new Problem(
      `\nNot saved. The result is ${megabytes(tooBig.bytes)}, and the web host takes no file over 25 MB. Ask the manufacturer for a lighter model, with fewer triangles and smaller pictures.`,
    );
  }

  const notes = [...warnings(computers, DESKTOP), ...warnings(phones, PHONE)];
  if (front && front.side !== '+z') {
    notes.push(
      'The front has to face you (+z). If the guess above is right, turn the model in Blender until the Front view shows its front, and export it again.',
    );
  }
  if (height < Math.max(width, depth) / 2) {
    notes.push('It is much wider than it is high. If the machine is not, it is lying on its side. Stand it up and export it again.');
  }
  const likely = height > 0.1 && height < 4;
  if (!likely) {
    notes.push('That height is unlikely for a machine, so the file is probably not in metres. The site corrects this with the real height you give below.');
  }
  if (notes.length > 0) console.log(`\nTo look at:\n${notes.map((note) => `  - ${note}`).join('\n')}`);

  await mkdir(folder, { recursive: true });
  await Promise.all(targets.map((target, i) => writeFile(target, files[i])));
  console.log(`\nSaved:\n  ${targets.join('\n  ')}`);
  console.log(`\nIn src/content/equipment.ts, give the machine this model, with its real height in metres:
  model: { src: '/models/${slug}.glb', lowSrc: '/models/${slug}-low.glb', height: ${likely ? height.toFixed(2) : '<height>'}, kind: 'real' },`);
}

main().catch((error) => {
  console.error(error instanceof Problem ? error.message : error);
  process.exitCode = 1;
});
