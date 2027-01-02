# Technical architecture

How the site is built and how to change it. The look and the wording rules are in
[design-direction.md](design-direction.md). The 3D is in
[motion-and-3d-strategy.md](motion-and-3d-strategy.md).

## In short

`npm run build` writes every page to a plain HTML file. Cloudflare Pages serves those files. There is no
server, no database and no login, so there is little to pay for, update or break.

When a page opens, the visitor sees the finished HTML at once. React then takes over, and after that the
links change pages without a full reload.

## The stack

| Tool | Used for | Why |
| --- | --- | --- |
| React 19, TypeScript | Pages and components | Same as the BB' Belle site |
| React Router 8, framework mode | Pages, addresses, export to HTML | One tool does all three. `ssr: false` with a `prerender` list means no server |
| Vite 8 | Development and build | Same as Belle |
| CSS Modules | Styles, beside each component | Same as Belle. Class names cannot clash |
| GSAP with ScrollTrigger | Movement tied to the scrollbar | Same as Belle |
| Lenis | Smooth scrolling | Same as Belle |
| Three.js, used directly | 3D machines | Same as Belle. Loaded only when a page needs it |
| glTF Transform, meshoptimizer | Making 3D files small | Run on your computer, not on the site |
| sharp | Making photos small | Run on your computer, not on the site |
| Vitest | Tests | Works with Vite |

Version numbers are in `package.json`.

## Folders

```
docs/                 These documents
public/               Copied to the site as it is
  models/             3D files (.glb)
  _headers            Cache and security rules for Cloudflare
scripts/              Commands you run on your computer
src/
  routes.ts           List of addresses
  root.tsx            The frame around every page: head, menu, footer
  routes/             One file per page
  content/            All words, facts and machine data
  components/         ui (buttons, pictures), layout (menu, footer), machine (3D viewer), and one folder per page
  animations/         GSAP setup, smooth scrolling, shared effects
  three/              3D scene, lights, model loader
  styles/             Colours, sizes and base styles
  assets/             Fonts and finished pictures
tests/                Automatic tests
react-router.config.ts  Pages to export
```

## Content and `pending()`

Nearly all words live in `src/content`, not in the components. A few short labels are still in the
components, such as the months on the year chart and "Speaks" on the team page. To change a text, open `src/content` first.

A value is either known or pending:

```ts
name: pending('Machine name'),   // not supplied yet: the page shows a marked placeholder
name: 'The real name',           // supplied: the page shows it
```

The words inside `pending('...')` say what CKBS must send. Visitors to the draft see them.

A fact from Facebook that CKBS has not confirmed is written as a normal value, with a `// CONFIRM:`
comment on the line above. Delete the comment when CKBS confirms it.

`npm run check:launch` lists every pending value and every `CONFIRM` comment.

While `DRAFT` is `true` in `src/content/company.ts`, search engines are told to stay away and the footer
says the site is a draft. Set it to `false` on launch day.

## How to add things

### A page

1. Create `src/routes/<page>.tsx`. Export `meta` (use `pageMeta`) and a default component.
2. Add a line to `src/routes.ts`.
3. Add the address to `prerender` in `react-router.config.ts`. Without this, the page is not exported.
4. Put its words in `src/content/<page>.ts`.
5. If it belongs in the menu, add it to `navigation` in `src/content/company.ts`.

### A machine

1. In `src/content/equipment.ts`, add an entry to `machines`. Without a 3D model, start from a placeholder
   and replace the values CKBS has supplied. The rest stays marked as missing. Run `npm run covers` and
   `npm run stills -- <slug>` once to make the cover:

   ```ts
   {
     ...placeholder('D', 'cover-tower', 1.45, []),
     slug: 'the-real-name',
     name: 'The real name',
     summary: 'One or two sentences from CKBS.',
   },
   ```

2. Add its photos and model as described below.
3. The home page shows the first three machines that have a 3D model, in this order. The note about
   covered shapes disappears by itself when the last cover is gone.

The machine then appears in the lists and gets its own page by itself, at `/equipment/<slug>`. Choose the
final `slug` before launch: changing it later breaks links people have saved.

### A photo

```
npm run images -- "C:\Photos\front.jpg" --name machine-a-front
```

This writes AVIF and WebP files in several sizes to `src/assets/images`. The original is not changed. Use
the name in the content file: `{ name: 'machine-a-front', alt: 'What the photo shows' }`.

### A 3D model

See [Using a manufacturer's model](motion-and-3d-strategy.md#using-a-manufacturers-model).

### A language

Not built yet. The site is in English only. Ready so far: the Khmer font, system fonts for Chinese, and
line spacing for Khmer.

The work, when CKBS has chosen its languages:

1. Give each language its own address, such as `/km/equipment`, so search engines find it and links keep
   the language.
2. Turn each content file into one version per language with the same type, so TypeScript reports a
   missing translation.
3. Add the new addresses to `src/routes.ts` and `react-router.config.ts`.
4. Set `lang` on `<html>` for each language, add `hreflang` links, and add a language switch to the menu.
5. Have a person at CKBS read every page.

## Build

`npm run build` does three things:

1. Checks the types.
2. Exports every page and its files to `build/client`.
3. Runs `scripts/finish-build.mjs`. It turns `about/index.html` into `about.html`, which Cloudflare serves
   at `/about` without a redirect. It removes the empty app page, so a wrong address gives a real 404. It
   writes `robots.txt` and, when the site is no longer a draft, `sitemap.xml` for search engines.

`npm run preview` shows the result on your computer.

## Cloudflare Pages

The site is not on Cloudflare yet.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output folder | `build/client` |
| Variable `NODE_VERSION` | `22.22.0` or newer |

Free plan limits, read in the
[Cloudflare documentation](https://developers.cloudflare.com/pages/platform/limits/) on 1 January 2027:

| Limit | Value |
| --- | --- |
| Largest file | 25 MiB |
| Files | 20,000 |
| Builds | 500 a month, one at a time, 20 minutes each |
| Own domains | 100 per project |

Two ways to publish:

- **From Git.** Every change goes online by itself. This folder is not a Git repository yet, so that
  comes first.
- **Direct upload.** Run the build, then upload `build/client`. Dragging the folder into the browser
  works up to 1,000 files. Cloudflare does not let you change a direct upload project to Git later, so
  choose Git if you will keep working on the site.

## Launch day

1. In `src/content/company.ts`, replace the pending `SITE_URL` with the web address, for example
   `'https://www.example.com'`, without a slash at the end.
2. Links on Telegram and Facebook now show `public/share.jpg`, a picture of the home page. When CKBS has
   real photos, replace it with one of the same size, 1200 x 630 pixels.
3. Run `npm run check:launch`. Only the draft setting should be left.
4. Set `DRAFT` to `false` in `src/content/company.ts`.
5. Build and publish. Then connect the domain in Cloudflare.

## Considered and not used

| Option | Why not |
| --- | --- |
| One long page, like Belle | CKBS needs an address for each machine and service, to share and to be found |
| Plain Vite with a browser-only router | Every address would give search engines and chat previews the same empty page |
| Next.js or Astro | They can export static pages too, but move further from the Belle code we want to reuse |
| React Three Fiber | Belle uses Three.js directly, and we want to reuse its 3D code |
| Models written by hand in code | About 2,000 lines per machine on Belle. That does not scale to a catalogue |
| A content system or database | The brief rules out a database. Changes are rare enough to make in the content files |
| A contact form that sends email | It needs a server and stores personal data. A ready-written Telegram message does the job |
