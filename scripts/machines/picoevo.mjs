/**
 * PicoEvo: picosecond laser with an articulated arm, modelled from the photos in incoming/5. PicoEvo.
 *
 * The camera of the three-quarter photo was worked out from the screen, the castors and the straight front
 * photo. With it, points in the photo could be turned into metres, and nearly every number below comes from
 * there. Where the photos disagree (arm pose, castors, screen picture) the three-quarter photo wins.
 */
// CONFIRM: height 1.80 m with the arm folded up, 1.03 m to the top of the screen. No size is printed in the
// brochure. Taken from the screen, read as a 15.6 inch panel (345 x 194 mm). The castors then come out at 84 mm.
import {
  THREE, box, cylinder, display, ink, light, loft, machine, matte, metal, outline, paint, place, plate,
  roundRect, sheet, shell, smooth, tube, turned,
} from './kit.mjs';

// --- Sizes -------------------------------------------------------------------------------------------

/** Half the width of the casing. The front is a pill of this radius, from 0.158 to 0.955 m above the floor. */
const HALF = 0.187;
const PILL = { low: 0.345, high: 0.768 };
/** How far the side panels stand out from the core behind them. */
const SKIN = 0.008;
const REAR = -0.89;
const SEAM = 0.7915;
/** How far behind the front the side panels begin. */
const EDGE = 0.07;
const TRAY = { half: 0.128, front: -0.236, rear: -0.748, corner: 0.105, floor: 0.916, rim: 0.938 };

const SCREEN = { at: [0, 0.9, 0.0694], tilt: 0.195, width: 0.41, height: 0.257, active: [0.345, 0.194] };
const POCKET = { x: -0.066, y: 0.683, w: 0.136, h: 0.055 };
const SLOT = { y: 0.4225, w: 0.066, h: 0.363 };

/** The arm stands on the post and folds in one upright plane, which is turned this far to the right. */
const POST = [-0.0145, -0.318];
const ARM_TURN = 0.7;
const SHOULDER = 1.124;
/** The gold tube stands this far behind the front end of the shoulder joint. */
const ARM_BACK = -0.052;
const LEAN = { gold: 0.522, silver: 0.582, hand: 0.55 };
/** The arm stands a little further from the camera than the post it was measured against. */
const ARM_SCALE = 1.03;

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

// --- Materials ---------------------------------------------------------------------------------------

const materials = () => ({
  white: shell('#fbfaf7', { roughness: 0.36, coat: 0.55, coatRoughness: 0.18 }),
  panel: shell('#f7f6f3', { roughness: 0.42, coat: 0.4, coatRoughness: 0.24 }),
  recess: shell('#e9e9e9', { roughness: 0.55, coat: 0 }),
  core: matte('#6f747b', 0.8),
  slot: matte('#33373d', 0.85),
  black: shell('#15171a', { roughness: 0.34, coat: 0.6, coatRoughness: 0.12 }),
  gloss: shell('#08090b', { roughness: 0.14, coat: 1, coatRoughness: 0.04 }),
  rubber: matte('#1b1d20', 0.5),
  aluminium: metal('#f6f6f6', 0.33, { metalness: 0.7 }),
  satin: shell('#eceef1', { roughness: 0.42, coat: 0, metalness: 0.3 }),
  polished: metal('#f0f2f4', 0.18, { metalness: 0.85 }),
  dark: metal('#8d9298', 0.34),
  gold: shell('#f9c65a', { metalness: 0.62, roughness: 0.3, coat: 0.8, coatRoughness: 0.2 }),
  drum: matte('#45484d', 0.5),
  copper: metal('#ecbba2', 0.34, { metalness: 0.7 }),
  tyre: matte('#606266', 0.62),
  red: shell('#c20f14', { roughness: 0.3, coat: 0.7 }),
  yellow: shell('#f0c419', { roughness: 0.45, coat: 0.3 }),
  blue: light('#0a50ff', 1.5, '#020a24'),
});

// --- Surfaces the kit does not have ------------------------------------------------------------------

/** A skin over rows of points. `closed` joins the last point of a row to its first. */
function skin(rows, { closed = false, flip = false } = {}) {
  const across = rows[0].length;
  const index = [];
  const last = closed ? across : across - 1;
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let i = 0; i < last; i++) {
      const [a, b] = [r * across + i, r * across + ((i + 1) % across)];
      const [c, d] = [a + across, b + across];
      if (flip) index.push(a, c, b, b, c, d);
      else index.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A plate whose two faces stay perfectly flat. Rounded edges would otherwise shade right across a large face. */
function slab(shape, depth, options) {
  const geometry = plate(shape, depth, options);
  const { position, normal } = geometry.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const heights = [0, 1, 2].map((k) => position.getZ(i + k));
    if (heights.every((z) => Math.abs(z - heights[0]) < 1e-6)) for (let k = 0; k < 3; k++) normal.setXYZ(i + k, 0, 0, Math.sign(heights[0]));
  }
  return geometry;
}

/** How far the front face has moved back at this height: straight below, leaning away behind the screen. */
const recede = (y) => -1.7 * Math.max(0, y - 0.7) ** 2;
/** Where the front part ends and the casing behind it begins. */
const joint = (y) => Math.min(-EDGE + 0.0015, recede(y) - 0.035);

/** The right half of the front outline, upwards from the middle below to the middle on top. */
function halfPill(inset) {
  const r = HALF - inset;
  const points = [];
  for (let i = 0; i <= 14; i++) points.push([r * Math.sin((i / 14) * (Math.PI / 2)), PILL.low - r * Math.cos((i / 14) * (Math.PI / 2))]);
  for (const y of [0.46, 0.59, 0.7115, 0.732, 0.75]) points.push([r, y]);
  for (let i = 0; i <= 14; i++) points.push([r * Math.cos((i / 14) * (Math.PI / 2)), PILL.high + r * Math.sin((i / 14) * (Math.PI / 2))]);
  return points;
}
const mirrored = (half) => [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];

/** An oval or round hollow: rings that follow `shape(inset)`, each step an [inset, z]. */
function hollow(w, h, steps) {
  const ring = (inset) => roundRect(w - inset * 2, h - inset * 2, 1).getPoints(8).slice(0, -1);
  return skin(steps.map(([inset, z]) => ring(inset).map(({ x, y }) => [x, y, z])), { closed: true });
}

// --- Casing ------------------------------------------------------------------------------------------

