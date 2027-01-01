import { copyFile, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { makeProject, run } from './project';

const IMAGES = 'src/assets/images';
const saved = async (folder: string) => (await readdir(path.join(folder, IMAGES)).catch(() => [])).sort();

/** A photo that is red at the top and blue below. */
const photo = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: 'blue' } }).composite([
    { input: { create: { width, height: height / 2, channels: 3, background: 'red' } }, gravity: 'north' },
  ]);

describe('npm run images', () => {
  it('makes AVIF and WebP in every width, with safe names', async () => {
    const folder = await makeProject();
    await photo(1000, 500).png().toFile(path.join(folder, 'Café Front_View (1).PNG'));
    const { code } = await run('images.mjs', folder, 'Café Front_View (1).PNG', '--widths', '200,400');
    expect(code).toBe(0);
    expect(await saved(folder)).toEqual(
      ['200x100.avif', '200x100.webp', '400x200.avif', '400x200.webp'].map((end) => `cafe-front-view-1-${end}`),
    );
  });

  it('never enlarges, and says when a photo is small', async () => {
    const folder = await makeProject();
    await photo(300, 200).png().toFile(path.join(folder, 'a.png'));
    const { output } = await run('images.mjs', folder, 'a.png', '--widths', '100,480,900');
    expect(await saved(folder)).toEqual(['a-100x67.avif', 'a-100x67.webp', 'a-300x200.avif', 'a-300x200.webp']);
    expect(output).toContain('only 300 pixels wide');
  });

  it('crops from the middle to the shape asked for', async () => {
    const folder = await makeProject();
    await photo(1000, 500).png().toFile(path.join(folder, 'a.png'));
    await run('images.mjs', folder, 'a.png', '--crop', '4:5', '--widths', '200,900');
    // The tallest 4:5 cut of 1000 by 500 is 400 wide.
    expect(await saved(folder)).toEqual(['a-200x250.avif', 'a-200x250.webp', 'a-400x500.avif', 'a-400x500.webp']);
  });

  it('turns a phone photo upright, drops its GPS position and leaves the original alone', async () => {
    const folder = await makeProject();
    const original = path.join(folder, 'phone.jpg');
    // Held upright, a phone saves the picture lying down with orientation 6: top is on the left.
    const lying = await photo(200, 400).png().toBuffer();
    await sharp(await sharp(lying).rotate(-90).toBuffer())
      .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '11/1 33/1 0/1' } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toFile(original);
    const before = await readFile(original);
    expect((await sharp(original).metadata()).exif).toBeDefined();

    await run('images.mjs', folder, 'phone.jpg', '--widths', '100');
    for (const type of ['avif', 'webp']) {
      // Read first: on Windows sharp keeps a file it opened locked.
      const file = await readFile(path.join(folder, IMAGES, `phone-100x200.${type}`));
      const { exif, xmp, iptc, orientation } = await sharp(file).metadata();
      expect({ exif, xmp, iptc, orientation }).toEqual({});
      const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
      const [red, , blue] = data.subarray((10 * info.width + 50) * info.channels);
      expect(red).toBeGreaterThan(200);
      expect(blue).toBeLessThan(60);
    }
    expect(await readFile(original)).toEqual(before);
  });

  it('replaces a picture only with --force, and then leaves no old sizes behind', async () => {
    const folder = await makeProject();
    await photo(400, 200).png().toFile(path.join(folder, 'a.png'));
    await run('images.mjs', folder, 'a.png', '--widths', '100');
    const refused = await run('images.mjs', folder, 'a.png', '--widths', '200');
    expect(refused.code).toBe(1);
    expect(refused.output).toContain('a-100x50.avif');
    expect(await saved(folder)).toEqual(['a-100x50.avif', 'a-100x50.webp']);

    expect((await run('images.mjs', folder, 'a.png', '--widths', '200', '--force')).code).toBe(0);
    expect(await saved(folder)).toEqual(['a-200x100.avif', 'a-200x100.webp']);
  });

  it('numbers the photos of a folder in reading order', async () => {
    const folder = await makeProject({ 'Machine A/notes.txt': 'x' });
    await Promise.all([
      photo(100, 100).png().toFile(path.join(folder, 'Machine A/IMG 10.png')),
      photo(100, 50).png().toFile(path.join(folder, 'Machine A/IMG 9.png')),
    ]);
    const { output } = await run('images.mjs', folder, 'Machine A', '--name', 'machine-a', '--widths', '100');
    expect(output).toContain('Not photos, left alone: notes.txt');
    expect(await saved(folder)).toEqual(
      ['1-100x50.avif', '1-100x50.webp', '2-100x100.avif', '2-100x100.webp'].map((end) => `machine-a-${end}`),
    );
  });

  it('makes nothing when two photos would get the same name', async () => {
    const folder = await makeProject({ 'in/x.txt': '' });
    const one = path.join(folder, 'in/IMG 1.png');
    await photo(100, 100).png().toFile(one);
    await copyFile(one, path.join(folder, 'in/img-1.png'));
    const { code, output } = await run('images.mjs', folder, 'in');
    expect(code).toBe(1);
    expect(output).toContain('would both be called "img-1"');
    expect(await saved(folder)).toEqual([]);
  });

  it('explains an iPhone photo it cannot read', async () => {
    const folder = await makeProject({ 'IMG_1.HEIC': 'x' });
    const { code, output } = await run('images.mjs', folder, 'IMG_1.HEIC');
    expect(code).toBe(1);
    expect(output).toContain('Most Compatible');
  });
});
