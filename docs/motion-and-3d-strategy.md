# Motion and 3D

How the machines are shown in 3D, what happens on weak devices, and how a real model replaces a
placeholder. The rules for movement on the pages are in
[design-direction.md](design-direction.md#motion).

## The machines

The manufacturers have not sent 3D models, so we made them: one file of code per machine in
`scripts/machines`, modelled by eye from the photos CKBS supplied.

- The viewer says "3D model made from photos. Small details may differ." That comes from
  `fromPhotos: true` in `src/content/equipment.ts`. Take it out when a manufacturer's model replaces ours.
- No brochure prints the height of a whole machine. We measured it in the photos, against the screen
  whose size is known. Each height has a `// CONFIRM:` comment until CKBS measures the machine.
- What no photo shows, usually the back, is kept plain. The top of each file says what was assumed.

To change a machine, edit its file and run these three commands. Replace `picoevo` with its slug:

```
npm run machines -- picoevo
npm run model -- "incoming/picoevo-raw.glb" picoevo
npm run stills -- picoevo
```

The first command also prints where the hotspots are. Copy them to `hotspots` in
`src/content/equipment.ts` if they moved.

## The dust covers

A machine without a model can stand under a satin dust cover, so nobody mistakes it for a real product. The
shapes underneath are plain blocks. No machine uses one now. `npm run covers` makes the models, and
`npm run stills` their pictures.

## Where the 3D is

| Place | What the visitor can do | Code |
| --- | --- | --- |
| Home, the hall | Scroll. The camera moves back from one machine to all three, then into the blue light | `src/three/hall` |
| Machine page, the viewer | Drag to turn the machine, or use the two arrows or the arrow keys. Tap a point to move closer and read about that part | `src/three/viewer`, `src/components/machine` |

The other pages use still pictures.

## How the 3D works

1. The page shows a picture first: a still of the machine, or on the home page a drawing of the hall. It is
   part of the HTML, so it is there at once.
2. The 3D code loads after that, as a separate download. Pages without 3D never load it.
3. The model file loads from `public/models`. It is placed on the floor, centred, and scaled to its real
   height, so machines have the right size next to each other.
4. All machines stand in the same room with the same lights (`src/three/core/studio.ts`), so models from
   different manufacturers look like one family.
5. The 3D stops drawing when it is off the screen or in a hidden tab.

## Weak devices and other fallbacks

| Situation | What the visitor gets |
| --- | --- |
| Phone, or a computer with 4 processor cores or fewer | The lighter model file, simpler material, no moving shadows |
| 3D runs slowly on any device | The picture gets slightly softer, step by step, instead of stuttering |
| Visitor asked their device for less motion | Still pictures. The points on the machine still work. No smooth scrolling and no scroll effects |
| No WebGL, or the model fails to load | Still pictures. The points on the machine still work |
| JavaScript is off | The first picture and the text of the page |

## Size limits

These are our own limits, so the site stays fast on mobile data. `npm run model` warns when a file is
over them, and refuses to save a file that Cloudflare would not take (25 MB).

| | Computers | Phones |
| --- | --- | --- |
| File size | 5 MB | 1.5 MB |
| Triangles | 250,000 | 80,000 |
| Texture size | 2048 pixels | 1024 pixels |
| Separate materials and parts to draw | 50 | 50 |

The covers are much smaller: under 400 KB for computers and under 100 KB for phones.

## What to ask manufacturers for

The message to send is in
[required-company-assets.md](required-company-assets.md#41-message-to-send-to-each-manufacturer). These
are the details, if their designer asks.

| Topic | What we need |
| --- | --- |
| Format | GLB, in the version called glTF 2.0. Without Draco compression and without KTX2 textures: our tool cannot open those |
| Other formats | glTF, FBX, OBJ and STEP can be used too, but someone must first convert them to GLB, for example in Blender, which is free |
| Units | Metres, or the real height in millimetres in the message |
| Direction | Y up, the front of the machine facing +Z. This is the normal glTF setting |
| Contents | The outside only. No screws, electronics or room around it |
| Parts | Separate named parts for things that could move or be pointed out: screen, handpieces, wheels |
| Textures | PBR: base colour, roughness, metalness, normal. 2048 pixels is enough |
| Lights, cameras, animation | None needed |
| Permission | In writing: CKBS may show the model on its website and may make the file smaller |

STEP files are engineering files. They have no colours or textures and far too many details, so plan a
few hours of work in Blender for each one.

If a manufacturer has no model, a 3D artist can make one from photos and measurements. An AI-made model
from one photo is not accurate enough to show as a real product. Until there is a model, the page can
keep the cover, with a note, or open with a real photo and no 3D view. See [the still picture](#the-still-picture).

## Using a manufacturer's model

You need the GLB file, the real height of the machine, and written permission to use the model.

1. Keep the original file outside this project. Then run:

   ```
   npm run model -- "C:\Models\machine.glb" machine-a
   ```

   The last word is the machine's `slug` in `src/content/equipment.ts`. The command writes
   `public/models/machine-a.glb` and a lighter `machine-a-low.glb` for phones.
2. Read what it prints. It shows the size before and after, guesses which side is the front, and lists
   anything to fix. If the front is wrong, turn the model in Blender so that the Front view shows its
   front, export it and run the command again.
3. Copy the `model` line it prints into the machine in `src/content/equipment.ts`. Check `height`: it must
   be the real height in metres. `kind: 'real'` takes the cover off. Leave out `fromPhotos`.
4. Give the new still picture a name in `still`, for example `machine-a`, then make it (see below).
5. Move the `hotspots` to the real parts. The numbers are metres from the middle of the machine on the
   floor: right, up, towards the front. Write the `title` and `text` of each one from what CKBS supplied.
6. Look at the machine page on a computer and on a real phone. Compare it with a photo of the machine.
7. Ask CKBS to confirm that it is the right machine.

### The still picture

The 3D view starts exactly on top of the still, so the still is taken with the same camera and light:

```
npm run stills -- machine-a     one machine
npm run stills -- all           every machine
```

It uses the Chrome or Edge on your computer and saves the pictures under the name in `still`. Run it again
whenever the model changes. The camera, scale and floor line are in `src/components/machine/stills.ts`.

A machine without a 3D model needs no still from this command. Leave out `model`, write its `height` in
metres, set `hotspots: []`, and use a photo of the whole machine on a transparent background as `still`.
Its page then opens with the first photo.
