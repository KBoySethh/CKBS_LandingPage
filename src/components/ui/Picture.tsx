import type { ComponentPropsWithRef } from 'react';

const files = import.meta.glob<string>('../../assets/images/*.{avif,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

interface ImageFile {
  url: string;
  width: number;
  height: number;
}

type Library = Record<string, { avif: ImageFile[]; webp: ImageFile[] }>;

/** Files are named <name>-<width>x<height>.<avif|webp>. */
const library: Library = {};
for (const [path, url] of Object.entries(files)) {
  const [, name, width, height, format] = /([\w-]+)-(\d+)x(\d+)\.(avif|webp)$/.exec(path) ?? [];
  if (!name) continue;
  library[name] ??= { avif: [], webp: [] };
  library[name][format as 'avif' | 'webp'].push({ url, width: Number(width), height: Number(height) });
}

function find(name: string) {
  const image = library[name];
  if (!image) throw new Error(`No picture called "${name}" in src/assets/images`);
  return image;
}

const srcSet = (list: ImageFile[]) => list.map(({ url, width }) => `${url} ${width}w`).join(', ');
const largest = (list: ImageFile[]) => list.reduce((a, b) => (b.width > a.width ? b : a));

interface PictureProps extends Omit<
  ComponentPropsWithRef<'img'>,
  'src' | 'srcSet' | 'width' | 'height' | 'loading' | 'fetchPriority'
> {
  /** File name without its size, for example "rollers". */
  name: string;
  alt: string;
  /** Width on screen, so the browser can pick the smallest file that fits. */
  sizes: string;
  /** Load at once. Only for the first picture on the page. */
  priority?: boolean;
}

export function Picture({ name, alt, sizes, priority = false, ...img }: PictureProps) {
  const { avif, webp } = find(name);
  const fallback = largest(webp);

  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(avif)} sizes={sizes} />
      <img
        {...img}
        src={fallback.url}
        srcSet={srcSet(webp)}
        sizes={sizes}
        width={fallback.width}
        height={fallback.height}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding={priority ? 'sync' : 'async'}
      />
    </picture>
  );
}

/** True when src/assets/images holds this picture. */
export const hasPicture = (name: string) => name in library;