/** The front: a raised rim around a sunken face, with an oval hollow for the switches and a slot for the light. */
function addFront({ add }, m) {
  const depth = 0.01;
  const rim = [
    [0, -EDGE + 0.0015, 1], [0, -0.0335], [0, -0.0075], [0.0006, -0.0045], [0.0024, -0.0018], [0.0055, -0.0002],
    [0.0085, 0], [0.0165, 0], [0.0185, -0.0004], [0.0205, -0.0014], [0.0295, -0.0084], [0.0315, -0.0096], [0.034, -depth],
  ];
  const rows = rim.map(([inset, z, behind]) =>
    mirrored(halfPill(inset)).map(([x, y]) => [x, y, behind ? joint(y) : z + recede(y)]),
  );
  add(skin(rows, { closed: true }), m.white, { name: 'front' });
  // Behind it, a narrower tongue that closes the gap towards the casing. Dark where it shows in the seams.
  const inner = halfPill(0.005);
  const tongue = (points, back) => skin([back, 0.001].map((z) => [...points.slice(1).reverse().map(([x, y]) => [-x, y]), ...points].map(([x, y]) => [x, y, joint(y) + z])));
  add(tongue(inner.slice(0, 15), -0.07), m.white);
  add(tongue(inner.slice(14), -0.03), m.core);

  // The face is flat up to the edge of the switches, so that part can have real holes. Above it, strips follow the curve.
  const face = halfPill(0.034);
  const bend = face.findIndex(([, y]) => y > 0.711);
  const lower = face.slice(0, bend + 1);
  const flat = new THREE.Shape([...lower, ...lower.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y)));
  const hole = (w, h, x, y) => new THREE.Path(roundRect(w, h, 1).getPoints(8).slice(0, -1).map((p) => p.add(new THREE.Vector2(x, y))));
  flat.holes.push(hole(POCKET.w, POCKET.h, POCKET.x, POCKET.y), hole(SLOT.w, SLOT.h, 0, SLOT.y));
  add(new THREE.ShapeGeometry(flat), m.white, { at: [0, 0, -depth] });
  const upper = skin(face.slice(bend).map(([x, y]) => [-x, -x / 3, x / 3, x].map((across) => [across, y, recede(y) - depth])));
  for (let i = 0; i < 4; i++) upper.attributes.normal.setXYZ(i, 0, 0, 1);
  add(upper, m.white);

  add(hollow(POCKET.w, POCKET.h, [[0, 0], [0.0008, -0.0005], [0.0022, -0.0025], [0.0045, -0.0062], [0.0065, -0.0075], [0.0085, -0.008]]), m.white, { at: [POCKET.x, POCKET.y, -depth] });
  add(new THREE.ShapeGeometry(roundRect(POCKET.w - 0.016, POCKET.h - 0.016, 1), 8), m.panel, { at: [POCKET.x, POCKET.y, -depth - 0.0079] });

  // The light: a black glossy insert, a little sunken, with the strip along its middle.
  add(hollow(SLOT.w, SLOT.h, [[0, 0], [0.0006, -0.0012], [0.0018, -0.002], [0.003, -0.0022]]), m.polished, { at: [0, SLOT.y, -depth] });
  add(new THREE.ShapeGeometry(roundRect(SLOT.w - 0.004, SLOT.h - 0.004, 1), 8), m.gloss, { at: [0, SLOT.y, -depth - 0.0019] });
}

async function addLight({ add }) {
  // Brighter along the middle, deep blue at the edges, as in the photo.
  const glow = await paint(
    `<defs><linearGradient id="g"><stop offset="0" stop-color="#001a90"/><stop offset=".2" stop-color="#0048ff"/><stop offset=".34" stop-color="#009cff"/><stop offset=".66" stop-color="#00b0ff"/><stop offset=".8" stop-color="#0048ff"/><stop offset="1" stop-color="#001a90"/></linearGradient></defs>
     <rect width="64" height="64" fill="url(#g)"/>`,
    64,
  );
  const [w, h] = [0.019, 0.306];
  const strip = new THREE.ShapeGeometry(roundRect(w, h, 1), 10);
  const { position, uv } = strip.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  add(strip, display(glow, 1.4), { at: [0, SLOT.y + 0.001, -0.0112], name: 'light' });
}

/** Height of the casing behind the front: an arch there, lower and squarer towards the back. */
function crown(z) {
  const t = ease(-0.15, -0.32, z);
  // The back is rounded too, down to an edge a little above the side panels.
  const fall = z < -0.735 ? Math.max(0, 1 - ((-0.735 - z) / (-0.735 - REAR)) ** 2.1) ** (1 / 2.1) : 1;
  return { across: lerp(HALF, 0.086, t), up: lerp(0.06, lerp(HALF, 0.132, t), fall) };
}
function topAt(x, z) {
  const { across, up } = crown(z);
  const beyond = Math.max(0, Math.abs(x) - (HALF - across)) / across;
  return PILL.high + up * Math.sqrt(Math.max(0, 1 - beyond ** 2));
}

function addHood({ add }, m) {
  const around = 18;
  const flat = 4;
  const section = (z, sheared) => {
    const { across, up } = sheared ? { across: HALF, up: HALF } : crown(z);
    const from = Math.asin(Math.min(1, (SEAM - PILL.high) / up));
    const half = [];
    for (let i = 0; i <= around; i++) {
      const angle = lerp(from, Math.PI / 2, i / around);
      half.push([HALF - across + across * Math.cos(angle), PILL.high + up * Math.sin(angle)]);
    }
    for (let i = 1; i <= flat; i++) half.push([(HALF - across) * (1 - i / flat), PILL.high + up]);
    return [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, sheared ? joint(y) + 0.01 : z]);
  };
  const depths = [-0.1499, -0.17, -0.195, -0.22, -0.245, -0.27, -0.295, -0.33, -0.45, -0.6, -0.735, -0.765, -0.793, -0.818, -0.84, -0.858, -0.872, -0.882, -0.888, REAR];
  const end = section(REAR);
  add(skin([section(0, true), ...depths.map((z) => section(z))], { flip: true }), m.white, { name: 'hood' });
  add(new THREE.ShapeGeometry(new THREE.Shape(end.map(([x, y]) => new THREE.Vector2(-x, y)))), m.white, { at: [0, 0, REAR], turn: [0, Math.PI, 0] });
}

/** The tray on top: a low wall that flares into the casing like a moulded bowl, and the floor the post stands on. */
function addTray({ add }, m) {
  const middle = (TRAY.front + TRAY.rear) / 2;
  const length = TRAY.front - TRAY.rear;
  const loop = (out) =>
    roundRect(TRAY.half * 2 + out * 2, length + out * 2, TRAY.corner + out).getPoints(9).slice(0, -1).map(({ x, y }) => [x, middle - y]);
  // At the front the rim sinks into the casing, so the post can be seen down to its foot.
  const rimAt = (z) => lerp(TRAY.floor + 0.007, TRAY.rim, ease(-0.25, -0.36, z));
  const rows = [];
  for (const [out, k] of [[0.036, 0], [0.028, 0.03], [0.02, 0.12], [0.0125, 0.29], [0.0065, 0.52], [0.0025, 0.78], [0.0005, 1]]) {
    rows.push(loop(out).map(([x, z]) => {
      const casing = topAt(x, z) - (k === 0 ? 0.002 : 0);
      const wall = Math.max(casing, rimAt(z) - 0.018);
      return [x, lerp(casing, wall, k), z];
    }));
  }
  for (const [out, down] of [[0, 0.006], [-0.0008, 0.0025], [-0.0028, 0.0006], [-0.0055, 0], [-0.0082, 0.0006], [-0.0102, 0.0025], [-0.011, 0.006]]) {
    rows.push(loop(out).map(([x, z]) => [x, rimAt(z) - down, z]));
  }
  rows.push(loop(-0.0125).map(([x, z]) => [x, Math.min(rimAt(z) - 0.0062, TRAY.floor + 0.004), z]));
  rows.push(loop(-0.018).map(([x, z]) => [x, TRAY.floor, z]));
  add(skin(rows, { closed: true }), m.white);
  const floor = new THREE.ShapeGeometry(roundRect(TRAY.half * 2 - 0.035, length - 0.035, TRAY.corner - 0.0175), 9);
  add(floor, m.panel, { at: [0, TRAY.floor, middle], turn: [-Math.PI / 2, 0, 0] });
}

/** Where the lower front corner is cut out of the side panels: a quarter of a soft ellipse, then a short slope. */
const arch = (y) => (y > 0.338 ? lerp(-0.1184, -EDGE - 0.001, (y - 0.338) / 0.014) : -0.08 - 0.197 * Math.max(0, 1 - Math.max(0, (y - 0.098) / 0.248) ** 1.75) ** (1 / 1.75));

/** Panels are drawn flat as [-z, y] and then stood up against the side. */
const sideways = (geometry, x) => place(geometry, { at: [x, 0, 0], turn: [0, Math.PI / 2, 0] });

const VENT = [[0.222, 0.341, 0.014], [0.806, 0.341, 0.016], [0.768, 0.27, 0.05], [0.722, 0.21, 0.05], [0.7, 0.127, 0.016], [0.324, 0.127, 0.014], [0.306, 0.205, 0.05], [0.268, 0.277, 0.05]];
const GRILLE = { z: 0.49, y: 0.6865, w: 0.648, h: 0.082 };

