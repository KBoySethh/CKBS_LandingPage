/**
 * Turns original photos into the files the Picture component uses:
 * src/assets/images/<name>-<width>x<height>.avif and .webp
 *
 *   npm run images -- <file or folder> [--name x] [--widths 480,900,1600] [--crop 4:5] [--force]
 *
 * The originals are only read. The new files carry no camera data, so no GPS position either.
 */
import { mkdir, readdir, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const USAGE = `How to use it:
  npm run images -- "C:\\Photos\\front.jpg"
  npm run images -- "C:\\Photos\\Machine A" --name machine-a --crop 4:5

  --name    name for the pictures. In a folder they become name-1, name-2 and so on
  --widths  widths in pixels, for example 480,900,1600
  --crop    cut to this shape from the middle, for example 4:5
  --force   replace pictures that already have this name`;

const PHOTO = /\.(jpe?g|png|webp|tiff?|avif|gif)$/i;
const IPHONE = /\.(heic|heif)$/i;
const target = path.resolve('src/assets/images');

/** A mistake the person running the script can fix. Shown without a stack trace. */
class Problem extends Error {}

const kb = (bytes) => `${Math.round(bytes / 1024).toLocaleString('en')} KB`;

/** "Front View (1).JPG" becomes "front-view-1". */
const safeName = (text) =>
  text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function readOptions() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        name: { type: 'string' },
        widths: { type: 'string', default: '480,900,1600' },
        crop: { type: 'string' },
        force: { type: 'boolean', default: false },
      },
    });
  } catch (error) {
    throw new Problem(`${error.message}\n\n${USAGE}`);
  }
  const { values, positionals } = parsed;
  if (positionals.length !== 1) {
    throw new Problem(`Give one file or folder, in quotes if its name has a space.\n\n${USAGE}`);
  }
  if (positionals[0].includes('"')) {
    throw new Problem('Leave out the last \\ of the folder name. Windows reads \\" as a quote inside the name.');
  }

  const widths = values.widths.split(',').map(Number);
  if (!widths.every((width) => Number.isInteger(width) && width > 0)) {
    throw new Problem(`--widths takes whole numbers with commas, like 480,900,1600. It got "${values.widths}".`);
  }
  const crop = values.crop === undefined ? null : /^(\d+):(\d+)$/.exec(values.crop);
  if (values.crop !== undefined && !(Number(crop?.[1]) && Number(crop?.[2]))) {
    throw new Problem(`--crop takes a shape like 4:5. It got "${values.crop}".`);
  }
  return {
    input: path.resolve(positionals[0]),
    name: values.name,
    widths,
    shape: crop && Number(crop[1]) / Number(crop[2]),
    force: values.force,
  };
}

async function findPhotos(input) {
  const info = await stat(input).catch(() => null);
  if (!info) throw new Problem(`Nothing found at ${input}`);
  if (path.relative(target, info.isDirectory() ? input : path.dirname(input)) === '') {
    throw new Problem('These are finished pictures. Point the command at the original photos instead.');
  }

  const names = info.isDirectory()
    ? (await readdir(input, { withFileTypes: true })).filter((entry) => entry.isFile()).map(({ name }) => name)
    : [path.basename(input)];
  const folder = info.isDirectory() ? input : path.dirname(input);

  const iphone = names.filter((name) => IPHONE.test(name));
  if (iphone.length > 0) {
    throw new Problem(
      `iPhone photos (HEIC) cannot be read here: ${iphone.join(', ')}\n` +
        'Save them as JPEG first. To make the phone take JPEG photos: Settings, Camera, Formats, Most Compatible.',
    );
  }
  const photos = names.filter((name) => PHOTO.test(name));
  const skipped = names.filter((name) => !PHOTO.test(name));
  if (photos.length === 0) throw new Problem(`No photos found in ${input}. Send JPEG, PNG, TIFF or WebP files.`);
  if (skipped.length > 0) console.log(`Not photos, left alone: ${skipped.join(', ')}`);

  photos.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return photos.map((file) => path.join(folder, file));
}

/** Gives every photo its name, and stops when two would end up with the same one. */
function nameAll(files, wanted) {
  const taken = new Map();
  return files.map((file, i) => {
    const original = path.basename(file);
    const base = safeName(wanted ?? path.parse(file).name);
    if (!base) {
      throw new Problem(`"${wanted ?? original}" has no English letters or numbers to make a name from. Use --name.`);
    }
    const name = wanted !== undefined && files.length > 1 ? `${base}-${i + 1}` : base;
    if (taken.has(name)) {
      throw new Problem(`"${taken.get(name)}" and "${original}" would both be called "${name}". Rename one of them.`);
    }
    taken.set(name, original);
    return { file, name };
  });
}

