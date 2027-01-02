import { type Fact, isPending, pending } from './fact';

export interface MachineModel {
  /** GLB file in public/models. Made with `npm run model`. */
  src: string;
  /** A lighter GLB for phones. */
  lowSrc?: string;
  /** Real height in metres. The model is scaled to it. */
  height: number;
  /** "cover" is a dust cover standing in for a machine we have no model of yet. */
  kind: 'cover' | 'real';
  /** Modelled by eye in scripts/machines, not supplied by the manufacturer. The viewer then says so. */
  fromPhotos?: true;
}

export interface Hotspot {
  id: string;
  /** Position on the model in metres: x to the right, y up from the floor, z to the front. */
  at: readonly [number, number, number];
  title: Fact<string>;
  text: Fact<string>;
}

export interface MachinePhoto {
  name: string;
  alt: string;
  /** The machine alone, without a background. It is then shown whole. */
  cutout?: true;
}

interface MachineFacts {
  slug: string;
  /** Shown until the real name arrives. */
  placeholderName: string;
  name: Fact<string>;
  summary: Fact<string>;
  /** Treatments it is made for, in the words of CKBS. */
  uses: Fact<readonly string[]>;
  specs: Fact<readonly { label: string; value: string }[]>;
  /** What arrives in the box. */
  included: Fact<readonly string[]>;
  /** Picture names in src/assets/images. */
  photos: Fact<readonly MachinePhoto[]>;
  /** Files in public/videos: an MP4 and the picture shown before it plays. */
  video: Fact<{ src: string; poster: string; title: string }>;
  /**
   * Picture name. With a 3D model it is the still rendered from that model. With photos only, it is a
   * photo of the whole machine on a transparent background, cut close to the machine.
   */
  still: string;
  /** Parts to point at on the 3D model. Empty when there is no model. */
  hotspots: readonly Hotspot[];
}

/** A machine has a 3D model or photos only. Without a model its page opens with the first photo. */
export type Machine = MachineFacts &
  (
    | { model: MachineModel }
    | {
        model?: undefined;
        /** Real height in metres, for its size next to the other machines. */
        height: number;
      }
  );

function realModel(slug: string, height: number): MachineModel {
  return {
    src: `/models/${slug}.glb`,
    lowSrc: `/models/${slug}-low.glb`,
    height,
    kind: 'real',
    fromPhotos: true,
  };
}