function addSides({ add }, m) {
  const both = (geometry, material) => {
    add(geometry, material);
    add(geometry, material, { scale: [-1, 1, 1] });
  };
  const arc = [];
  for (let i = 0; i <= 12; i++) {
    const y = lerp(0.098, 0.338, Math.sin((i / 12) * (Math.PI / 2)));
    arc.push([-arch(y) + 0.0015, y, 0]);
  }
  const panel = outline([[EDGE, SEAM - 0.0018, 0.016], [-REAR - 0.001, SEAM - 0.0018, 0.002], [-REAR - 0.001, 0.098, 0.006], ...arc, [EDGE, 0.3525, 0.014]]);
  panel.holes.push(outline(VENT, 0.014, THREE.Path));
  const grille = roundRect(GRILLE.w, GRILLE.h, 0.02).getPoints(4).slice(0, -1).map((p) => p.add(new THREE.Vector2(GRILLE.z, GRILLE.y)));
  panel.holes.push(new THREE.Path(grille));
  const stood = sideways(slab(panel, SKIN, { bevel: 0.0022, steps: 2, curve: 4 }), HALF - SKIN / 2);
  both(stood, m.panel);

  // The sunken floors of the two vents. The slots are dark shapes just above them.
  const floors = [sheet(0.66, 0.09), sheet(0.6, 0.225)];
  both(sideways(place(floors[0], { at: [GRILLE.z, GRILLE.y, 0] }), HALF - SKIN + 0.0012), m.recess);
  both(sideways(place(floors[1], { at: [0.513, 0.234, 0] }), HALF - SKIN + 0.0012), m.recess);

  // Four columns of slots, which lean outwards with the shape of the vent.
  const edges = [[0.233, 0.33], [0.3535, 0.41], [0.525, 0.525], [0.699, 0.622]];
  const ends = [[0.326, 0.393], [0.497, 0.497], [0.673, 0.597], [0.79, 0.69]];
  const count = 18;
  const positions = [];
  for (let c = 0; c < 4; c++) {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = lerp(0.3195, 0.147, t);
      // The outer columns follow the sides of the vent, which are hollow rather than straight.
      const curve = 0.016 * Math.sin(t * Math.PI);
      const from = lerp(...edges[c], t) + (c === 0 ? curve : 0);
      const to = lerp(...ends[c], t) - (c === 3 ? curve : 0);
      const h = 0.0014;
      const corner = h * 0.9;
      const shape = [[from, y], [from + corner, y - h], [to - corner, y - h], [to, y], [to - corner, y + h], [from + corner, y + h]];
      for (const [a, b, d] of [[0, 1, 5], [1, 2, 4], [1, 4, 5], [2, 3, 4]]) for (const k of [a, b, d]) positions.push(...shape[k], 0);
    }
  }
  const slots = new THREE.BufferGeometry();
  slots.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  slots.computeVertexNormals();
  both(sideways(slots, HALF - SKIN + 0.0018), m.slot);

  for (const z of [0.126, 0.456, 0.781]) {
    both(place(cylinder(0.0042, 0.002, { segments: 12 }), { at: [HALF, 0.767, -z], turn: [0, 0, Math.PI / 2] }), m.slot);
    both(place(cylinder(0.0022, 0.002, { segments: 8 }), { at: [HALF + 0.0004, 0.767, -z], turn: [0, 0, Math.PI / 2] }), m.polished);
  }
}

/** The punched metal behind the handles. Drawn, because single holes would flicker from a distance. */
async function addGrille({ add }) {
  const [across, down] = [62, 6];
  let dots = '';
  for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) dots += `<rect x="${6 + i * 16.3}" y="${9 + j * 19.5}" width="7.5" height="8.5" rx="2"/>`;
  const holes = await ink(`<g transform="scale(.5)">${dots}</g>`, 512, 64, '#2b2e33');
  for (const side of [1, -1]) {
    add(sheet(0.622, 0.073), holes, { at: [side * (HALF - SKIN + 0.0017), GRILLE.y, -GRILLE.z], turn: [0, side * (Math.PI / 2), 0] });
  }
}

function addHandles({ add }, m) {
  const bar = outline([
    [0.17, 0.747, 0.05], [0.79, 0.747, 0.05], [0.829, 0.704, 0.02], [0.852, 0.658, 0.008], [0.834, 0.655, 0.008],
    [0.806, 0.702, 0.02], [0.79, 0.714, 0.02], [0.17, 0.714, 0.02], [0.154, 0.702, 0.02], [0.126, 0.655, 0.008], [0.108, 0.658, 0.008], [0.131, 0.704, 0.02],
  ]);
  const stood = sideways(slab(bar, 0.018, { bevel: 0.0045, steps: 3, curve: 4 }), HALF + 0.0255);
  for (const side of [1, -1]) {
    add(stood, m.black, { scale: [side, 1, 1] });
    for (const z of [-0.254, -0.7]) {
      add(cylinder(0.0115, 0.026, { segments: 18, chamfer: 0.001 }), m.black, { at: [side * (HALF + 0.0105), 0.74, z], turn: [0, 0, Math.PI / 2] });
      add(cylinder(0.0032, 0.0015, { segments: 10 }), m.dark, { at: [side * (HALF + 0.0347), 0.7315, z], turn: [0, 0, Math.PI / 2] });
    }
  }
}

/** The dark core that shows in the gaps, the rounded belly under the front, and the back panel. */
function addBody({ add }, m) {
  const wide = (HALF - SKIN) * 2;
  const back = REAR + 0.006;
  // Further back at the foot, where the belly is rounded.
  const core = [[0.104, -0.19], [0.3, -0.17], [0.36, -0.1], [0.8, -0.1]];
  add(loft(core.map(([y, front]) => ({ y, w: wide, d: front - back, r: 0.004, z: (front + back) / 2 })), { corner: 2, side: 1 }), m.core);

  // The belly: bowed when seen from above, and running back along the sides to the edge of the side panels.
  const row = (y, under = 0) => {
    const t = (y - 0.1) / 0.2525;
    const middle = lerp(-0.071, -0.066, t);
    const bow = 0.0025 + 0.085 * (1 - Math.min(1, t)) ** 1.2;
    const power = lerp(1, 0.75, Math.min(1, t * 1.2));
    const half = [];
    for (let i = 0; i <= 12; i++) {
      const angle = (i / 12) * (Math.PI / 2);
      // Its lower edge is a little higher in the middle.
      half.push([(HALF - under) * Math.sin(angle) ** power, Math.max(y, y + 0.016 * Math.cos(angle) * (1 - 12 * t)), middle - under - bow + bow * Math.cos(angle) ** power]);
    }
    const last = half.at(-1)[2];
    const end = Math.min(last - 0.0005, arch(y) + 0.001);
    for (const k of [0.3, 0.65, 1]) half.push([HALF - under, y, lerp(last, end, k)]);
    return [...half.slice(1).reverse().map(([x, height, z]) => [-x, height, z]), ...half];
  };
  const levels = [0.1035, 0.13, 0.16, 0.19, 0.22, 0.25, 0.28, 0.305, 0.325, 0.3379, 0.345, 0.3525];
  const underside = row(0.1, 0.005).map(([x, y, z]) => [x, y, Math.min(z, -0.13)]);
  add(skin([underside, row(0.1, 0.005), row(0.1012, 0.0015), ...levels.map((y) => row(y))]), m.white, { name: 'base' });

  // No photo shows the back. A plain panel with air slots and a mains inlet.
  const panel = roundRect((HALF - SKIN) * 2 - 0.003, SEAM - 0.0018 - 0.098, 0.004);
  const opening = roundRect(0.25, 0.15, 0.014).getPoints(3).slice(0, -1).map((p) => p.add(new THREE.Vector2(0, -0.17)));
  panel.holes.push(new THREE.Path(opening));
  const low = (SEAM - 0.0018 + 0.098) / 2;
  add(slab(panel, 0.006, { bevel: 0.0018, curve: 3 }), m.panel, { at: [0, low, REAR + 0.003], turn: [0, Math.PI, 0] });
  add(sheet(0.26, 0.16), m.recess, { at: [0, low - 0.17, REAR + 0.0052], turn: [0, Math.PI, 0] });
  for (let i = 0; i < 12; i++) add(sheet(0.222, 0.0042), m.slot, { at: [0, low - 0.17 + 0.0605 - i * 0.011, REAR + 0.0047], turn: [0, Math.PI, 0] });
  add(box(0.062, 0.05, 0.006, 0.002, 1), m.black, { at: [0.1, 0.16, REAR - 0.001] });
  add(box(0.03, 0.022, 0.004, 0.003, 1), m.slot, { at: [0.113, 0.16, REAR - 0.0035] });
  add(box(0.014, 0.024, 0.006, 0.002, 1), m.red, { at: [0.083, 0.16, REAR - 0.003] });
}

