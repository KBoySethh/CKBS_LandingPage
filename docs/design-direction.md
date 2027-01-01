# Design direction

How the CKBS site looks, moves and speaks. Read this before you change a page.

## The idea

A machine hall in Phnom Penh at night. A roller shutter goes up, a wall of electric blue light is on,
and the machines stand in front of it under satin dust covers.

- **The shutter** is how things open: pages, pictures and buttons are uncovered from the bottom up,
  the way a shopfront opens in the morning.
- **The dust cover** is the honest placeholder. We have no 3D models of CKBS machines yet, and a
  covered shape cannot be mistaken for a real product. When a real model arrives, the cover goes.
- **Copper** marks what is live: the page you are on, a hotspot, the edge of the shutter. It is always a
  thin line, never a block of colour.

The buyers run beauty centres, salons and clinics. They care about training, repairs and trust, so
the site talks about the machine and what happens after it is delivered.

## Colour

The whole site stays dark, echoing CKBS's nocturnal machine-hall stage and glowing circuit mark.
Sections are stepped dark blocks edge to edge. Set `data-surface` on the section:

| Surface | Use |
| --- | --- |
| `hall` | Abyss midnight (`#020617`). Where machines stand, header and footer |
| `navy` | Deep nocturnal indigo (`#06112e`). Reading, lists, team wall |
| `pedestal` | Deep cobalt (`#0b1f4d`). Specs, raised plates, visit blocks and hang-tags |
| `blue` | Illuminated stage sapphire (`#0f3278`). Key statements, machine stage light, callouts |

Components use the roles (`--color-heading`, `--color-line`, `--button-bg`), so they work on any surface.
Stage backdrops carry a restrained nocturnal sapphire glow behind machines; no glass, no soft grey shadows.

## Type

Special Gothic Expanded One for headlines: one wide, heavy weight, like the nameplate on a machine.
Special Gothic for everything else. Headlines are left-aligned, big and short. Khmer falls back to
Noto Sans Khmer; put `lang="km"` on any Khmer element.

## Layout

- Left-aligned. Use the full width: big type on one side, the detail on the other.
- Prefer full-width rows, tables and blocks to a grid of cards.
- Large blocks and pictures have square corners. Only buttons and small plates use `--radius-plate`.

## Motion

- One planned moment per page. Everything else stays still or follows the scrollbar or the pointer.
- Do not fade and slide up every section.
- What is visible on arrival animates with CSS keyframes, because the HTML is on screen before the
  script runs. GSAP is for things further down and for scroll-driven movement.
- CSS holds the finished state. GSAP animates from an offset to it, through `useSectionAnimation`, which
  does nothing when the visitor prefers reduced motion.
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