export const machines: readonly Machine[] = [
  {
    slug: 'picoevo',
    placeholderName: 'PicoEVO',
    name: 'PicoEVO',
    summary:
      'Q-Switch laser tower with an articulated optical arm for pigment correction, skin rejuvenation, and tattoo removal.',
    uses: [
      'Skin rejuvenation (carbon peeling)',
      'Freckles and sunspots / age spots',
      'Melasma, ADM, and Ota nevus',
      'Tattoo and eyebrow tattoo removal',
    ],
    specs: [
      { label: 'Technology', value: 'Q-Switch laser' },
      { label: 'Wavelengths listed', value: '532 nm, 755 nm, 1064 nm, 1320 nm' },
      { label: 'Skin rejuvenation', value: '1320 / 755 nm, 500–800 mJ, 4–8 Hz, 6–9 mm, 1–5 sessions' },
      { label: 'Freckles / sunspots', value: '755 / 532 nm, 300–500 mJ, 1–3 Hz, 3–8 mm' },
      { label: 'Melasma / ADM / Ota', value: '1064 / 755 nm, 300–600 mJ, 3–5 Hz, 3–8 mm, 4–8 sessions' },
      { label: 'Tattoo removal', value: '1064 / 755 / 532 nm, 200–500 mJ, 1–5 Hz, 4–8 mm, 2–8 sessions' },
      // CONFIRM: height measured from the 3D model scaled to a 15.6 inch panel; no dimension printed in the deck.
      { label: 'Height (measured)', value: '1.81 m (arm folded)' },
    ],
    included: pending('What comes in the box with PicoEVO'),
    photos: [
      { name: 'picoevo-front', alt: 'PicoEVO laser tower seen from the front', cutout: true },
      { name: 'picoevo-side', alt: 'PicoEVO three-quarter side view showing the articulated arm', cutout: true },
      { name: 'picoevo-handpiece', alt: 'PicoEVO laser handpiece close-up', cutout: true },
    ],
    video: pending('A short video of PicoEVO at work'),
    // CONFIRM: height 1.812 m with arm folded up; scaled from photos assuming a 15.6 inch screen.
    model: realModel('picoevo', 1.812),
    still: 'picoevo',
    hotspots: [
      {
        id: 'screen',
        at: [0, 0.9, 0.475],
        title: 'Control screen',
        text: 'Front touch panel for selecting treatment mode, wavelength, energy, frequency, and spot size.',
      },
      {
        id: 'arm',
        at: [0.126, 1.499, -0.083],
        title: 'Articulated arm',
        text: 'Multi-joint optical arm guiding the laser beam from the tower to the treatment handpiece.',
      },
      {
        id: 'handpiece',
        at: [-0.033, 1.207, 0.067],
        title: 'Treatment handpiece',
        text: 'Handpiece at the end of the optical arm for pigment, rejuvenation, and tattoo sessions.',
      },
      {
        id: 'controls',
        at: [-0.1, 0.683, 0.414],
        title: 'Front controls',
        text: 'Hardware switch recess on the upper front face below the screen.',
      },
      {
        id: 'light',
        at: [0, 0.422, 0.393],
        title: 'Status light slot',
        text: 'Vertical illuminated slot along the front pillar of the tower.',
      },
    ],
  },
  {
    slug: 'fractenza-co2-laser',
    placeholderName: 'Fractenza CO2 Laser',
    name: 'Fractenza CO2 Laser',
    summary:
      'Fractional and ablative CO2 laser tower on a 7-joint articulated arm for skin resurfacing, scars, uneven tone, and coarse texture.',
    uses: [
      'Wrinkles and fine lines',
      'Acne, surgical, and traumatic scars',
      'Sun damage and uneven tone',
      'Rough texture and enlarged pores',
    ],
    specs: [
      { label: 'Laser type', value: 'Fractional CO2 laser' },
      { label: 'Wavelength', value: '10,600 nm' },
      { label: 'Beam delivery', value: '7-joint articulated arm' },
      { label: 'Maximum output power', value: '60 W (adjustable)' },
      { label: 'Operating modes', value: 'Impulse, Fractional, Ablative, Combo, Gynae' },
      { label: 'Scan modes', value: 'Midsplit, Order, Disorder, Scatter' },
      { label: 'Spot size', value: '0.12–1.25 mm (adjustable)' },
      { label: 'Scanning area', value: '10 × 10 mm, 20 × 20 mm' },
      { label: 'Spot density', value: '36 / 144 / 576 stitches/cm' },
      { label: 'Pulsed energy', value: '10–200 mJ (step: 2 mJ)' },
      { label: 'Pulse interval', value: '1–100 ms' },
      { label: 'Aiming beam', value: '635 nm (<5 mW)' },
      { label: 'Cooling system', value: 'Air + water cooling system' },
      { label: 'Screen', value: '15.6-inch color touch screen (Android)' },
      { label: 'Power supply', value: 'AC 220 V 50 Hz / AC 110 V 60 Hz' },
      // CONFIRM: height measured from the 3D model scaled to a 15.6 inch panel; no dimension printed in the brochure.
      { label: 'Height (measured)', value: '2.00 m (arm folded)' },
    ],
    included: pending('What comes in the box with Fractenza CO2 Laser'),
    photos: [
      { name: 'fractenza-co2-laser-front', alt: 'Fractenza CO2 Laser seen from the front', cutout: true },
      { name: 'fractenza-co2-laser-left', alt: 'Fractenza CO2 Laser left-side profile', cutout: true },
      { name: 'fractenza-co2-laser-right', alt: 'Fractenza CO2 Laser right-side profile', cutout: true },
    ],
    video: pending('A short video of Fractenza CO2 Laser at work'),
    // CONFIRM: height 2.002 m with arm folded up; scaled from photos assuming a 15.6 inch screen.
    model: realModel('fractenza-co2-laser', 2.002),
    still: 'fractenza-co2-laser',
    hotspots: [
      {
        id: 'screen',
        at: [-0.092, 1.238, 0.083],
        title: '15.6-inch touch screen',
        text: 'Android color touch screen for switching between Impulse, Fractional, Ablative, Combo, and Gynae modes.',
      },
      {
        id: 'arm',
        at: [0.167, 1.76, -0.184],
        title: '7-joint articulated arm',
        text: 'Balanced optical arm that delivers the 10,600 nm CO2 beam cleanly to the treatment area.',
      },
      {
        id: 'handpiece',
        at: [-0.012, 1.354, -0.14],
        title: 'Fractional handpiece',
        text: 'Scanning handpiece supporting adjustable spot size and multiple scan patterns.',
      },
      {
        id: 'controls',
        at: [-0.092, 0.863, 0.157],
        title: 'Front controls',
        text: 'Control bay positioned below the angled display and front bar.',
      },
      {
        id: 'handle',
        at: [-0.042, 0.926, 0.172],
        title: 'Positioning bar',
        text: 'Brushed front bar for moving the tower between treatment rooms.',
      },
    ],
  },
  {
    slug: 'golden-rf-microneedling',
    placeholderName: 'Golden RF Microneedling',
    name: 'Golden RF Microneedling',
    summary:
      'Fractional RF microneedling console pairing invasive 25-pin and 49-pin needle tips with a non-invasive 49-pin tip.',
    uses: [
      'Fractional RF microneedling (invasive 25-pin / 49-pin)',
      'Non-invasive RF treatment (49-pin tip)',
    ],
    specs: [
      { label: 'Model / product name', value: 'H1 — RF Micro Needle' },
      { label: 'RF frequency', value: '1–10 MHz' },
      { label: 'Release time', value: '0.1–0.5 ms' },
      { label: 'Needle depth', value: '0.1–4.0 mm (adjustable)' },
      { label: 'Needle output speed', value: '0.2–1.05' },
      { label: 'Tip pin options', value: 'Invasive 25-pin / 49-pin; non-invasive 49-pin' },
      { label: 'Negative pressure suction', value: 'Level 1–6 (25-pin tip)' },
      { label: 'Monitor', value: '10.4-inch color touch LCD' },
      { label: 'Voltage', value: '110 V / 220 V ±10%, 50 Hz' },
      { label: 'Weight', value: '40 kg' },
      // CONFIRM: "QUANTUS ITALY" lettering appears on the photos; confirm with CKBS before claiming Italian origin or branding.
      // CONFIRM: height 1.20 m measured from the 3D model; not printed in h2-k6.pdf.
      { label: 'Height (measured)', value: '1.20 m' },
    ],
    included: pending('What comes in the box with Golden RF Microneedling'),
    photos: [
      { name: 'golden-rf-microneedling-front', alt: 'Golden RF Microneedling console from the front', cutout: true },
      { name: 'golden-rf-microneedling-side', alt: 'Golden RF Microneedling console side view', cutout: true },
      { name: 'golden-rf-microneedling-needle-handpiece', alt: 'Invasive RF microneedling handpiece', cutout: true },
      { name: 'golden-rf-microneedling-blue-handpiece', alt: 'Non-invasive blue RF handpiece', cutout: true },
    ],
    video: pending('A short video of Golden RF Microneedling at work'),
    // CONFIRM: height 1.195 m measured from photos; chassis branding ("QUANTUS ITALY") left off pending confirmation.
    model: realModel('golden-rf-microneedling', 1.195),
    still: 'golden-rf-microneedling',
    hotspots: [
      {
        id: 'screen',
        at: [-0.062, 1.084, 0],
        title: '10.4-inch touch LCD',
        text: 'Color touchscreen for adjusting RF frequency, release time, needle depth, speed, and suction level.',
      },
      {
        id: 'needle-handpiece',
        at: [0.275, 1.037, -0.162],
        title: 'Invasive needle handpiece',
        text: 'Accepts 25-pin (with level 1–6 negative pressure suction) and 49-pin insulated tips up to 4.0 mm depth.',
      },
      {
        id: 'non-invasive-handpiece',
        at: [0.178, 1.037, -0.154],
        title: 'Non-invasive RF handpiece',
        text: 'Accepts the non-invasive 49-pin tip for surface RF sessions without needle penetration.',
      },
      {
        id: 'shelf',
        at: [-0.062, 0.939, 0.154],
        title: 'Accessory tray',
        text: 'Front ledge beneath the display for keeping sterile tips and small consumables within reach.',
      },
      {
        id: 'wheels',
        at: [0.164, 0.065, 0.219],
        title: 'Swivel castors',
        text: 'Four castors supporting the 40 kg console for moving between rooms.',
      },
    ],
  },
  {
    slug: 'smoothpro',
    placeholderName: 'SmoothPro',
    name: 'SmoothPro',
    summary:
      'Wheeled diode laser console with a white arch housing a wide touch screen and a single side-mounted handpiece.',
    // CONFIRM: "Hair removal" comes only from the incoming folder name; no printed brochure was supplied for SmoothPro.
    uses: ['Hair removal (confirm with CKBS)'],
    specs: [
      { label: 'Screen (measured)', value: '15.6-inch touch display (confirm)' },
      // CONFIRM: height 1.21 m measured from photos assuming a 15.6 inch display; no brochure supplied.
      { label: 'Height (measured)', value: '1.21 m' },
    ],
    included: pending('Printed brochure and box contents for SmoothPro'),
    photos: [
      { name: 'smoothpro-front', alt: 'SmoothPro console seen from the front', cutout: true },
      { name: 'smoothpro-left', alt: 'SmoothPro left-side view', cutout: true },
      { name: 'smoothpro-right', alt: 'SmoothPro right-side view with handpiece', cutout: true },
      { name: 'smoothpro-handpiece', alt: 'SmoothPro treatment handpiece', cutout: true },
      { name: 'smoothpro-handpiece-screen', alt: 'SmoothPro handpiece integrated screen', cutout: true },
    ],
    video: pending('A short video of SmoothPro at work'),
    // CONFIRM: height 1.208 m measured from photos assuming a 15.6 inch screen.
    model: realModel('smoothpro', 1.208),
    still: 'smoothpro',
    hotspots: [
      {
        id: 'screen',
        at: [-0.137, 1.117, 0.164],
        title: 'Arch-mounted touch screen',
        text: 'Main tilted display supported by the white side arches above the cabinet.',
      },
      {
        id: 'handpiece',
        at: [0.206, 0.975, -0.075],
        title: 'Treatment handpiece',
        text: 'Single handpiece with integrated display, resting in the side fork mount.',
      },
      {
        id: 'connector',
        at: [-0.079, 0.631, 0.243],
        title: 'Hose connector',
        text: 'Front coupling where the handpiece umbilical plugs into the cabinet.',
      },
      {
        id: 'light',
        at: [-0.029, 0.327, 0.18],
        title: 'Status light band',
        text: 'Front LED strip separating the lower base from the upper cabinet.',
      },
      {
        id: 'wheels',
        at: [-0.205, 0.04, 0.189],
        title: 'Swivel castors',
        text: 'Four castors underneath the base for moving the console.',
      },
    ],
  },
  {
    slug: 'smoothx',
    placeholderName: 'SmoothX',
    name: 'SmoothX',
    summary:
      'Dual-core 2-in-1 console combining diode laser hair removal with a Q-switched Nd:YAG laser and five interchangeable probes.',
    uses: [
      'Diode laser hair removal (808 nm / 755 nm / 1064 nm)',
      'Pigment and spot treatments (Q-switched Nd:YAG)',
      'Tattoo, eyebrow, and eyeliner removal',
      'Black Face Doll carbon-assisted treatment (755 probe)',
    ],
    specs: [
      { label: 'Model', value: 'C07 — Dual-Core Hair Removal + Pico 2-in-1' },
      { label: 'Diode wavelengths', value: '808 nm (plus 755 nm / 1064 nm options)' },
      { label: 'Nd:YAG wavelengths', value: '1064 nm, 755 nm, 532 nm' },
      { label: 'Optional diode spots', value: '8×8 mm, 12×18 mm, 12×26 mm, 12×36 mm' },
      {
        label: 'Nd:YAG probes (5)',
        value: '1064, 532, non-invasive 1064, non-invasive 532, 755 Black Face Doll Probe',
      },
      { label: 'Screen', value: '15.6-inch laminated LCD touch screen (AG glass)' },
      { label: 'Wheels', value: '360° dual-bearing universal wheels' },
      { label: 'Storage (>1 week)', value: '10 °C–28 °C, 30%–75% RH; power on ~30 min monthly' },
      // CONFIRM: height 1.35 m measured from the 3D model; not printed in the brochure.
      { label: 'Height (measured)', value: '1.35 m' },
    ],
    included: pending('Full box contents list for SmoothX'),
    photos: [
      { name: 'smoothx-front', alt: 'SmoothX dual-core console from the front', cutout: true },
      { name: 'smoothx-left', alt: 'SmoothX left-side profile', cutout: true },
      { name: 'smoothx-right', alt: 'SmoothX right-side profile', cutout: true },
    ],
    video: pending('A short video of SmoothX at work'),
    // CONFIRM: height 1.348 m measured from photos.
    model: realModel('smoothx', 1.348),
    still: 'smoothx',
    hotspots: [
      {
        id: 'screen',
        at: [0.034, 1.227, 0.181],
        title: '15.6-inch AG touch screen',
        text: 'Fully laminated anti-glare LCD display for switching between diode hair removal and Nd:YAG modes.',
      },
      {
        id: 'diode-handpiece',
        at: [0.296, 1.243, -0.002],
        title: 'Diode hair removal handle',
        text: 'Contact-cooling hair removal handle with configurable spot heads from 8×8 mm to 12×36 mm.',
      },
      {
        id: 'laser-handpiece',
        at: [-0.228, 1.243, -0.009],
        title: 'Nd:YAG laser handle',
        text: 'Accepts the 5 laser probes: 1064, 532, non-invasive 1064, non-invasive 532, and 755 Black Face Doll Probe.',
      },
      {
        id: 'controls',
        at: [0.034, 0.805, 0.225],
        title: 'Front controls',
        text: 'Emergency stop and key switch centered on the recessed front panel.',
      },
      {
        id: 'wheels',
        at: [0.281, 0.041, 0.322],
        title: 'Universal wheels',
        text: 'Dual-bearing 360° castors on wide legs for stable positioning and steering.',
      },
    ],
  },
  {
    slug: 'mxsella-thermmagna',
    placeholderName: 'Mxsella ThermMagna',
    name: 'Mxsella ThermMagna',
    summary:
      'Dual-technology EMS + 448 kHz radiofrequency console primarily built for muscle tissue training with dual control handles.',
    // Deliberately omits "Slimming": the manual says mainly for muscle tissue training, not recommended for a thick fat layer.
    uses: ['Muscle tissue training (HIFEM / EMS)', '448 kHz radiofrequency sessions'],
    specs: [
      { label: 'System type', value: 'EMS + Indiba (HIFEM + 448 kHz)' },
      { label: 'Handle', value: 'Four-way dual control handle' },
      { label: 'Screen', value: '15.6-inch touch screen' },
      // CONFIRM: PDF p.11 prints 5000 W while ThermMagna Catologue.pptx slide 32 prints 2000 W.
      { label: 'Output power (confirm)', value: '5000 W (brochure PDF) / 2000 W (catalogue PPTX)' },
      { label: 'Voltage', value: '220 V ±10%, 50 Hz' },
      { label: 'Chassis size', value: '46.3 × 44 × 98 cm' },
      { label: 'Packing / gross weight', value: '40.8 kg' },
    ],
    included: pending('What comes in the box with Mxsella ThermMagna'),
    photos: [
      { name: 'mxsella-thermmagna-front', alt: 'Mxsella ThermMagna console from the front', cutout: true },
      { name: 'mxsella-thermmagna-left', alt: 'Mxsella ThermMagna left-side view', cutout: true },
      { name: 'mxsella-thermmagna-right', alt: 'Mxsella ThermMagna right-side view', cutout: true },
    ],
    video: pending('A short video of Mxsella ThermMagna at work'),
    // CONFIRM: height 1.15 m measured with screen upright; chassis alone is 98 cm per brochure.
    model: realModel('mxsella-thermmagna', 1.15),
    still: 'mxsella-thermmagna',
    hotspots: [
      {
        id: 'screen',
        at: [0, 0.872, 0.224],
        title: '15.6-inch touch screen',
        text: 'Main touchscreen interface for configuring EMS and 448 kHz parameters.',
      },
      {
        id: 'magnetic-applicator',
        at: [0.241, 0.514, -0.014],
        title: 'Magnetic applicator',
        text: 'Side-mounted HIFEM applicator used for muscle tissue training sessions.',
      },
      {
        id: 'radiofrequency-handle',
        at: [0.208, 0.896, 0.137],
        title: 'Radiofrequency handle',
        text: 'Handheld 448 kHz RF applicator docked along the upper side bracket.',
      },
      {
        id: 'plate',
        at: [0.167, 0.822, 0.014],
        title: 'Side bracket plate',
        text: 'Metal holder supporting the RF handle and routing cable cleanly.',
      },
      {
        id: 'wheels',
        at: [0.224, 0.04, 0.324],
        title: 'Swivel castors',
        text: 'Rolling castors supporting the 40.8 kg console base.',
      },
    ],
  },
  {
    slug: 'mxsella-time-belle-pro',
    placeholderName: 'Mxsella Time Belle Pro',
    name: 'Mxsella Time Belle Pro',
    summary:
      'Compact heat, cooling, and multi-dimensional acoustic beam console with a 13.3-inch touch screen and twin treatment heads.',
    uses: [
      'Multi-dimensional ultrasound sessions',
      'Temperature-controlled activation (heat and cooling)',
    ],
    specs: [
      { label: 'Name', value: 'Time Belle Pro' },
      { label: 'Technology', value: 'Heat, cooling, acoustic beam technology' },
      { label: 'Handles', value: 'Multi-dimensional ultrasound head; temperature control activation head' },
      { label: 'Screen', value: '13.3-inch touch screen' },
      { label: 'Output power', value: '180 W' },
      { label: 'Power supply', value: '220–230 VAC, 50 / 60 Hz' },
      { label: 'Packing size', value: '540 × 420 × 565 mm' },
      { label: 'Gross weight', value: '20 kg' },
      // CONFIRM: height 1.23 m measured on stand from photos; packing box alone is 565 mm high.
      { label: 'Height on stand (measured)', value: '1.23 m' },
    ],
    included: pending('What comes in the box with Mxsella Time Belle Pro'),
    photos: [
      { name: 'mxsella-time-belle-pro-front', alt: 'Mxsella Time Belle Pro from the front', cutout: true },
      { name: 'mxsella-time-belle-pro-right', alt: 'Mxsella Time Belle Pro right-side view', cutout: true },
    ],
    video: pending('A short video of Mxsella Time Belle Pro at work'),
    // CONFIRM: height 1.225 m measured on stand from photos.
    model: realModel('mxsella-time-belle-pro', 1.225),
    still: 'mxsella-time-belle-pro',
    hotspots: [
      {
        id: 'screen',
        at: [0.059, 1.103, 0.024],
        title: '13.3-inch touch screen',
        text: 'Front display for adjusting acoustic beam, heating, and cooling modes.',
      },
      {
        id: 'rf-handpiece',
        at: [0.254, 1.022, -0.011],
        title: 'Temperature control head',
        text: 'Side-mounted handle for heat and cooling activation sessions.',
      },
      {
        id: 'ultrasound-handpiece',
        at: [-0.236, 1.116, 0.012],
        title: 'Ultrasound head',
        text: 'Multi-dimensional acoustic beam handpiece docked on the left bracket.',
      },
      {
        id: 'connector',
        at: [-0.001, 0.973, 0.156],
        title: 'Front connector',
        text: 'Front panel connection point below the tilted display.',
      },
      {
        id: 'drawers',
        at: [0.084, 0.674, 0.15],
        title: 'Stand drawers',
        text: 'Integrated trolley drawers beneath the console for gels and accessories.',
      },
    ],
  },
  {
    slug: 'k76-ai-skin-analyzer',
    placeholderName: 'K76 AI Skin Analyzer',
    name: 'K76 AI Skin Analyzer',
    summary:
      'Tabletop 48-megapixel skin imaging system with multi-spectrum lighting, a separate 20.5-inch touch display, and a micro-inspection handpiece.',
    uses: [
      'Multi-spectrum facial skin imaging',
      'Close-up surface checks with micro-inspection handpiece',
    ],
    specs: [
      { label: 'Model', value: 'K76' },
      { label: 'Camera sensor', value: 'Industrial-grade 48 million pixels' },
      {
        label: 'Light spectrum',
        value: 'White light, positive & negative polarization, Wu, UV, erythroid, brown',
      },
      { label: 'Shading mode', value: 'Pull-down hood' },
      { label: 'Material', value: 'Industrial-grade ABS' },
      { label: 'Screen', value: '20.5-inch independent touch screen (16:9, 1920 × 1080)' },
      { label: 'System / board', value: 'Android 11 on R10-S6810 motherboard' },
      { label: 'CPU / memory / storage', value: 'RK3568 quad-core 2.0 GHz, 4 GB LPDDR4, 32 GB MMC5.1' },
      { label: 'Connectivity', value: 'Dual-band WiFi (2.4G / 5G), 1× HDMI, 3× USB' },
      { label: 'Power supply', value: 'AC 100–260 V, 50 / 60 Hz' },
      { label: 'Product size', value: '380 × 348 × 560 mm' },
      { label: 'Net weight', value: 'Main unit: 9 kg; independent screen: 5.6 kg' },
      { label: 'Packing size / weight', value: '610 × 530 × 660 mm / 21.8 kg' },
    ],
    included: ['Multifunctional micro-inspection handpiece', 'Independent 20.5-inch screen', 'Power cord'],
    photos: [
      { name: 'k76-ai-skin-analyzer-front', alt: 'K76 AI Skin Analyzer from the front', cutout: true },
      { name: 'k76-ai-skin-analyzer-left', alt: 'K76 AI Skin Analyzer left-side view', cutout: true },
      { name: 'k76-ai-skin-analyzer-right', alt: 'K76 AI Skin Analyzer right-side view', cutout: true },
      { name: 'k76-ai-skin-analyzer-handheld', alt: 'K76 multifunctional micro-inspection handpiece', cutout: true },
    ],
    video: pending('A short video of K76 AI Skin Analyzer at work'),
    model: realModel('k76-ai-skin-analyzer', 0.56),
    still: 'k76-ai-skin-analyzer',
    hotspots: [
      {
        id: 'chamber',
        at: [-0.206, 0.461, 0.149],
        title: 'Pull-down shading hood',
        text: 'Blocks ambient room light so each capture uses consistent internal illumination.',
      },
      {
        id: 'camera',
        at: [-0.098, 0.33, -0.045],
        title: '48 MP imaging module',
        text: 'Industrial-grade camera inside the hood capturing multi-spectrum facial photos.',
      },
      {
        id: 'screen',
        at: [0.258, 0.364, 0.157],
        title: '20.5-inch touch screen',
        text: 'Separate 1920 × 1080 capacitive display running Android 11 for viewing captures.',
      },
      {
        id: 'handheld',
        at: [-0.339, 0.197, 0.097],
        title: 'Micro-inspection handpiece',
        text: 'Included handheld scope for close-up inspection alongside full-face imaging.',
      },
      {
        id: 'light',
        at: [-0.098, 0.027, 0.184],
        title: 'Multi-spectrum lighting',
        text: 'Supports white light, positive and negative polarization, Wu, UV, erythroid, and brown modes.',
      },
    ],
  },
];

/** The name to print. Falls back to the placeholder, so mark it as unconfirmed beside it. */
export const machineName = ({ name, placeholderName }: Machine) =>
  isPending(name) ? placeholderName : name;

/** Letters in the longest word of a name. Large headlines are sized so that it stays on one line. */
export const longestWord = (name: string) => Math.max(...name.split(' ').map((word) => word.length));

/** Real height in metres. */
export const machineHeight = (machine: Machine) =>
  machine.model ? machine.model.height : machine.height;

export const findMachine = (slug: string | undefined) => machines.find((m) => m.slug === slug);