function addFeet({ add, group }, m) {
  // Each leg is drawn from above as [x, -z]. Its top is low at the tip and rises towards the casing.
  const leg = (points, rise) => {
    const thick = 0.038;
    const middle = 0.11 + thick / 2;
    const geometry = place(plate(outline(points, 0.02), thick, { bevel: 0.005, steps: 3, curve: 5 }), { turn: [-Math.PI / 2, 0, 0], at: [0, middle, 0] });
    const { position } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) > middle) position.setY(i, position.getY(i) + rise(position.getX(i), position.getZ(i)));
    }
    const shape = smooth(geometry, 0.6);
    add(shape, m.white);
    add(shape, m.white, { scale: [-1, 1, 1] });
  };
  leg(
    [[0.1, 0.13, 0.004], [0.192, 0.004, 0.03], [0.24, 0.004, 0.028], [0.252, 0.05, 0.03], [0.222, 0.155, 0], [0.184, 0.285, 0.004], [0.15, 0.285, 0], [0.13, 0.17, 0]],
    (x, z) => 0.018 * ease(-0.02, -0.3, z),
  );
  leg(
    [[0.13, 0.735, 0.004], [0.178, 0.735, 0.006], [0.248, 0.78, 0.03], [0.256, 0.835, 0.03], [0.226, 0.872, 0.026], [0.15, 0.903, 0.012], [0.13, 0.9, 0.004], [0.15, 0.82, 0]],
    (x) => 0.014 * ease(0.27, 0.16, x),
  );

  const foot = (x, z, yaw, brake) => {
    const parent = group({ at: [x, 0, z], turn: [0, yaw, 0] });
    const radius = 0.041;
    const w = 0.0228;
    const apart = 0.0226;
    const axle = -0.008;
    const tyre = turned(
      [[0.0275, -w / 2], [0.0365, -w / 2], [0.0399, -w / 2 + 0.0019], [radius, -w / 2 + 0.005], [radius, w / 2 - 0.005], [0.0399, w / 2 - 0.0019], [0.0365, w / 2], [0.0275, w / 2]],
      { segments: 30, crease: 0.9 },
    );
    const hub = turned([[0.0315, 0], [0.0315, 0.0006], [0.03, 0.0017], [0.0272, 0.0017], [0.026, 0.0006], [0.009, 0.0022], [0, 0.0024]], { segments: 26, crease: 0.4 });
    for (const side of [-1, 1]) {
      const seat = { turn: [0, 0, -side * (Math.PI / 2)], parent };
      add(tyre, m.tyre, { at: [side * apart, radius, axle], ...seat });
      add(hub, m.panel, { at: [side * (apart + w / 2 - 0.0006), radius, axle], ...seat });
      add(cylinder(0.031, 0.001, { segments: 22 }), m.panel, { at: [side * (apart - w / 2 - 0.0004), radius, axle], ...seat });
    }
    // The white body between the wheels, its stem, and the grey brake pedal in front.
    add(cylinder(0.0305, 0.0222, { segments: 24, chamfer: 0.002 }), m.panel, { at: [0, radius + 0.003, axle], turn: [0, 0, Math.PI / 2], parent });
    add(box(0.0225, 0.046, 0.036, 0.006, 2), m.panel, { at: [0, 0.068, -0.002], parent });
    add(turned([[0.0105, 0.086], [0.012, 0.0955], [0.0195, 0.0985], [0.0205, 0.101], [0.0205, 0.106], [0.019, 0.1085], [0.019, 0.1115]], { segments: 22 }), m.panel, { parent });
    if (!brake) return;
    add(box(0.037, 0.0065, 0.022, 0.0025, 2), m.tyre, { at: [0, 0.0565, 0.027], turn: [0.2, 0, 0], parent });
    add(plate(outline([[-0.0135, 0.018], [0.0135, 0.018], [0.008, -0.022], [-0.008, -0.022]], 0.004), 0.005, { bevel: 0.0014, steps: 1, curve: 3 }), m.tyre, { at: [0, 0.0365, 0.0325], turn: [0.06, 0, 0], parent });
  };
  foot(0.219, -0.034, 0.42, true);
  foot(-0.219, -0.034, 0.3, true);
  foot(0.23, -0.805, 0.42, false);
  foot(-0.23, -0.805, 0.2, false);
}

// --- Things on the front -----------------------------------------------------------------------------

const SCREEN_PICTURE = (() => {
  const dial = (x, y, r, bars) => `
    <circle cx="${x}" cy="${y}" r="${r * 1.14}" fill="none" stroke="#0d55c8" stroke-width="2.5" opacity=".75"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="url(#dial)" stroke="#36b6f5" stroke-width="6"/>
    <circle cx="${x}" cy="${y}" r="${r * 0.9}" fill="none" stroke="#c9f2ff" stroke-width="2" stroke-dasharray="${r * 1.5} ${r * 1.33}" stroke-linecap="round"/>
    <path d="M${x - r * 0.74} ${y + r * 0.1} A ${r * 0.74} ${r * 0.74} 0 0 1 ${x - r * 0.05} ${y - r * 0.72} L ${x + r * 0.05} ${y + r * 0.1} Z" fill="url(#beam)"/>
    ${bars.map((h, i) => `<rect x="${x - r * 0.5 + i * r * 0.2}" y="${y + r * 0.1 - h * r}" width="${r * 0.12}" height="${h * r}" rx="2" fill="#eafaff"/>`).join('')}
    <rect x="${x - r * 0.42}" y="${y + r * 0.32}" width="${r * 0.84}" height="${r * 0.1}" rx="3" fill="#a8dcf5" opacity=".85"/>`;
  const teeth = Array.from({ length: 8 }, (_, i) => `<rect x="-5" y="-27" width="10" height="12" rx="2" transform="rotate(${i * 45})"/>`).join('');
  return `
  <defs>
    <radialGradient id="back" cx=".5" cy=".82" r=".85"><stop offset="0" stop-color="#0838c4"/><stop offset=".22" stop-color="#051f74"/><stop offset=".5" stop-color="#020b2e"/><stop offset="1" stop-color="#01030d"/></radialGradient>
    <radialGradient id="dial" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#0c5fb6"/><stop offset=".5" stop-color="#062a66"/><stop offset="1" stop-color="#03102c"/></radialGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fe3ff" stop-opacity=".95"/><stop offset="1" stop-color="#1583e0" stop-opacity=".15"/></linearGradient>
    <linearGradient id="line"><stop offset="0" stop-color="#1ea7ff" stop-opacity="0"/><stop offset=".5" stop-color="#8fe6ff"/><stop offset="1" stop-color="#1ea7ff" stop-opacity="0"/></linearGradient>
    <radialGradient id="flare"><stop offset="0" stop-color="#d9f8ff"/><stop offset=".25" stop-color="#33b2ff" stop-opacity=".8"/><stop offset="1" stop-color="#0a4bff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1024" height="576" fill="url(#back)"/>
  <path d="M196 20 L322 40 L352 84 Q358 92 370 92 L654 92 Q666 92 672 84 L702 40 L828 20" fill="none" stroke="#2aa9ee" stroke-width="4"/>
  <path d="M322 40 L352 84 Q358 92 370 92 L654 92 Q666 92 672 84 L702 40" fill="#04164a" opacity=".7"/>
  <text x="512" y="72" text-anchor="middle" font-family="Bahnschrift, Arial" font-weight="700" font-size="42" letter-spacing="3" fill="#f2fbff">PICOEVO</text>
  <path d="M250 372 Q330 470 430 470 M774 372 Q694 470 594 470 M170 430 L300 448 M854 430 L724 448" fill="none" stroke="#0f58cf" stroke-width="3" opacity=".7"/>
  ${dial(176, 262, 78, [0.2, 0.36, 0.28, 0.5, 0.42])}
  ${dial(512, 262, 112, [0.24, 0.4, 0.55, 0.46, 0.62])}
  ${dial(848, 262, 78, [0.3, 0.22, 0.44, 0.36, 0.52])}
  <rect x="136" y="368" width="80" height="11" rx="4" fill="#bfe6f7" opacity=".85"/><rect x="808" y="368" width="80" height="11" rx="4" fill="#bfe6f7" opacity=".85"/>
  <path d="M512 388 V412 M436 412 H588" stroke="#2aa9ee" stroke-width="4"/><rect x="462" y="430" width="100" height="12" rx="4" fill="#bfe6f7" opacity=".85"/>
  <ellipse cx="512" cy="490" rx="330" ry="26" fill="url(#flare)" opacity=".8"/><rect x="170" y="487" width="684" height="5" fill="url(#line)"/>
  <path d="M150 566 L262 566 L352 530 L672 530 L762 566 L874 566" fill="none" stroke="#33b2ff" stroke-width="4" opacity=".9"/><ellipse cx="512" cy="530" rx="90" ry="12" fill="url(#flare)"/>
  <g transform="translate(74 500)"><circle r="40" fill="#04205c" stroke="#1577d8" stroke-width="3"/><g fill="#eafaff">${teeth}<circle r="19"/></g><circle r="9" fill="#04205c"/></g>`;
})();

