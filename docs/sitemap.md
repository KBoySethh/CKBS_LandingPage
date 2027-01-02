# Pages

Every page of the site: what it is for, what is on it, and what it still waits for. For the full list of
missing items, run `npm run check:launch`. The list to send to CKBS is
[required-company-assets.md](required-company-assets.md).

| Page | Address | In the menu | Job |
| --- | --- | --- | --- |
| Home | `/` | Logo | Say what CKBS does and lead to the machines |
| Equipment | `/equipment` | Yes | Compare the machines side by side |
| One machine | `/equipment/machine-a`, `machine-b`, `machine-c` | No | Show one machine in 3D and get a question about it |
| Services & support | `/services` | Yes | Show what happens after a machine is delivered |
| About us | `/about` | Yes | Show who the company is |
| Team | `/team` | Yes | Show who the visitor will talk to |
| Contact | `/contact` | Yes | Get a call, a message or a visit |
| Page not found | any wrong address | No | Lead back to a real page |

The menu, with a "Message us" button to Telegram, and the footer, with phone, address and links, are on
every page.

The visitors are owners and managers of beauty centres, salons and clinics. Some want to buy a machine.
Others already have one and need training or a repair.

## Home

For someone who has never heard of CKBS. This page shows the first three machines in
`src/content/equipment.ts`.

1. The hall: the slogan, one machine, and buttons to Telegram and the equipment. Scrolling shows
   all three machines.
2. What comes with each machine: training, repairs, warranty, maintenance.
3. Who CKBS works for: beauty centres, salons and clinics.
4. Phone, Telegram, address and map.

Waits for: confirmation of the slogan and services, the logo, and real machines.

## Equipment

For a buyer who is comparing.

1. The machines in a row, at their real size next to each other. Each one links to its page.
2. "Looking for a machine you do not see here?" with a Telegram message ready to send.

Waits for: the list of machines, with a name and a short description for each.

## One machine

For a buyer who is interested in this machine. Each machine in `src/content/equipment.ts` gets its own
page.

1. Name, short description, and the 3D view with points to tap.
2. What it is used for.
3. Photos.
4. Video.
5. Specifications, and what is in the box.
6. What comes with every machine, with a link to Services.
7. Ask about this machine: a Telegram message with its name already in it.
8. Link to the next machine.

Waits for: CKBS to confirm the facts taken from the brochures, what is in the box, and a video of each
machine without clients in it. Changing a machine's address later breaks saved links, so confirm the names
before launch.

## Services & support

For owners, and for buyers who worry about what happens if the machine breaks.

1. A short summary, and "Machine not working? Call us."
2. The first year: a chart of training, warranty, maintenance and repairs over twelve months.
3. Training.
4. Warranty.
5. Maintenance.
6. Repairs.
7. Two buttons: ask for a repair, or ask about training.

Waits for: the exact terms, whether CKBS installs machines, and photos of training and repairs. The chart
assumes that the warranty and the free maintenance both start on the first day. CKBS must confirm it.

## About us

For a buyer who wants to know if the company is serious.

1. The full company name.
2. Slogan and company facts: what it supplies, for whom, languages, brands.
3. How CKBS started, with photos.
4. Where to find us.

Waits for: the story, the brands, and photos of the showroom, a repair, a delivery and the building.

## Team

For someone who wants to know who will answer.

1. Each person: photo, name, job title and languages.
2. "Not sure who to ask?" with the company Telegram and phone.

Waits for: everything about the people. The four places are empty. They are not a count of the staff.
Names and photos come only from CKBS, with written permission.

If CKBS does not send names, hide the page before launch: remove it from `navigation` in
`src/content/company.ts`, from `src/routes.ts` and from `react-router.config.ts`.

## Contact

For everyone.

1. The phone number, very large, and Telegram.
2. A message builder: choose a subject and a machine, add a few words, and open Telegram with the message
   written. The site stores nothing.
3. Address, map, opening hours and Facebook.

Other pages can link here with a choice already made, for example `/contact?about=repairs` or
`/contact?machine=machine-a`.

Waits for: opening hours, and confirmation of the phone, Telegram and address.

## Left out on purpose

| Not on the site | Why |
| --- | --- |
| Shop, cart, prices, payment | The site is for showing machines and getting questions. This is in the brief |
| Customer accounts, database, CRM | In the brief. They also cost money and hold personal data |
| Blog or news | CKBS already posts on Facebook. An old, empty blog looks bad |
| Testimonials | There are none we can check and use. See [company-overview.md](company-overview.md) |
| Certificates and partners | Nothing supplied yet. Add a section when CKBS sends the papers |
| Questions and answers page | The answers are on the Services page, where people look for them |
| Privacy page | The site has no form that sends data, no accounts and no visitor statistics. Add the page if that changes |
