# CKBS website

A multi-page corporate site for **CKBS, Cambodian Kalip Beauty Equipment Supply Co., Ltd** (Phnom Penh). It introduces the company, shows its beauty machines in interactive 3D, and gets visitors to make contact.

## Status (1 January 2027)

- The user gave the go to build on 1 January 2027. All pages are built as a draft, in English.
- Read `README.md` for commands and where things live, `docs/design-direction.md` before changing a page, and
  `docs/technical-architecture.md` for how content and publishing work.
- Everything CKBS still has to supply or confirm: `npm run check:launch`. The list to send them is
  `docs/required-company-assets.md`.
- Not done: real content, Khmer and Chinese, a test on real phones, Git, and publishing.

## Rules from the user's brief

- Showcase and inquiries only. No shop, cart, prices, payments, customer accounts, database or CRM.
- Do not invent anything: company history, achievements, staff, certifications, partnerships, testimonials, product names or specifications. Use clearly marked placeholders, and list what CKBS must supply.
- Do not research individual products in the first phase. The CKBS team will supply product data, photos, videos and 3D models.
- Never present a made-up 3D model as a real CKBS machine.
- Free or low-cost hosting: static files on Cloudflare Pages.
- Do not change unrelated configuration or Git settings.
- Phones must stay fast and usable: simpler 3D, touch control, and still pictures as a fallback.

Planned pages: Home, About Us, Equipment (overview and one page per machine), Services & Support, Meet the Team, Contact. Add others only if they bring real value.

## What we know about the company

Read on their public Facebook page on 31 December 2026: https://web.facebook.com/CKBS.beautyMachine. CKBS has not confirmed any of it for the website.

- Says it was founded in early 2022 and supplies "all types of beauty care machines".
- Its posts address beauty centres, salons and clinics. These buyers care about training, repairs and trust.
- Offers theory and hands-on training, repairs, a 1-year hardware warranty, and 1 year of free maintenance with each machine. One poster says it services all types of beauty laser machines.
- Slogan: "More Than Equipment. We're Your Beauty Business Partner." The logo also appears with "The Power of Beauty".
- Look: deep navy, glowing electric blue, thin copper accents. White logo of a woman's face with a leaf. Recent posters are lighter, blue to violet.
- Languages listed: English, Khmer, Chinese. Most posts read were in Khmer, some with English.
- Phone 069 988 985. Telegram https://t.me/ckbscrm. Map https://maps.app.goo.gl/hF2icDhRQcNcXgEN6
- Address: P-31, Platinum Street, north of Sovanna market, Phnom Penh.

### To check with CKBS

- https://www.ckbs.beauty/ and https://linktr.ee/ckbscompany timed out from this computer, so neither has been read.
- Facebook shows two postcodes (12200 and 12306) and "Always open". Confirm the address and hours.
- The Telegram channel link in their posts, https://t.me/CKBSBeautyMachine, opened no channel.
- 7 of the 12 Facebook reviews could be read, all posted within 25 minutes on 13 November 2025. Do not use them as testimonials.
- CKBS announced that a former representative no longer speaks for it. Take staff names and photos only from CKBS.
- Installation is in the brief, but no public mention of it was found.
- Which languages the site needs, and whether manufacturers can supply GLB files.

## Technology

The user wants the same technology and feel as their BB' Belle site: 3D machines, parallax scrolling, interactive. That project is in `D:\Personal\Belle\Landing page BB Belle`. Read its `README.md` first. Use it as a reference and do not edit it from here.

- Same tools: React 19, TypeScript, Vite, GSAP with ScrollTrigger, Lenis, Three.js used directly, CSS Modules.
- Can be adapted: `src/animations`, `src/three/MachineStage.tsx`, the studio lighting, and the phone and reduced-motion fallbacks.
- New here: several pages, a GLB loader, hotspots on the machines, and dust covers that stand in for machines without a 3D model.
- React Router 8 with `ssr: false` and a `prerender` list, which exports each page as a plain HTML file.
- Cloudflare Pages free plan: 25 MiB per file, 20,000 files, 500 builds a month.
- Belle's three machines were modelled by hand in code, about 2,000 lines each. That will not scale to a catalogue, so ask for GLB files.
- CKBS's cover photo shows the SmoothPro TriWave, a laser already modelled for Belle. Reuse it only if CKBS confirms it is the same machine.

## Design taste

The user said this about the Belle site. Treat it as the starting point here.

- Bold, heavy headlines. No thin or italic serif accents.
- Flat blocks of brand colour and real photos.
- Avoid anything that looks AI-made: cards with a coloured side bar, all-caps labels, decorative numbering, one styled word in a headline.
- Take the principle from a reference site and do not copy it.
- Both brands are navy and blue, so CKBS needs its own art direction. The brief asks for premium industrial technology, and not a shop, catalogue, template or beauty salon look.
- Do only what was asked, and keep changes tight.
