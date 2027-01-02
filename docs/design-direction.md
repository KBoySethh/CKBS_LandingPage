# Design direction

How the CKBS site looks, moves and speaks. Read this before you change a page.

## The idea

A precision clinical-engineering showcase anchored in CKBS's deep ocean dark blue, pairing interactive
3D hardware stages and multi-plane scroll parallax with crisp off-white editorial storytelling chapters.

- **The 3D horizon deck** opens on deep midnight blue with radial calibration rings, real-time floor
  reflections, and two-axis pointer + scroll parallax that pulls back from a flagship silhouette to the
  lineup at true scale.
- **High-contrast narrative chapters** alternate deep dark-blue 3D stages (`hall`, `navy`, `blue`) with
  clean clinical off-white and cool ice-slate storytelling chapters (`light`, `mist`) so clinic and
  salon buyers can scan partnership details and first-year coverage clearly.
- **The machines** are 3D models made from CKBS's own photos, and the viewer says so. A machine without a
  model stands under a dust cover, so it is never mistaken for a real product.
- **Electric cyan and sapphire** mark what is live: the active page, calibration rings, hotspot
  markers, scroll progress beams, and subtle blueprint hairlines.

The buyers run beauty centres, salons and clinics. They care about machine reliability, operator
training, maintenance and local repairs, so the site tells the full story from consultation through
day-one operation and ongoing service.

## Colour

Dark blue remains the signature anchor across the header, 3D stages, hardware switcher, consultation
callout and footer, paired with crisp clinical light contrast chapters for narrative reading. Set
`data-surface` on each section:

| Surface | Use |
| --- | --- |
| `hall` | Abyss ocean midnight (`#03091c`). 3D horizon stage, environments parallax chapter, header and footer |
| `navy` | Deep midnight blue (`#061330`). Interactive 3D hardware switcher, reading lists, team wall |
| `pedestal` | Cobalt architectural surface (`#0b214f`). Specs, raised plates, visit blocks and hang-tags |
| `blue` | Illuminated stage sapphire (`#0e327a`). Consultation CTA, 3D turntable stage glow, key callouts |
| `light` | Crisp clinical off-white (`#f4f7fc`). Editorial partnership narrative with deep dark-blue ink |
| `mist` | Cool architectural ice-slate (`#e8eef8`). Four-phase delivery and after-sales journey |

Components use semantic role tokens (`--color-heading`, `--color-line`, `--color-live`, `--button-bg`),
so buttons, links and pending placeholders adapt cleanly on both dark and light surfaces.

*(Note: Inner pages still use the dark-blue surfaces until the Home redesign is reviewed and rolled out across all routes.)*

## Type

Special Gothic Expanded One for headlines: one wide, heavy weight, like the nameplate on a machine.
Special Gothic for everything else. Headlines are left-aligned, big and short. Khmer falls back to
Noto Sans Khmer; put `lang="km"` on any Khmer element.

## Layout

- Left-aligned, full-width architectural grids framed by crisp `1px` blueprint hairlines and subtle
  intersection crosshairs rather than boxed card grids.
- Large blocks and pictures keep square corners. Only buttons and small plates use `--radius-plate`.

## Motion

- Multi-plane scroll parallax (`driftLayers` with `[data-depth]`), scroll-scrubbed 3D camera motion,
  two-axis pointer parallax on 3D stages, and scroll-linked progress beams on timelines.
- What is visible on arrival renders cleanly with CSS first, before WebGL and GSAP enhance it.
- CSS holds the finished state. GSAP runs through `useSectionAnimation`, which disables scroll motion
  when the visitor prefers reduced motion.
- Pin with CSS `position: sticky`, not ScrollTrigger pins.

## Words

- Short, plain, active. Sentence case. A button says what it does: "Message us on Telegram".
- Never invent. See `src/content/fact.ts`: unknown values are `pending('...')`, and anything read on
  Facebook has a `// CONFIRM:` comment.
- No prices, offers, statistics, testimonials, awards, partners, customer numbers or medical claims.

## Not on this site

All-caps labels, small labels above headings, numbers as decoration, one styled word in a headline,
cards with a coloured side bar, pill buttons, arrows after link text, middle dots between facts, emoji,
stock photos, icons in circles, monospace labels. Nothing that looks like the BB' BELLE site: no sky, no
round capsule menu, no pale ice blue.