async function addScreen({ add, group }, m) {
  const { at, tilt, width, height, active } = SCREEN;
  const parent = group({ at, turn: [-tilt, 0, 0] });
  add(slab(roundRect(width, height, 0.013), 0.017, { bevel: 0.0035, steps: 3, curve: 4 }), m.white, { at: [0, 0, -0.009], parent });
  add(slab(roundRect(width - 0.009, height - 0.009, 0.0095), 0.003, { bevel: 0.0008, steps: 1, curve: 4 }), m.gloss, { parent });
  add(sheet(...active, 8, 8), display(await paint(SCREEN_PICTURE, 1024, 576), 1.15), { at: [0, 0, 0.0017], parent, name: 'screen' });
  // The back of the case and the neck that holds it. Only a part of them can be seen in the photos.
  add(box(0.31, 0.18, 0.026, 0.009, 2), m.panel, { at: [0, -0.005, -0.026], parent });
  add(cylinder(0.05, 0.016, { segments: 28 }), m.black, { at: [0, -0.01, -0.044], turn: [Math.PI / 2, 0, 0], parent });
  add(box(0.11, 0.1, 0.1, 0.012, 2), m.panel, { at: [0, 0.868, -0.035] });
}

async function addControls({ add, group }, m) {
  const ground = -0.0179;
  const stop = group({ at: [-0.1, POCKET.y, ground], turn: [Math.PI / 2, 0, 0] });
  add(turned([[0.0188, 0], [0.0188, 0.0022], [0.0178, 0.003], [0, 0.003]], { segments: 30 }), m.yellow, { parent: stop });
  add(turned([[0.0125, 0.003], [0.0125, 0.011], [0.0145, 0.0125], [0.0152, 0.0145], [0.0152, 0.0255], [0.014, 0.0282], [0.0112, 0.0292], [0.0103, 0.0283], [0, 0.0278]], { segments: 30 }), m.red, { parent: stop, name: 'stop' });
  const arrows = await ink(
    [0, 120, 240].map((turn) => `<g transform="rotate(${turn} 64 64)"><path d="M64 20 A44 44 0 0 1 100 39" fill="none" stroke="#000" stroke-width="7"/><path d="M110 52 L92 46 L107 32 Z"/></g>`).join(''),
    128, 128, '#f4dada',
  );
  add(sheet(0.021, 0.021), arrows, { at: [0, 0.0285, 0], turn: [-Math.PI / 2, 0, 0], parent: stop });

  const button = group({ at: [-0.0255, POCKET.y, ground], turn: [Math.PI / 2, 0, 0] });
  add(turned([[0.0142, 0], [0.0142, 0.0028], [0.0132, 0.0042], [0.0105, 0.0044], [0.0098, 0.0034]], { segments: 30 }), m.polished, { parent: button });
  add(cylinder(0.0099, 0.0068, { segments: 26, chamfer: 0.0008 }), m.blue, { parent: button });
  const power = await ink(
    '<g fill="none" stroke="#000" stroke-width="11" stroke-linecap="round"><path d="M44 42 A32 32 0 1 0 84 42"/><path d="M64 22 V60"/></g>',
    128, 128, '#dff3ff', { emissive: '#9fd4ff', emissiveIntensity: 0.9 },
  );
  add(sheet(0.0135, 0.0135), power, { at: [0, 0.0036, 0], turn: [-Math.PI / 2, 0, 0], parent: button });

  const letters = await ink(
    '<text x="256" y="76" text-anchor="middle" textLength="496" lengthAdjust="spacingAndGlyphs" font-family="Felix Titling, Times New Roman" font-size="92" fill="#000">PICOEVO</text>',
    512, 96, '#26282c',
  );
  const letterSheet = sheet(0.1465, 0.0275, 2, 8);
  const { position } = letterSheet.attributes;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) + 0.7235;
    position.setXYZ(i, position.getX(i) + 0.0775, y, recede(y) - 0.0094);
  }
  letterSheet.computeVertexNormals();
  add(letterSheet, letters);
}

// --- The arm -----------------------------------------------------------------------------------------

/** A quarter bend from straight down (0, -1) to the side (`side` is 1 or -1) at the origin's height. */
function bend(radius, turnRadius, side) {
  const geometry = new THREE.TorusGeometry(turnRadius, radius, 18, 9, Math.PI / 2);
  // The torus starts on +x and ends on +y. Moved so that its ends meet the two pipes.
  return place(geometry, { at: [-turnRadius, -turnRadius, 0], scale: [1, 1, 1] }) && (side === 1 ? place(geometry, { scale: [-1, 1, 1] }) : geometry);
}

const pipe = (radius, length, options) => place(cylinder(radius, length, { segments: 24, chamfer: 0.0008, ...options }), { turn: [0, 0, Math.PI / 2] });

/** A black rubber clamp around a tube. */
const clamp = (radius) =>
  turned([[radius - 0.008, -0.006], [radius - 0.0018, -0.006], [radius - 0.0004, -0.0042], [radius, 0], [radius - 0.0004, 0.0042], [radius - 0.0018, 0.006], [radius - 0.008, 0.006]], { segments: 30, crease: 0.8 });

/**
 * The gold sleeve, with the two long windows of the front photo. `radiusAt` gives its shape along y, and
 * the windows open towards -x.
 */