/** Reads the size of a photo and works out which files to make. Nothing is ever enlarged. */
async function plan({ file, name }, { widths, shape }) {
  let size;
  try {
    size = (await sharp(file).metadata()).autoOrient;
  } catch {
    throw new Problem(`${path.basename(file)} could not be opened. It may be damaged, or not really a photo.`);
  }
  const ratio = shape ?? size.width / size.height;
  const widest = shape ? Math.min(size.width, Math.floor(size.height * shape)) : size.width;
  return {
    file,
    name,
    sizes: [...new Set(widths.map((width) => Math.min(width, widest)))]
      .sort((a, b) => a - b)
      .map((width) => ({ width, height: Math.max(1, Math.round(width / ratio)) })),
    pixels: size.width * size.height,
    small: widest < Math.max(...widths) ? widest : null,
  };
}

async function make({ file, name, sizes }) {
  // The photo is decoded once. The smaller sizes come from the largest one.
  const { width, height } = sizes.at(-1);
  const { data, info } = await sharp(file)
    .autoOrient()
    .resize(width, height, { fit: 'cover' })
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });

  const files = [];
  const saved = await Promise.all(
    sizes.flatMap((size) => {
      const picture = sharp(data, { raw: info }).resize(size.width, size.height, { fit: 'fill' });
      return [picture.clone().avif({ quality: 55 }), picture.clone().webp({ quality: 80 })].map((output, i) => {
        const file = `${name}-${size.width}x${size.height}.${i === 0 ? 'avif' : 'webp'}`;
        files.push(file);
        return output.toFile(path.join(target, file));
      });
    }),
  );
  return { files, bytes: saved.reduce((total, { size }) => total + size, 0) };
}

/** How many photos fit in half of the free memory. sharp itself works on four files at a time. */
function atOnce(plans) {
  const largest = Math.max(...plans.map(({ pixels }) => pixels)) * 4 * 2 + 150e6;
  return Math.max(1, Math.min(4, Math.floor(os.freemem() / 2 / largest)));
}

async function main() {
  const options = readOptions();
  const plans = await Promise.all(
    nameAll(await findPhotos(options.input), options.name).map((photo) => plan(photo, options)),
  );

  await mkdir(target, { recursive: true });
  const present = await readdir(target);
  const filesOf = (name) => present.filter((file) => /^([\w-]+)-\d+x\d+\.(avif|webp)$/.exec(file)?.[1] === name);
  const old = plans.flatMap(({ name }) => filesOf(name));
  if (old.length > 0 && !options.force) {
    throw new Problem(
      `These pictures already exist:\n  ${old.join('\n  ')}\nUse another --name, or add --force to replace them.`,
    );
  }

  sharp.concurrency(Math.max(1, Math.ceil(os.availableParallelism() / 4)));
  const queue = [...plans];
  const failed = [];
  await Promise.all(
    Array.from({ length: atOnce(plans) }, async () => {
      for (let photo = queue.shift(); photo; photo = queue.shift()) {
        try {
          const before = (await stat(photo.file)).size;
          const { files, bytes } = await make(photo);
          // All sizes of a picture must come from one photo, so sizes left from an older one go.
          const stale = filesOf(photo.name).filter((file) => !files.includes(file));
          await Promise.all(stale.map((file) => rm(path.join(target, file))));
          const list = photo.sizes.map(({ width, height }) => `${width}x${height}`).join(', ');
          console.log(`${path.basename(photo.file)} is now "${photo.name}": ${list}`);
          console.log(`  original ${kb(before)}, all ${files.length} new files together ${kb(bytes)}`);
          if (photo.small) console.log(`  This photo is small: only ${photo.small} pixels wide. Ask for a larger one.`);
        } catch (error) {
          failed.push(`${path.basename(photo.file)}: ${error.message}`);
        }
      }
    }),
  );
  if (failed.length > 0) throw new Problem(`Not finished:\n  ${failed.join('\n  ')}`);
  console.log(`\nSaved in ${target}`);
}

main().catch((error) => {
  console.error(error instanceof Problem ? error.message : error);
  process.exitCode = 1;
});
