# CKBS website

The website of CKBS, Cambodian Kalip Beauty Equipment Supply Co., Ltd, in Phnom Penh. It introduces the
company, shows its machines in 3D, and gets visitors to call or write on Telegram. There is no shop, no
prices and no accounts.

## Status

This is a draft. It is not online, and search engines are told to stay away.

- The site shows eight real machines. Their 3D models were made from CKBS's photos, not by the
  manufacturers, and their facts come from the brochures CKBS supplied.
- CKBS has not confirmed the facts on the site yet.
- `npm run check:launch` lists everything that is still missing.

The next step is to send [the checklist](docs/required-company-assets.md) to CKBS.

## Start

You need Node.js 22.22 or newer. Then, in this folder:

```
npm install
npm run dev
```

Open the address it shows, normally http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site on your computer. Changes show at once |
| `npm run build` | Writes the finished site to `build/client` |
| `npm run preview` | Shows the finished site. Run `build` first |
| `npm test` | Runs the automatic tests |
| `npm run typecheck` | Checks the code for type mistakes |
| `npm run check:launch` | Lists what CKBS must supply or confirm, and what is left to do. Add `-- --markdown` for a checklist |
| `npm run images -- "C:\Photos\front.jpg"` | Turns original photos into small web pictures. Takes a file or a folder. Options: `--name`, `--widths`, `--crop`, `--force` |
| `npm run model -- "C:\Models\machine.glb" machine-a` | Makes a manufacturer's 3D file small enough for the web, with a lighter one for phones |
| `npm run machines -- <slug>` | Builds a machine's 3D model from the code in `scripts/machines`. Without a slug it builds all of them |
| `npm run covers` | Makes the dust covers, for a machine that has no model yet |
| `npm run stills -- <slug or all>` | Takes the still pictures of the machines from their 3D models |

## Where things are

| To change | Open |
| --- | --- |
| Phone, address, Telegram, slogan, menu | `src/content/company.ts` |
| Machines | `src/content/equipment.ts` |
| Words on a page | The file for that page in `src/content` |
| Colours and sizes | `src/styles/tokens.css` |
| Pictures | `src/assets/images`, made with `npm run images` |
| 3D models | `scripts/machines` for the shapes. `public/models` holds the finished files, made with `npm run model` |

## Documents

| Document | Read it to |
| --- | --- |
| [required-company-assets.md](docs/required-company-assets.md) | See what CKBS must send. This is the list to give them |
| [company-overview.md](docs/company-overview.md) | Check what we know about CKBS and where we read it |
| [sitemap.md](docs/sitemap.md) | See every page, its sections and what it waits for |
| [technical-architecture.md](docs/technical-architecture.md) | Add a page, a machine or a language, and publish the site |
| [motion-and-3d-strategy.md](docs/motion-and-3d-strategy.md) | Work with the 3D, and change or replace a model |
| [design-direction.md](docs/design-direction.md) | Keep the look and the wording consistent |

## Content rules

1. Never invent anything: names, specifications, history, staff, certificates, partners or reviews.
2. If CKBS has not supplied something, write `pending('what we need')`. The page then shows a marked
   placeholder.
3. If it comes from Facebook, put a `// CONFIRM:` comment on the line above it.
4. No prices and no medical claims.
5. Use a picture or a 3D model only with permission from its owner.

## Licences

| Part | Licence |
| --- | --- |
| Special Gothic, Special Gothic Expanded One, Noto Sans Khmer | SIL Open Font License 1.1. The texts are in `src/assets/fonts` |
| GSAP and its plugins | [GSAP standard licence](https://gsap.com/standard-license). Free, also for a company website |
| React, React Router, Three.js, Lenis | MIT |