function sleeve(profile, windows, halfWidth) {
  const radiusAt = (y) => {
    const i = Math.max(1, profile.findIndex(([, height]) => height >= y));
    const [[r0, y0], [r1, y1]] = [profile[i - 1], profile[i]];
    return y1 === y0 ? r1 : lerp(r0, r1, (y - y0) / (y1 - y0));
  };
  const slim = Math.min(...profile.map(([r]) => r));
  const reach = halfWidth / slim;
  const at = (angle, y, r = radiusAt(y)) => [-Math.cos(angle) * r, y, Math.sin(angle) * r];
  const levels = profile.map(([, y]) => y);
  const wall = [];
  for (let i = 0; i <= 22; i++) {
    const angle = lerp(reach, Math.PI * 2 - reach, i / 22);
    wall.push(levels.map((y) => at(angle, y)));
  }
  const parts = [skin(wall, { flip: true })];
  const lining = [];
  const cut = (angle) => Math.sqrt(Math.max(0, halfWidth ** 2 - (angle * slim) ** 2));
  const spans = [[levels[0], windows[0][0], 1], ...windows.slice(1).map(([from], i) => [windows[i][1], from, 0]), [windows.at(-1)[1], levels.at(-1), -1]];
  for (const [from, to, end] of spans) {
    const columns = [];
    for (let i = 0; i <= 10; i++) {
      const angle = lerp(-reach, reach, i / 10);
      const low = end === -1 || end === 0 ? from - halfWidth + cut(angle) : from;
      const high = end === 1 || end === 0 ? to + halfWidth - cut(angle) : to;
      const inside = levels.filter((y) => y > from + 0.0005 && y < to - 0.0005);
      columns.push([low, ...inside, high].map((y) => at(angle, y)));
    }
    parts.push(skin(columns, { flip: true }));
  }
  // The thickness of the sleeve around each window.
  for (const [from, to] of windows) {
    const edge = [];
    for (let i = 0; i <= 10; i++) edge.push([lerp(-reach, reach, i / 10), null, from]);
    for (let i = 0; i <= 10; i++) edge.push([lerp(reach, -reach, i / 10), null, to]);
    const points = edge.map(([angle, , y]) => [angle, y === from ? from + halfWidth - cut(angle) : to - halfWidth + cut(angle)]);
    lining.push(skin([points.map(([a, y]) => at(a, y)), points.map(([a, y]) => at(a, y, slim - 0.0028))], { closed: true, flip: true }));
  }
  return { shell: parts, lining };
}

/** Spun metal: light and dark rays from the middle. */
async function spun() {
  const rays = [];
  const steps = 72;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const b = ((i + 1.2) / steps) * Math.PI * 2;
    // Two bright fans across, two dark ones between them, with a little unevenness.
    const shine = 0.5 + 0.5 * Math.cos(2 * (a - 0.9));
    const value = Math.round(168 + 84 * shine ** 1.6 + 5 * Math.sin(i * 2.7));
    rays.push(`<path d="M64 64 L${64 + 100 * Math.cos(a)} ${64 + 100 * Math.sin(a)} L${64 + 100 * Math.cos(b)} ${64 + 100 * Math.sin(b)} Z" fill="rgb(${value},${value},${value + 4})"/>`);
  }
  const map = await paint(`<rect width="128" height="128" fill="#aaa"/>${rays.join('')}`, 128);
  return new THREE.MeshStandardMaterial({ color: '#ffffff', map, metalness: 0.3, roughness: 0.4 });
}

/** Everything that holds the arm: the post, the shoulder joint and the counterweight. x is across, z to the viewer. */
async function addPost({ add, group }, m, arm) {
  const parent = arm;
  add(turned([[0.039, 0.914], [0.039, 0.92], [0.0378, 0.9215], [0.0345, 0.9225], [0.034, 0.925], [0.034, 1.052], [0.0334, 1.0526], [0.0334, 1.0534], [0.034, 1.054], [0.0318, 1.0765], [0.0312, 1.0775]], { segments: 36 }), m.aluminium, { parent });
  add(turned([[0.029, 1.0775], [0.0322, 1.0775], [0.033, 1.0785], [0.033, 1.0925], [0.032, 1.0937], [0.025, 1.0937]], { segments: 36 }), m.polished, { parent });
  add(box(0.008, 0.0125, 0.014, 0.002, 1), m.satin, { at: [0.0335, 1.086, 0.006], parent });
  add(turned([[0.0252, 1.093], [0.0248, 1.1], [0.0248, 1.124]], { segments: 32 }), m.aluminium, { parent });

  // The shoulder joint lies across. Its front end is the disc with a line through the middle.
  const joint = { at: [0, SHOULDER, 0], turn: [Math.PI / 2, 0, 0], parent };
  add(turned([[0, -0.08], [0.0232, -0.08], [0.0262, -0.077], [0.0262, -0.0275], [0.0256, -0.027], [0.0256, -0.0262], [0.0262, -0.0257], [0.0262, 0.0225], [0.0252, 0.0262], [0.0235, 0.0272], [0.0208, 0.0272], [0.0203, 0.0262]], { segments: 36 }), m.aluminium, joint);
  add(turned([[0.0204, 0.026], [0.02, 0.0268], [0, 0.0268]], { segments: 32 }), m.satin, joint);
  for (const y of [-0.0009, 0.0009]) add(sheet(0.0395, 0.0005), m.dark, { at: [0, SHOULDER + y, 0.0271], parent });

  // The counterweight hangs towards the front, on a flat link from the collar.
  const centre = [-0.128, 1.018];
  const pivot = [-0.034, 1.067];
  const way = Math.atan2(pivot[1] - centre[1], pivot[0] - centre[0]);
  const reach = Math.hypot(pivot[0] - centre[0], pivot[1] - centre[1]);
  const link = group({ at: [(centre[0] + pivot[0]) / 2, (centre[1] + pivot[1]) / 2, 0.004], turn: [0, 0, way], parent });
  add(slab(roundRect(reach + 0.014, 0.027, 0.005), 0.01, { bevel: 0.0015, curve: 3 }), m.satin, { parent: link });
  add(cylinder(0.0062, 0.004, { segments: 16 }), m.dark, { at: [-0.001, 0, 0.006], turn: [Math.PI / 2, 0, 0], parent: link });
  add(cylinder(0.0034, 0.005, { segments: 6 }), m.rubber, { at: [-0.001, 0, 0.0066], turn: [Math.PI / 2, 0, 0], parent: link });
  add(box(0.03, 0.02, 0.026, 0.0035, 2), m.satin, { at: [pivot[0] + 0.002, pivot[1] + 0.002, 0.006], parent });
  add(cylinder(0.0075, 0.006, { segments: 6 }), m.polished, { at: [pivot[0] - 0.003, pivot[1] + 0.003, 0.021], turn: [Math.PI / 2, 0, 0], parent });
  add(tube([[-0.04, 1.073, -0.006], [-0.037, 1.088, -0.014], [-0.031, 1.105, -0.022], [-0.022, 1.12, -0.03]], 0.0055, { segments: 10, radial: 10 }), m.black, { parent });
  add(tube([[-0.041, 1.07, 0.006], [-0.036, 1.08, 0.006], [-0.029, 1.0935, 0.006]], 0.0024, { segments: 6, radial: 8 }), m.polished, { parent });

  const drum = { at: [centre[0], centre[1], -0.02], turn: [Math.PI / 2, 0, 0], parent };
  add(turned([[0, -0.034], [0.0395, -0.034], [0.0425, -0.031], [0.0425, 0.0375], [0.042, 0.038]], { segments: 40 }), m.drum, drum);
  add(turned([[0.042, 0.0378], [0.0428, 0.0385], [0.0428, 0.0425], [0.0416, 0.044], [0.0395, 0.0444], [0.0378, 0.0436]], { segments: 40 }), m.polished, drum);
  const face = new THREE.CircleGeometry(0.0381, 40);
  add(face, await spun(), { at: [centre[0], centre[1], -0.02 + 0.0437], parent });
  add(cylinder(0.0385, 0.002, { segments: 32 }), m.aluminium, { at: [centre[0], centre[1], -0.0545], turn: [Math.PI / 2, 0, 0], parent });

  // The cable from the foot of the post into the tray.
  const plug = group({ at: [0.0385, 0.986, 0], parent });
  add(box(0.016, 0.034, 0.02, 0.004, 2), m.black, { at: [0, 0, 0], parent: plug });
  add(box(0.014, 0.016, 0.016, 0.004, 2), m.black, { at: [0.008, 0.007, 0], turn: [0, 0, 0.5], parent: plug });
  add(tube([[0.05, 0.9975, 0], [0.058, 1.0075, 0], [0.071, 1.012, 0.001], [0.084, 1.005, 0.002], [0.0915, 0.988, 0.002], [0.0935, 0.966, 0.002]], 0.0034, { segments: 24, radial: 8 }), m.rubber, { parent });
  add(turned([[0.011, 0.915], [0.011, 0.9255], [0.0095, 0.9265], [0.0095, 0.933], [0.0062, 0.936], [0.0056, 0.966], [0.0045, 0.972], [0, 0.972]], { segments: 18 }), m.black, { at: [0.0935, 0, 0.002], parent });
}

/** Lower half: the bracket on the shoulder, the gold sleeve, the silver tube inside it, and the elbow on top. */
function addGold({ add, group }, m, arm) {
  const parent = group({ turn: [0, 0, -LEAN.gold], parent: arm });
  add(box(0.036, 0.09, 0.034, 0.003, 2), m.satin, { at: [0, 0.046, 0], parent });
  const cover = outline([[-0.0208, 0.07, 0.002], [0.0208, 0.07, 0.002], [0.0208, 0.138, 0.0203], [-0.0208, 0.138, 0.0203]]);
  add(slab(cover, 0.046, { bevel: 0.0022, steps: 2, curve: 5 }), m.satin, { parent });
  for (const [x, y, r] of [[0.002, 0.119, 0.0058], [0.001, 0.0905, 0.0042]]) {
    for (const side of [1, -1]) {
      add(cylinder(r, 0.0024, { segments: 18 }), m.aluminium, { at: [x, y, side * 0.0232], turn: [Math.PI / 2, 0, 0], parent });
      add(cylinder(r * 0.5, 0.0028, { segments: 6 }), m.dark, { at: [x, y, side * 0.0232], turn: [Math.PI / 2, 0, 0], parent });
    }
  }

  const { shell: gold, lining } = sleeve(
    [[0.0185, 0.118], [0.0185, 0.157], [0.0178, 0.16], [0.0137, 0.1715], [0.0135, 0.174], [0.0135, 0.311], [0.0138, 0.313], [0.0166, 0.3235], [0.0168, 0.326], [0.0168, 0.348],
      [0.0166, 0.3505], [0.0138, 0.361], [0.0135, 0.363], [0.0135, 0.508], [0.0137, 0.51], [0.0178, 0.5195], [0.0185, 0.522], [0.0185, 0.5535], [0.0178, 0.5548], [0.014, 0.5548]],
    [[0.186, 0.3], [0.374, 0.498]],
    0.0062,
  );
  for (const part of gold) add(part, m.gold, { parent });
  for (const part of lining) add(part, m.gold, { parent });
  add(cylinder(0.0084, 0.34, { segments: 18 }), m.polished, { at: [0, 0.342, 0], parent });
  for (const y of [0.187, 0.299, 0.375, 0.497]) add(cylinder(0.0106, 0.01, { segments: 18 }), m.rubber, { at: [0, y, 0], parent });
  add(clamp(0.0222), m.black, { at: [0, 0.337, 0], parent });
  add(box(0.008, 0.011, 0.012, 0.002, 1), m.black, { at: [0.0212, 0.337, 0.004], parent });

  // The silver end above it and the elbow.
  add(turned([[0.0144, 0.55], [0.0144, 0.6245], [0.0138, 0.625], [0.0138, 0.6258], [0.0166, 0.6262], [0.0166, 0.6475], [0.016, 0.648], [0.016, 0.6486], [0.0166, 0.649]], { segments: 28 }), m.aluminium, { parent });
  add(bend(0.0166, 0.0165, -1), m.aluminium, { at: [0, 0.6655, 0], parent });
  add(pipe(0.0158, 0.05), m.aluminium, { at: [-0.0385, 0.6655, 0], parent });
  add(pipe(0.0163, 0.018), m.aluminium, { at: [-0.0265, 0.6655, 0], parent });
  add(cylinder(0.0032, 0.002, { segments: 10 }), m.dark, { at: [-0.0205, 0.6655 - 0.0085, 0.0143], turn: [Math.PI / 2 + 0.55, 0, 0], parent });
  add(cylinder(0.003, 0.004, { segments: 10 }), m.rubber, { at: [0, 0.5555, 0.0162], parent });
  // The cable that goes from the joint into the sleeve.
  add(tube([[-0.022, 0.651, 0.006], [-0.02, 0.634, 0.0125], [-0.0125, 0.605, 0.0165], [-0.004, 0.578, 0.0182], [0, 0.557, 0.0162]], 0.0026, { segments: 20, radial: 8 }), m.rubber, { parent });
  return parent;
}

/** Upper half: hangs from the joint on top, folded down next to the gold one. Its y runs up along the tube. */
function addSilver({ add, group }, m, arm) {
  const g = [Math.sin(LEAN.gold), Math.cos(LEAN.gold)];
  const along = 0.6655;
  const apart = -0.06;
  const at = [g[0] * along + g[1] * apart, g[1] * along - g[0] * apart, 0];
  const parent = group({ at, turn: [0, 0, -LEAN.silver], parent: arm });
  add(turned([[0.0152, -0.0445], [0.017, -0.044], [0.0176, -0.0268], [0.0172, -0.0262], [0.0172, -0.0254], [0.0182, -0.025], [0.0182, 0.0168], [0.0177, 0.0172], [0.0177, 0.018], [0.0184, 0.0184], [0.0184, 0.0362], [0.0172, 0.0374], [0.0092, 0.0374], [0.0092, 0.0505], [0.0084, 0.0512], [0, 0.0512]], { segments: 32 }), m.aluminium, { parent });
  add(turned([[0.0118, -0.13], [0.0118, -0.0965], [0.0141, -0.096], [0.0141, -0.044]], { segments: 28 }), m.aluminium, { parent });
  add(turned([[0.0185, -0.5035], [0.0185, -0.4655], [0.0178, -0.462], [0.0146, -0.452], [0.0143, -0.45], [0.0143, -0.4075], [0.0118, -0.407], [0.0118, -0.125]], { segments: 28 }), m.aluminium, { parent });
  add(turned([[0, -0.505], [0.0158, -0.505], [0.0172, -0.5035], [0.0186, -0.5035]], { segments: 28 }), m.satin, { parent });
  for (const y of [-0.1327, -0.4017]) {
    add(clamp(0.0195), m.black, { at: [0, y, 0], parent });
    add(box(0.008, 0.011, 0.011, 0.002, 1), m.black, { at: [0.004, y, -0.0195], parent });
  }
  // The cable runs down the far side, held by the two clamps.
  add(tube([[0.006, -0.03, -0.018], [0.0055, -0.07, -0.0195], [0.004, -0.1327, -0.0185], [0.004, -0.2, -0.0155], [0.004, -0.3, -0.0155], [0.004, -0.4017, -0.0185], [0.004, -0.44, -0.0205], [0.004, -0.474, -0.0195]], 0.003, { segments: 40, radial: 8, tension: 0.4 }), m.rubber, { parent });
  add(cylinder(0.0048, 0.01, { segments: 12 }), m.rubber, { at: [0.006, -0.026, -0.0185], parent });
  add(cylinder(0.0048, 0.01, { segments: 12 }), m.rubber, { at: [0.004, -0.476, -0.019], parent });

  // The loop from the cap over to the elbow of the gold half.
  add(turned([[0.0062, 0], [0.0062, 0.006], [0.0042, 0.02], [0, 0.021]], { segments: 14 }), m.rubber, { at: [0.0015, 0.05, 0], turn: [0, 0, -0.35], parent });
  add(tube([[0.006, 0.066, 0], [0.018, 0.082, 0.001], [0.039, 0.0905, 0.002], [0.061, 0.08, 0.002], [0.0715, 0.056, 0.001], [0.0685, 0.03, 0], [0.0625, 0.0115, 0]], 0.0031, { segments: 36, radial: 8 }), m.rubber, { parent });
  add(cylinder(0.005, 0.007, { segments: 12 }), m.rubber, { at: [0.0622, 0.0135, 0], parent });
  return { parent, at };
}

/** The handpiece, parked with its cover on, next to the bracket. Its parts are those of the close-up photo. */
function addHandpiece({ add, group }, m, arm, silver) {
  const low = -0.484;
  const across = 0.05;
  const s = [Math.sin(LEAN.silver), Math.cos(LEAN.silver)];
  const at = [silver.at[0] + s[0] * low + s[1] * across, silver.at[1] + s[1] * low - s[0] * across, 0];
  add(pipe(0.0152, 0.036), m.aluminium, { at: [0.022, low, 0], parent: silver.parent });
  add(pipe(0.0157, 0.006), m.dark, { at: [0.0195, low, 0], parent: silver.parent });
  add(cylinder(0.0028, 0.002, { segments: 10 }), m.dark, { at: [0.0265, low + 0.007, 0.0133], turn: [Math.PI / 2 - 0.45, 0, 0], parent: silver.parent });

  const parent = group({ at, turn: [0, 0, -LEAN.hand], parent: arm });
  add(bend(0.0158, 0.0155, -1), m.aluminium, { at: [0, 0, 0], parent });
  add(turned([[0.0166, -0.032], [0.0166, -0.0205], [0.0158, -0.02], [0.0158, -0.0155]], { segments: 28 }), m.aluminium, { parent });
  // The ribbed ring that locks it to the arm.
  const ribs = new THREE.Shape(Array.from({ length: 72 }, (_, i) => {
    const r = i % 4 < 2 ? 0.0192 : 0.0177;
    const a = (i / 72) * Math.PI * 2;
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  }));
  add(slab(ribs, 0.011), m.polished, { at: [0, -0.0235, 0], turn: [Math.PI / 2, 0, 0], parent });
  add(turned([[0.0174, -0.0445], [0.0178, -0.044], [0.0178, -0.0325], [0.017, -0.0318]], { segments: 30 }), m.copper, { parent });
  add(turned([[0.0174, -0.069], [0.0184, -0.0685], [0.0184, -0.0625], [0.0178, -0.062], [0.0178, -0.0443]], { segments: 30 }), m.aluminium, { parent });
  add(turned([[0.0188, -0.0785], [0.0195, -0.078], [0.0195, -0.071], [0.0186, -0.0688]], { segments: 30 }), m.copper, { parent });
  // The black cover over the nozzle end.
  const cap = [[0, -0.1765]];
  for (let i = 1; i <= 8; i++) cap.push([0.0245 * Math.sin((i / 8) * (Math.PI / 2)), -0.152 - 0.0245 * Math.cos((i / 8) * (Math.PI / 2))]);
  cap.push([0.0247, -0.1275], [0.0243, -0.127], [0.0243, -0.126], [0.0247, -0.1255], [0.0247, -0.0775], [0.0235, -0.0755], [0.0192, -0.0755]);
  add(turned(cap, { segments: 32 }), m.gloss, { parent });

  // The channel on the front, with the socket for the cable on top of it.
  const ahead = 0.0165;
  add(turned([[0.0068, -0.066], [0.0068, -0.0443]], { segments: 20 }), m.aluminium, { at: [0, 0, ahead], parent });
  add(turned([[0.0074, -0.0455], [0.0074, -0.0265], [0.0062, -0.0255], [0.0062, -0.0185], [0, -0.0185]], { segments: 20 }), m.copper, { at: [0, 0, ahead], parent });
  add(turned([[0.0048, -0.0186], [0.0048, -0.0145], [0.0054, -0.014], [0.0054, -0.006], [0.0046, -0.0055], [0.0046, -0.003]], { segments: 18 }), m.polished, { at: [0, 0, ahead], parent });
  add(turned([[0.0064, -0.0045], [0.0072, -0.003], [0.0072, 0.003], [0.0046, 0.0165], [0, 0.017]], { segments: 18 }), m.rubber, { at: [0, 0, ahead], parent });
  // A dark arched hollow at its lower end.
  const pocket = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    const half = 0.0058 * Math.sqrt(1 - t ** 2.4);
    return [-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => [k * half, -0.0645 + t * 0.0135, ahead + Math.sqrt(0.0071 ** 2 - (k * half) ** 2)]);
  });
  add(skin(pocket), m.dark, { parent });

  // Its cable comes out of the lower end of the silver tube.
  parent.updateWorldMatrix(true, false);
  silver.parent.updateWorldMatrix(true, false);
  arm.updateWorldMatrix(true, false);
  const inArm = (from, point) => arm.worldToLocal(from.localToWorld(new THREE.Vector3(...point))).toArray();
  const start = inArm(silver.parent, [0, -0.508, 0]);
  const end = inArm(parent, [0, 0.015, ahead]);
  add(tube([start, [start[0] - 0.013, start[1] - 0.012, start[2] + 0.004], [start[0] - 0.008, start[1] - 0.027, start[2] + 0.014], [start[0] + 0.012, start[1] - 0.019, start[2] + 0.03], [start[0] + 0.0265, start[1] + 0.008, start[2] + 0.031], [end[0] + 0.0005, end[1] + 0.019, end[2] + 0.009], [end[0] + 0.0055, end[1] + 0.0095, end[2] + 0.001], end], 0.0029, { segments: 40, radial: 8 }), m.rubber, { parent: arm });
  add(cylinder(0.005, 0.008, { segments: 12 }), m.rubber, { at: [0, -0.506, 0], parent: silver.parent });

  // The clip on the bracket that holds it.
  add(box(0.014, 0.02, 0.018, 0.003, 1), m.black, { at: [0.0285, -0.104, 0], parent });
  return parent;
}

// --- The machine -------------------------------------------------------------------------------------

export async function build() {
  const unit = machine('picoevo');
  const m = materials();
  addFront(unit, m);
  await addLight(unit);
  addHood(unit, m);
  addTray(unit, m);
  addSides(unit, m);
  await addGrille(unit);
  addHandles(unit, m);
  addBody(unit, m);
  addFeet(unit, m);
  await addScreen(unit, m);
  await addControls(unit, m);

  const arm = unit.group({ at: [POST[0], 0, POST[1]], turn: [0, ARM_TURN, 0] });
  await addPost(unit, m, arm);
  // From here on the arm is measured from the middle of its shoulder joint.
  const limbs = unit.group({ at: [0, SHOULDER, ARM_BACK], parent: arm });
  limbs.scale.setScalar(ARM_SCALE);
  limbs.updateWorldMatrix(true, false);
  const gold = addGold(unit, m, limbs);
  const silver = addSilver(unit, m, limbs);
  const hand = addHandpiece(unit, m, limbs, silver);

  const world = (from, point) => {
    from.updateWorldMatrix(true, false);
    return from.localToWorld(new THREE.Vector3(...point)).toArray();
  };
  return {
    ...unit,
    spots: {
      screen: [0, SCREEN.at[1], SCREEN.at[2] + 0.002],
      arm: world(gold, [0, 0.42, 0.0135]),
      handpiece: world(hand, [0, -0.11, 0.0247]),
      controls: [-0.1, POCKET.y, 0.0102],
      light: [0, SLOT.y, -0.011],
    },
  };
}
