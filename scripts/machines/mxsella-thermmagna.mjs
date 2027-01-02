/**
 * Mxsella ThermMagna: a graphite tower with a tall touch screen, two magnetic applicators (HIFEM) hanging in
 * cradles on its sides, two 448 kHz radiofrequency handles and a return plate.
 *
 * Height. The ruler is the 15.6 inch screen, whose picture is 194 x 345 mm. Positions in four pictures (front,
 * both sides, catalogue side view) were solved together with the cameras, to correct for perspective. Measured:
 *   floor to the top of the front slab                  1.088 m
 *   underside of the cream base to the top of the slab  1.006 m
 *   cream base, from arm tip to arm tip                 0.446 m wide, 0.482 m long
 *   floor to the top of the return plate's cable loop   1.15 m
 * The manual prints "Chassis size (cm): length 46.3 x width 44 x height 98". That fits the machine with its base
 * and without its castors, 1 to 4 % smaller than the screen says. If the castors were part of the 98 cm, the
 * screen would be a 14 inch one.
 */
// CONFIRM: height 1.09 m on its castors (1.15 m with the cable loop). Worked out from the screen, not printed.
// CONFIRM: the photos disagree on the left radiofrequency handle. The front photo shows two white handles with a
// rose gold face. The photo of the left side shows a black one with a silver face there. Both are built white.
import {
  box, cylinder, display, drape, machine, matte, metal, outline, paint, place, plate, roundRect, sheet, shell, smooth, THREE, tube, turned,
} from './kit.mjs';

// --- Sizes, read off the photos ------------------------------------------------------------------------

/**
 * The sizes below are on the scale of the printed 98 cm. At the end the whole machine is enlarged by this
 * much, so that the screen measures 15.6 inches.
 */
const RULER = 0.345 / 0.3364;

/** Front slab: half width, top edge, bottom edge of the grey face, where it ends above the base, corners. */
const SLAB = { half: 0.146, top: 1.061, low: 0.21, floor: 0.1455, corner: 0.036, edge: 0.0016 };
/** The grey face leans back, bends forward at `bend` and tucks under at `low`. Points are [y, z]. */
const FACE = { top: [SLAB.top, 0.123], bend: [0.412, 0.161], low: [SLAB.low, 0.222], floor: 0.182 };
const GOLD = { top: 0.0915, floor: 0.1466, depth: 0.015 };
/** The black body behind it. `seam` is where the lid with the tray starts. */
const BODY = { half: 0.142, top: 1.022, seam: 0.9615, back: -0.178, bend: 0.411, kick: [0.232, -0.2204], floor: -0.16 };
const SCREEN = { width: 0.189, height: 0.3364, y: 0.849 };
/** `top` is the underside of the base at the tips of its arms. The wheels sit a little in front of the stem. */
const CASTOR = { top: 0.08, radius: 0.0375, x: 0.192, z: 0.211, lead: 0.024 };

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.min(1, Math.max(0, t));
const slope = (from, to) => (to[1] - from[1]) / (to[0] - from[0]);
const RAD = Math.PI / 180;

/** Two straight lines through 0 that meet in a soft curve: `distance` from the bend, which is `reach` long each way. */
function soften(distance, reach, below, above) {
  if (distance >= reach) return above * distance;
  if (distance <= -reach) return below * distance;
  return above * distance - ((below - above) * (distance - reach) ** 2) / (4 * reach);
}
/** Depth of the front face at height y. */
const faceZ = (y) => FACE.bend[1] + soften(y - FACE.bend[0], 0.026, slope(FACE.low, FACE.bend), slope(FACE.bend, FACE.top));
const goldZ = (y) => lerp(GOLD.floor, GOLD.top, (y - SLAB.floor) / (SLAB.top - SLAB.floor));
/** Depth of the back panel, counted backwards. It is straight above and kicks out below, like the front. */
const backZ = (y) => -BODY.back + soften(y - BODY.bend, 0.02, slope([BODY.kick[0], -BODY.kick[1]], [BODY.bend, -BODY.back]), 0);
/** How far the upper part of the slab leans back, in radians. */
const LEAN = Math.atan(-slope(FACE.bend, FACE.top));

// --- Shapes this machine needs and the kit does not have --------------------------------------------------

/** A skin over rings of equally many points, each [x, y, z]. Rings run counterclockwise seen from the last one. */
function skin(rings, { start = false, end = false, closed = true, crease = 0.6 } = {}) {
  const positions = rings.flat(2);
  const count = rings[0].length;
  const index = [];
  for (let r = 0; r + 1 < rings.length; r++) {
    for (let i = 0; i < (closed ? count : count - 1); i++) {
      const [a, b] = [r * count + i, r * count + ((i + 1) % count)];
      index.push(a, b, a + count, b, b + count, a + count);
    }
  }
  const cap = (ring, first, flip) => {
    const middle = positions.length / 3;
    positions.push(...[0, 1, 2].map((axis) => ring.reduce((sum, point) => sum + point[axis], 0) / count));
    for (let i = 0; i < count; i++) {
      const [a, b] = [first + i, first + ((i + 1) % count)];
      index.push(middle, flip ? b : a, flip ? a : b);
    }
  };
  if (start) cap(rings[0], 0, true);
  if (end) cap(rings.at(-1), (rings.length - 1) * count, false);
  return triangles(positions, index, crease);
}

function triangles(positions, index, crease = 0.6) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  return smooth(geometry, crease);
}

/** Joins shapes of one material and smooths across the joints, up to `crease` radians. */
function join(geometries, crease = 0.6) {
  const positions = [];
  const index = [];
  for (const { attributes, index: order } of geometries) {
    const first = positions.length / 3;
    positions.push(...attributes.position.array);
    for (let i = 0; i < (order?.count ?? attributes.position.count); i++) index.push(first + (order ? order.getX(i) : i));
  }
  return triangles(positions, index, crease);
}

/** Walks a smooth line through the points in `count` equal steps. */
const walk = (points, count) =>
  new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getSpacedPoints(count).map(({ x, y }) => [x, y]);

/** The point at `at` on a smooth line through the corners: 1.5 is halfway from the second to the third. */
function pointOn(corners, at) {
  const { x, y } = new THREE.CatmullRomCurve3(corners.map(([u, v]) => new THREE.Vector3(u, v, 0))).getPoint(at / (corners.length - 1));
  return [x, y];
}

/** A closed outline, counterclockwise from the top, out of its left half listed from the top down. */
const mirrored = (half) => [...half, ...half.slice(1, -1).map(([x, y]) => [-x, y]).reverse()];

/** A closed outline moved inwards along its normals. */
function insetBy(points, distance) {
  const count = points.length;
  return points.map(([x, y], i) => {
    const [before, after] = [points[(i + count - 1) % count], points[(i + 1) % count]];
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const length = Math.hypot(dx, dy);
    return [x - (dy / length) * distance, y + (dx / length) * distance];
  });
}

/** Lays a shape drawn from above (x and z) flat, with its thickness along y. */
const flat = (shape, thickness, options) => place(plate(shape, thickness, options), { turn: [Math.PI / 2, 0, 0] });

/**
 * Half of the tower: a face with round corners whose depth follows `face(y)`, flat sides that run back to
 * `back(y)`, and a lower end that slides back by `tuck` on its way down to `floor`. Returns the face, the
 * small bevel around it and the sides, because the front has them in two colours.
 */
function casing({ half, top, low, floor, tuck, corner, lowCorner = corner, edge, face, back }) {
  const arc = 9;
  const right = [];
  for (let i = 0; i <= arc; i++) {
    const a = (i / arc) * (Math.PI / 2);
    right.push([half - lowCorner + Math.sin(a) * lowCorner, low + lowCorner - Math.cos(a) * lowCorner]);
  }
  const rows = 34;
  for (let i = 1; i < rows; i++) right.push([half, lerp(low + lowCorner, top - corner, i / rows)]);
  for (let i = 0; i <= arc; i++) {
    const a = (i / arc) * (Math.PI / 2);
    right.push([half - corner + Math.cos(a) * corner, top - corner + Math.sin(a) * corner]);
  }

  // The face is a grid from left to right, a hair smaller than the outline to leave room for the bevel.
  const middle = (low + top) / 2;
  const inset = ([x, y]) => [x - Math.sign(x) * edge, y + (edge * (middle - y)) / (middle - low)];
  const columns = 8;
  const front = skin(
    right.map(inset).map(([x, y]) => Array.from({ length: columns + 1 }, (_, c) => [lerp(-x, x, c / columns), y, face(y)])),
    { closed: false },
  );
  const loop = [...right, ...right.map(([x, y]) => [-x, y]).reverse()];
  const bevel = skin([loop.map(([x, y]) => [x, y, face(y) - edge]), loop.map(inset).map(([x, y]) => [x, y, face(y)])], { crease: 0.5 });

  // The sides. Below `turn` they slide down along the tuck instead of straight back.
  const turn = low + lowCorner;
  const slide = ([x, y]) => [x, floor, face(y) - edge - (tuck * (y - floor)) / (low - floor)];
  const sides = (points, rear) => skin([points.map(rear), points.map(([x, y]) => [x, y, face(y) - edge])], { closed: false, crease: 0.5 });
  const lowRight = right.slice(0, arc + 1);
  const lowLoop = [...lowRight.map(([x, y]) => [-x, y]).reverse(), ...lowRight];
  const upper = loop.slice(arc, loop.length - arc);
  const wedge = (x) => {
    const corners = [[x, turn, face(turn) - edge], slide([x, turn]), [x, floor, back(floor)], [x, turn, back(turn)]];
    return triangles(corners.flat(), x > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
  };
  const under = skin([lowLoop.map(([x]) => [x, floor, back(floor)]), lowLoop.map(slide)], { closed: false });
  const side = join([sides(upper, ([x, y]) => [x, y, back(y)]), sides(lowLoop, slide), wedge(half), wedge(-half), under]);
  return { front, bevel, side };
}

// --- The machine ------------------------------------------------------------------------------------------

export async function build() {
  const m = machine('mxsella-thermmagna');
  const materials = {
    graphite: shell('#76777c', { roughness: 0.44, metalness: 0.25, coat: 0.15, coatRoughness: 0.45 }),
    bezel: shell('#393a3d', { roughness: 0.5, coat: 0.2 }),
    black: shell('#4c4b4b', { roughness: 0.55, coat: 0.18, coatRoughness: 0.4 }),
    // More shine than this, and the sides of the applicators turn bright blue in the light of the site.
    gloss: shell('#2a2a2b', { roughness: 0.52, coat: 0.12, coatRoughness: 0.3 }),
    soft: matte('#3d3e42', 0.5),
    bracket: matte('#35373b', 0.5),
    hole: matte('#08090b', 0.9),
    gold: shell('#f0d5ab', { roughness: 0.45, metalness: 0.08, coat: 0.2 }),
    cream: shell('#e0c8a3', { roughness: 0.46, metalness: 0.08, coat: 0.12 }),
    white: shell('#e4e3e1', { roughness: 0.32, coat: 0.5 }),
    pale: matte('#cfd0d1', 0.5),
    copper: shell('#f8c8b2', { roughness: 0.28, metalness: 0.12, coat: 0.6, coatRoughness: 0.12 }),
    chrome: metal('#a3a5a8', 0.34),
    rubber: shell('#35373a', { roughness: 0.48, coat: 0.25, coatRoughness: 0.4 }),
    tyre: matte('#232528', 0.55),
    letters: matte('#dcdddf', 0.5),
  };

  tower(m, materials);
  await screen(m, materials);
  lettering(m, materials);
  base(m, materials);
  grilles(m, materials);
  sockets(m, materials);

  // The left applicator hangs 3 cm higher. The right one makes room for the return plate.
  applicator(m, materials, { side: 1, y: 0.5465 });
  applicator(m, materials, { side: -1, y: 0.5765 });
  for (const side of [1, -1]) handle(m, materials, side);
  returnPlate(m, materials);

  m.root.scale.setScalar(RULER);
  const spots = {
    screen: [0, SCREEN.y, faceZ(SCREEN.y) + 0.0016],
    'magnetic-applicator': [0.235, 0.5, -0.095],
    'radiofrequency-handle': [0.2028, 0.872, 0.052],
    plate: [0.163, 0.8, -0.068],
    wheels: [CASTOR.x + 0.0263, CASTOR.radius, CASTOR.z + CASTOR.lead],
  };
  return { ...m, spots: Object.fromEntries(Object.entries(spots).map(([name, at]) => [name, at.map((value) => value * RULER)])) };
}

/** Front slab, gold edge line, black body, and the lid with its open tray. */
function tower({ add }, { graphite, black, gold, bracket, hole, chrome }) {
  const front = casing({ ...SLAB, tuck: FACE.low[1] - FACE.floor, face: faceZ, back: (y) => goldZ(y) - 0.002 });
  add(front.front, graphite, { name: 'front' });
  add(front.bevel, graphite);
  add(front.side, black, { name: 'body' });

  const line = casing({
    half: SLAB.half + 0.0004, top: SLAB.top + 0.0004, low: SLAB.floor, floor: SLAB.floor - 0.0001, tuck: 0, corner: SLAB.corner, lowCorner: 0.001, edge: 0.0008,
    face: goldZ, back: (y) => goldZ(y) - GOLD.depth,
  });
  add(line.side, gold, { name: 'gold-line' });
  add(line.bevel, gold);
  // Closes the slab behind, where it stands taller than the body.
  const halfAt = (y) => SLAB.half - SLAB.corner + Math.sqrt(SLAB.corner ** 2 - Math.max(0, y - SLAB.top + SLAB.corner) ** 2);
  const levels = [SLAB.floor, 1.025, 1.035, 1.045, 1.053, 1.0585, SLAB.top];
  add(skin(levels.map((y) => [1, -1].map((side) => [side * halfAt(y), y, goldZ(y) - GOLD.depth])), { closed: false }), black);

  // The rear half is built facing forwards and then mirrored.
  const rear = casing({
    half: BODY.half, top: BODY.seam, low: BODY.kick[0], floor: SLAB.floor, tuck: BODY.floor - BODY.kick[1], corner: 0.0015, lowCorner: 0.034, edge: 0.002,
    face: backZ, back: (y) => GOLD.depth - 0.004 - goldZ(y),
  });
  for (const part of [rear.front, rear.bevel, rear.side]) add(place(part, { scale: [1, 1, -1] }), black);

  // The lid: two rounded rails, a low wall at the back and a bar to push the machine with.
  const [inner, round] = [0.104, 0.036];
  const [from, to] = [goldZ(1) - 0.006, BODY.back];
  const middle = (from + to) / 2;
  const rail = new THREE.Shape().moveTo(inner, BODY.seam + 0.0012).lineTo(BODY.half, BODY.seam + 0.0012).lineTo(BODY.half, BODY.top - round);
  rail.absarc(BODY.half - round, BODY.top - round, round, 0, Math.PI / 2, false).lineTo(inner, BODY.top).closePath();
  const railShape = plate(rail, from - to, { bevel: 0.0012, curve: 12 });
  for (const turn of [0, Math.PI]) add(railShape, black, { at: [0, 0, middle], turn: [0, turn, 0] });
  add(box(inner * 2 + 0.004, 0.026, 0.012, 0.002), black, { at: [0, BODY.seam + 0.0142, to + 0.0075] });
  add(cylinder(0.0075, inner * 2 + 0.004, { segments: 16 }), bracket, { at: [0, 1.007, to + 0.011], turn: [0, 0, Math.PI / 2] });
  add(box(inner * 2 + 0.004, 0.004, from - to - 0.01, 0.001, 1), bracket, { at: [0, BODY.seam + 0.003, middle] });
  // The dark joint under the lid.
  add(box(BODY.half * 2 - 0.002, 0.0026, from - to - 0.003, 0.0008, 1), hole, { at: [0, BODY.seam, middle + 0.0005] });

  // Spare faces for the handles stand in the tray on short pins. Only the catalogue shows them, from above.
  const spare = turned([[0, 0], [0.006, 0], [0.006, 0.014], [0.011, 0.018], [0.026, 0.0195], [0.027, 0.0215], [0.0255, 0.023], [0, 0.0235]], { segments: 28 });
  for (const x of [-0.052, 0.052]) for (const z of [0.022, -0.066]) add(spare, chrome, { at: [x, BODY.seam + 0.005, z] });
}

/** The touch screen, sunk into its dark bezel. Both follow the lean of the slab. */
async function screen({ add, group }, { bezel, hole }) {
  const parent = group({ at: [0, SCREEN.y, faceZ(SCREEN.y)], turn: [-LEAN, 0, 0] });
  const [width, height] = [0.2437, 0.3808];
  const ring = roundRect(width, height, 0.007);
  ring.holes.push(roundRect(SCREEN.width, SCREEN.height, 0.0015, THREE.Path));
  add(plate(roundRect(width + 0.0014, height + 0.0014, 0.008), 0.0014, { curve: 6 }), hole, { at: [0, -0.0004, 0], parent });
  add(plate(ring, 0.003, { bevel: 0.0003, steps: 1, curve: 6 }), bezel, { at: [0, -0.0004, 0.0002], parent });
  const page = await picture();
  // Blends the pixels. Without this the small words break up when the machine is seen from a distance.
  Object.assign(page, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter });
  add(sheet(SCREEN.width, SCREEN.height, 8, 8), display(page, 1), { at: [0, 0, 0.0012], parent, name: 'screen' });
}

/** The treatment page as on the photos, without any readings. 576 x 1024 is the 9:16 of the real screen. */
function picture() {
  const orange = '#f0600f';
  const text = (x, y, size, words, { anchor = 'middle', weight = 400 } = {}) =>
    `<text x="${x}" y="${y}" font-family="Segoe UI, Arial" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="#f4f4f4">${words}</text>`;
  const dial = (x, name) => `
    <g transform="translate(${x - 75} 92)" fill="none" stroke="#f2f2f2" stroke-width="3">
      <path d="M-5 20 V4 a5 5 0 0 1 10 0 V20 a9 9 0 1 1 -10 0"/><circle cx="0" cy="27" r="2.5" fill="#f2f2f2"/><path d="M50 46 H138" stroke="#4a4a4a" stroke-width="2"/></g>
    ${text(x - 60, 112, 19, '°C', { anchor: 'start' })}
    <circle cx="${x}" cy="270" r="116" fill="none" stroke="${orange}" stroke-width="12" opacity="0.28"/>
    <circle cx="${x}" cy="270" r="116" fill="none" stroke="${orange}" stroke-width="5"/>
    <circle cx="${x}" cy="270" r="88" fill="url(#glow)" stroke="${orange}" stroke-width="9"/>
    <path d="M${x} 217 c22 0 36 13 36 33 c0 22 -14 38 -18 58 c-2 10 -9 14 -18 14 s-16 -4 -18 -14 c-4 -20 -18 -36 -18 -58 c0 -20 14 -33 36 -33z" fill="#e4e4e4"/>
    <path d="M${x - 24} 232 q24 -14 48 0" fill="none" stroke="#6a6a6a" stroke-width="4" stroke-dasharray="7 4"/>
    <path d="M${x - 6} 240 h12 v42 q9 6 7 18 q-3 14 -13 14 t-13 -14 q-2 -12 7 -18z" fill="#f8f8f8" stroke="#8a8a8a" stroke-width="2.5"/>
    ${text(x, 441, 42, name, { weight: 700 })}`;
  const arrow = (x, y, way) => `<rect x="${x}" y="${y}" width="64" height="63" rx="5" fill="#a5410d"/>
    <path d="M${x + 32 - way * 8} ${y + 15} l${way * 16} 16.5 l${-way * 16} 16.5" fill="none" stroke="#fff" stroke-width="4"/>`;
  const row = (y, name) => `
    ${text(288, y - 14, 36, name)}
    <rect x="104" y="${y}" width="370" height="63" rx="5" fill="#242424" stroke="#a84410" stroke-width="2"/>${arrow(104, y, -1)}${arrow(410, y, 1)}`;
  const button = (x, name) => `
    <circle cx="${x}" cy="904" r="57" fill="#1c0a02" stroke="#f3e5dc" stroke-width="4"/>
    <circle cx="${x}" cy="904" r="40" fill="#6e2807" stroke="${orange}" stroke-width="3"/>
    ${text(x, 913, 25, name, { weight: 600 })}`;
  return paint(
    `<defs>
      <radialGradient id="glow"><stop offset="0.35" stop-color="#b44a0c"/><stop offset="1" stop-color="#160601"/></radialGradient>
      <linearGradient id="line"><stop offset="0" stop-color="${orange}" stop-opacity="0.1"/><stop offset="0.5" stop-color="${orange}"/><stop offset="1" stop-color="${orange}" stop-opacity="0.1"/></linearGradient>
    </defs>
    <rect width="576" height="1024" fill="#020202"/>
    ${text(32, 60, 34, 'back', { anchor: 'start' })}
    <path d="M478 30 h24 a13 13 0 0 1 0 27 h-16 M488 20 l-12 10 l12 10" fill="none" stroke="#fff" stroke-width="6"/>
    <rect x="16" y="81" width="544" height="4" fill="url(#line)"/>
    <path d="M24 130 V900 M552 130 V900" stroke="#7a2f08" stroke-width="2.5"/>
    ${dial(154, 'BT1')}${dial(424, 'BT2')}
    ${row(511, 'Time regulation')}${row(632, 'BT1 Energy regulation')}${row(753, 'BT2 Energy regulation')}
    ${button(176, 'START')}${button(400, 'END')}`,
    576,
    1024,
  );
}

/**
 * MXSELLA, read from top to bottom. The strokes are traced from the front photo, in a picture of the lettering
 * 1,063 units long, which is 148 mm on the machine. Real shapes stay sharp where a small picture would blur.
 */
function lettering({ add, group }, { letters }) {
  // Half a circle from left to right, hanging down (1) or standing up (-1).
  const bow = (x, y, radius, way) => Array.from({ length: 11 }, (_, i) => [x - Math.cos((i / 10) * Math.PI) * radius, y + way * Math.sin((i / 10) * Math.PI) * radius]);
  const strokes = [
    [[107, 102], [276, 151], [129, 206], [276, 259], [107, 310]],
    // The long arm of the X runs on into the S.
    [[275, 346], [109, 480], ...bow(149.5, 606, 40.5, 1), ...bow(232.5, 566, 42.5, -1), [275, 626]],
    [[107, 346], [178, 401]],
    [[206, 427], [275, 481]],
    [[109, 778], [109, 680], [275, 680], [275, 778]],
    [[192, 710], [192, 752]],
    [[109, 882], [109, 813], [276, 813]],
    [[109, 986], [109, 917], [276, 917]],
    [[107, 1022], [276, 1085], [107, 1156]],
    [[158, 1046], [158, 1092]],
  ];
  const [scale, thick, y] = [0.148 / 1063, 10, 0.502];
  const parent = group({ at: [0.0995, y, faceZ(y) + 0.0009], turn: [-LEAN, 0, 0] });
  for (const stroke of strokes) {
    for (let i = 0; i + 1 < stroke.length; i++) {
      const [[x1, y1], [x2, y2]] = [stroke[i], stroke[i + 1]];
      const length = Math.hypot(x2 - x1, y2 - y1);
      if (length < 1) continue;
      add(new THREE.ShapeGeometry(roundRect((length + thick) * scale, thick * scale, (thick * scale) / 2), 3), letters, {
        at: [((x1 + x2) / 2 - 191.5) * scale, (629 - (y1 + y2) / 2) * scale, 0], turn: [0, 0, -Math.atan2(y2 - y1, x2 - x1)], parent, name: 'lettering',
      });
    }
  }
}

/** The cream star. Its four arms get thinner and drop towards the castors. */
function base({ add, group }, { cream, tyre, pale, gloss, white }) {
  const [top, bottom] = [SLAB.floor + 0.0005, 0.101];
  const thickness = top - bottom;
  const middle = outline([[0.08, 0.15], [-0.08, 0.15], [-0.112, 0.105], [-0.112, -0.105], [-0.08, -0.15], [0.08, -0.15], [0.112, -0.105], [0.112, 0.105]], 0.002);
  add(flat(middle, thickness, { bevel: 0.0015 }), cream, { at: [0, (top + bottom) / 2, 0], name: 'base' });

  const arm = flat(outline([[0.04, 0.085], [0.112, 0.105, 0.002], [0.2265, 0.2105, 0.026], [0.1915, 0.2455, 0.026], [0.08, 0.15, 0.002]]), thickness, { bevel: 0.002, curve: 10 });
  const points = arm.attributes.position;
  for (let i = 0; i < points.count; i++) {
    // 0 where the arm leaves the middle, 1 at its tip.
    const out = (Math.abs(points.getX(i)) + Math.abs(points.getZ(i)) - 0.225) / 0.175;
    points.setY(i, lerp(lerp(bottom, CASTOR.top, out), lerp(top, 0.117, out), points.getY(i) / thickness + 0.5));
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      add(smooth(place(arm.clone(), { scale: [x, 1, z] }), 0.6), cream);
      castor({ add, group }, { tyre, pale, gloss, white }, [x * CASTOR.x, z * CASTOR.z]);
    }
  }
}

/** Two wheels with white discs, a white cover between them and a brake lever in front. */
function castor({ add, group }, { tyre, pale, gloss, white }, [x, z]) {
  const { radius: r, lead } = CASTOR;
  const parent = group({ at: [x, 0, z] });
  for (const side of [-1, 1]) {
    const at = { at: [side * 0.0185, r, lead], turn: [0, 0, -side * (Math.PI / 2)], parent };
    add(turned([[0, -0.008], [r * 0.9, -0.008], [r, -0.005], [r, 0.0045], [r * 0.93, 0.008], [r * 0.8, 0.0085], [r * 0.79, 0.006]], { segments: 30 }), tyre, { ...at, name: 'wheels' });
    add(turned([[r * 0.795, 0.0055], [r * 0.78, 0.0076], [r * 0.34, 0.0084], [r * 0.31, 0.0074], [0, 0.0078]], { segments: 30 }), pale, at);
  }
  add(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.0195, 24, 1, false, -0.35, Math.PI * 1.05), white, { at: [0, r, lead], turn: [0, 0, Math.PI / 2], parent });
  add(cylinder(0.0105, 0.03, { segments: 18 }), white, { at: [0, CASTOR.top - 0.014, 0], parent });
  add(box(0.019, 0.036, 0.016, 0.005), gloss, { at: [0, r * 1.04, lead + r * 0.88], parent });
  add(box(0.034, 0.0045, 0.014, 0.002), gloss, { at: [0, r * 0.86, lead + r * 1.06], turn: [0.25, 0, 0], parent });
}

/** Punched holes in the black sides: small dots around a middle of diamonds that grow towards its centre. */
function grilles({ add }, { hole }) {
  const punch = ({ z: [z0, z1], y: [y0, y1], middle, reach, side }) => {
    const positions = [];
    const index = [];
    const cut = (y, z, size, corners) => {
      const first = positions.length / 3;
      for (let i = 0; i < corners; i++) {
        const a = (i / corners) * Math.PI * 2;
        positions.push(side * (BODY.half + 0.0008), y + Math.sin(a) * size, z - side * Math.cos(a) * size);
      }
      for (let i = 1; i + 1 < corners; i++) index.push(first, first + i, first + i + 1);
    };
    const field = (pitchZ, pitchY, draw) => {
      for (let row = 0; row <= Math.round((y1 - y0) / pitchY); row++) {
        const y = y0 + row * pitchY;
        for (let z = z0 + (row % 2 ? pitchZ / 2 : 0); z <= z1 + 1e-6; z += pitchZ) draw(y, z, Math.hypot(z - middle[0], y - middle[1]) / reach);
      }
    };
    field(0.00745, 0.0058, (y, z, away) => away > 1.05 && cut(y, z, 0.00135, 6));
    field(0.0152, 0.0076, (y, z, away) => away <= 1 && cut(y, z, lerp(0.0054, 0.0021, away ** 1.4), 4));
    add(triangles(positions, index), hole);
  };
  for (const side of [-1, 1]) punch({ z: [-0.142, 0.083], y: [0.167, 0.312], middle: [-0.03, 0.24], reach: 0.062, side });
  // The right side has a second field behind the return plate and the applicator.
  punch({ z: [-0.136, 0.036], y: [0.533, 0.757], middle: [-0.05, 0.645], reach: 0.085, side: 1 });
}

// --- Magnetic applicators ---------------------------------------------------------------------------------

/** Left half of an applicator's outline from its top down, [across, up], measured in the catalogue's side view. */
const SHELL_HALF = walk([
  ...Array.from({ length: 9 }, (_, i) => [-Math.sin(i * 11 * RAD) * 0.0865, 0.046 + Math.cos(i * 11 * RAD) * 0.0865]),
  [-0.0855, 0.032], [-0.0797, 0.014], [-0.0665, -0.025], [-0.052, -0.067], [-0.0405, -0.096], [-0.0295, -0.117], [-0.0165, -0.128], [0, -0.1315],
], 34);
const DOME = 0.037;
/** The straight rim of the shell is low at the top and high near the hose, where its side vents are. */
const rimAt = (v) => lerp(0.029, 0.014, clamp((v + 0.07) / 0.1));

/** One applicator with its cradle and hose. It is built lying on its back: x across, y up, z away from the wall. */
function applicator({ add, group }, { white, gloss, soft, hole, bracket, rubber }, { side, y }) {
  const [wall, z] = [0.148, -0.095];
  const parent = group({ at: [side * wall, y, z], turn: [0, side * (Math.PI / 2), 0] });
  const bare = (geometry) => new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));

  // The white shell.
  const egg = mirrored(SHELL_HALF);
  const raised = (points, up) => points.map(([u, v], i) => [u, v, lerp(rimAt(egg[i][1]), DOME, up)]);
  const shrunk = (amount) => insetBy(egg, 0.02).map(([u, v]) => [u * amount, 0.01 + (v - 0.01) * amount]);
  const shellShape = skin(
    [
      insetBy(egg, 0.002).map(([u, v]) => [u, v, 0]),
      egg.map(([u, v]) => [u, v, 0.002]),
      raised(egg, 0),
      raised(insetBy(egg, 0.0012), 0.08),
      raised(insetBy(egg, 0.006), 0.34),
      raised(insetBy(egg, 0.012), 0.58),
      raised(insetBy(egg, 0.02), 0.78),
      raised(shrunk(0.82), 0.92),
      raised(shrunk(0.5), 1),
    ],
    { start: true, end: true, crease: 0.55 },
  );
  add(shellShape, white, { parent, name: 'applicator' });

  // The raised hood at the top, a fan around the middle of the round end.
  const fan = (degrees, radius, w) => [Math.sin(degrees * RAD) * radius, 0.046 + Math.cos(degrees * RAD) * radius, w];
  const rise = [[0.0868, 0.013], [0.0858, 0.0195], [0.0815, 0.0275], [0.0745, 0.0345], [0.066, 0.0395], [0.056, 0.0424], [0.0532, 0.0418], [0.0518, 0.0395]];
  const spread = (radius) => lerp(25, 32, (radius - 0.0525) / 0.034);
  // The outer edge of the hood follows the rim. Its inner edge is almost straight.
  const hoodAt = (way, [radius, w]) => {
    const [u, v] = fan(way * spread(radius), radius, w);
    return [u, lerp(v, 0.046 + radius * 0.92, 0.85 * clamp((0.0868 - radius) / 0.034) ** 1.5), w];
  };
  const across = (point) => Array.from({ length: 15 }, (_, i) => hoodAt(1 - i / 7, point));
  const cheek = (way) => {
    const edge = rise.map((point) => hoodAt(way, point));
    const foot = rise.map(([radius, w]) => hoodAt(way * 1.1, [radius - 0.0005, w - 0.011]));
    return skin(way > 0 ? [edge, foot] : [foot, edge], { closed: false });
  };
  const hoodShape = join([skin([...rise, [0.0505, 0.026]].map(across), { closed: false }), cheek(1), cheek(-1)], 1.1);
  add(hoodShape, white, { parent });

  // Curved vent slots: two fields in the hood and one beside it on each side.
  const slots = (target, width, radii, angles) => {
    for (const radius of radii) {
      for (const [from, to] of [...angles, ...angles.map(([a, b]) => [-b, -a])]) {
        const strip = skin([width / 2, -width / 2].map((offset) => Array.from({ length: 6 }, (_, i) => fan(lerp(to, from, i / 5), radius + offset, 0.08))), { closed: false });
        add(drape(strip, bare(target)), hole, { parent });
      }
    }
  };
  slots(hoodShape, 0.0023, [0.0785, 0.0725, 0.0665], [[5, 14], [16.5, 25.5]]);
  slots(shellShape, 0.0014, [0.0795, 0.0745, 0.0695], [[42, 56], [58.5, 72]]);
  // Rows of small slots low on the rim.
  const rim = walk(SHELL_HALF.filter(([, v]) => v < -0.04 && v > -0.12), 60);
  for (let row = 0; row < 7; row++) {
    const from = Math.round(3 + row * 7.6 + (row > 3 ? 2.5 : 0));
    for (const w of [0.0115, 0.0165, 0.0215]) {
      const corners = [[rim[from], -1], [rim[from + 6], -1], [rim[from + 6], 1], [rim[from], 1]].map(([[u, v], way]) => [u - 0.0007, v, w + way * 0.0009]);
      add(triangles([...corners, ...corners.map(([u, v, up]) => [-u, v, up])].flat(), [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]), hole, { parent });
    }
  }

  // The black pod: wide where it sits on the shell and tapering to the spade shape of its front. Both outlines
  // have a corner for a corner, so the sides do not twist.
  const around = (corners) => mirrored(corners.slice(1).flatMap((to, i) => [0, 1, 2].map((step) => pointOn(corners, i + step / 3))).concat([corners.at(-1)]));
  const foot = around([[0, -0.0195], [-0.033, -0.0205], [-0.0485, -0.031], [-0.0525, -0.05], [-0.0455, -0.078], [-0.035, -0.106], [-0.022, -0.1275], [0, -0.1335]]);
  const spade = around([[0, -0.0225], [-0.021, -0.025], [-0.033, -0.036], [-0.0375, -0.05], [-0.0355, -0.068], [-0.0285, -0.095], [-0.019, -0.114], [0, -0.1215]]);
  const pod = (t, w) => foot.map(([u, v], i) => [lerp(u, spade[i][0], t), lerp(v, spade[i][1], t), w]);
  add(skin([pod(0, 0.01), pod(0, 0.036), pod(1, 0.0855)], { end: true, crease: 0.5 }), gloss, { parent });
  // Front and grip are one piece. The grip stands free of the shell and hooks inwards at its end.
  const key = [[0.016, 0.1255], [0.0178, 0.1235], ...[0.119, 0.114, 0.108, 0.1, 0.09, 0.03, -0.0215].map((v) => [0.0187, v]), ...spade.slice(4, 21).map(([u, v]) => [-u * 1.01, v])];
  const grip = key.map(([half, v]) => {
    const hook = Math.max(0, v - 0.092);
    const outer = 0.087 - 12 * hook ** 2;
    const inner = 0.0725 - 9 * hook ** 2 + 110 * Math.max(0, v - 0.117) ** 2;
    const edge = Math.min(0.0024, half / 2, (outer - inner) / 3);
    const section = [[half - edge, outer], [edge - half, outer], [-half, outer - edge], [-half, inner + edge], [edge - half, inner], [half - edge, inner], [half, inner + edge], [half, outer - edge]];
    return section.map(([u, w]) => [u, v, w]);
  });
  add(skin(grip, { start: true, end: true, crease: 0.5 }), soft, { parent });

  // The cradle: a bent flat frame on each side that the narrowing shell drops into.
  const frame = outline([[-0.008, -0.037], [0.0335, -0.037, 0.006], [0.0335, 0.037, 0.006], [-0.008, 0.037]]);
  frame.holes.push(outline([[-0.004, -0.0285], [0.0255, -0.0285, 0.004], [0.0255, 0.0285, 0.004], [-0.004, 0.0285]], 0, THREE.Path));
  const cradle = place(plate(frame, 0.0035, { bevel: 0.0006, steps: 1, curve: 4 }), { turn: [0, -Math.PI / 2, 0] });
  for (const way of [-1, 1]) add(cradle, bracket, { at: [way * 0.0724, -0.011, 0], turn: [0, 0, -way * 0.31], parent });

  // The hose: a collar under the pod, down beside the base, a loop on the floor and up to the back. The loop is
  // shorter than in the photos, where it lies 25 cm further back.
  const out = wall + 0.059;
  const start = y - 0.126;
  add(cylinder(0.0138, 0.016, { segments: 20, top: 0.0128 }), gloss, { at: [side * out, start, z] });
  const plug = [PLUG.x(side), PLUG.low - 0.036, -0.279];
  const route = [
    [out, start - 0.002, z], [out + 0.002, start - 0.07, z - 0.004], [0.217, 0.24, -0.113], [0.232, 0.13, -0.14], [0.256, 0.045, -0.19], [0.286, 0.0125, -0.27],
    [0.288, 0.0115, -0.35], [0.248, 0.0115, -0.425], [0.17, 0.0125, -0.425], [0.117, 0.05, -0.37], [0.085, 0.17, -0.327], [0.068, 0.36, -0.31], [0.05, 0.53, -0.297],
  ].map(([across_, up, back]) => [side * across_, up, back]);
  add(tube([...route, [plug[0], plug[1] - 0.03, plug[2] - 0.006], plug], 0.011, { segments: 130, radial: 14 }), rubber, { name: 'hoses' });
}

/** The locking plugs of the applicator hoses. The photos only show their outline, from the side. */
const PLUG = { x: (side) => 0.02 + side * 0.033, low: 0.652, high: 0.79 };

/** Everything that plugs into the back. No photo shows the back itself, so the rest of it is plain. */
function sockets({ add }, { white, pale, bracket, gloss, hole }) {
  const { low, high } = PLUG;
  const hood = outline([[0.183, low], [0.24, low], [0.292, low + 0.003, 0.006], [0.287, high - 0.018, 0.008], [0.245, high, 0.006], [0.183, high]], 0.001);
  for (const side of [-1, 1]) {
    const x = PLUG.x(side);
    add(box(0.061, 0.155, 0.008, 0.003), pale, { at: [x, (low + high) / 2, BODY.back - 0.0035] });
    add(plate(hood, 0.052, { bevel: 0.003, steps: 2, curve: 4 }), white, { at: [x, 0, 0], turn: [0, Math.PI / 2, 0] });
    for (const way of [-1, 1]) {
      for (const up of [1, -1]) {
        add(box(0.006, 0.016, 0.044, 0.002), pale, { at: [x + way * 0.0275, (low + high) / 2 + up * 0.041, -0.212], turn: [-up * 0.5, 0, 0], name: 'plug-levers' });
      }
    }
    add(cylinder(0.0155, 0.044, { segments: 20, top: 0.019 }), white, { at: [x, low - 0.016, -0.273], turn: [0.17, 0, 0] });
    // A socket for the cable of each handle.
    add(cylinder(0.0105, 0.016, { segments: 20 }), gloss, { at: [side * 0.095, 0.884, BODY.back - 0.006], turn: [Math.PI / 2, 0, 0] });
  }
  // The return plate plugs in low on the back. Mains inlet and switch are assumed.
  add(cylinder(0.008, 0.016, { segments: 18 }), gloss, { at: [0.1, 0.25, -backZ(0.25) - 0.005], turn: [Math.PI / 2 + 0.23, 0, 0] });
  add(box(0.09, 0.05, 0.004, 0.002), bracket, { at: [0, 0.48, BODY.back - 0.001] });
  add(box(0.028, 0.022, 0.002, 0.001, 1), hole, { at: [-0.018, 0.48, BODY.back - 0.003] });
  add(box(0.018, 0.026, 0.005, 0.002), gloss, { at: [0.024, 0.48, BODY.back - 0.004] });
}

// --- Handles and return plate ---------------------------------------------------------------------------

/**
 * A radiofrequency handle: a drum-shaped head, a flared neck and a rose gold disc that points outwards, hung by
 * its head in a forked shelf. The left one is the mirror image.
 */
function handle({ add, group }, { white, copper, bracket, rubber }, side) {
  const parent = group();
  parent.scale.x = side;
  const [x, y, z] = [0.1555, 0.872, 0.052];
  const sideways = { at: [0, y, z], turn: [0, 0, -Math.PI / 2], parent };
  add(
    turned(
      [[0, 0.1455], [0.02, 0.1455], [0.0238, 0.149], [0.0238, 0.166], [0.0215, 0.1712], [0.0205, 0.1718], [0.0195, 0.174], [0.0155, 0.1795], [0.0128, 0.186], [0.0116, 0.193], [0.0122, 0.2005]],
      { segments: 32, crease: 0.7 },
    ),
    white,
    sideways,
  );
  add(turned([[0, 0.1995], [0.0245, 0.1995], [0.0257, 0.2008], [0.025, 0.2024], [0, 0.2028]], { segments: 40 }), copper, { ...sideways, name: 'handle-faces' });
  // The grip has wide chamfers, so it looks six-sided.
  const section = outline([[-0.0095, -0.012], [-0.003, -0.0165], [0.005, -0.0165], [0.0105, -0.01], [0.0105, 0.01], [0.005, 0.0165], [-0.003, 0.0165], [-0.0095, 0.012]], 0.0015);
  add(flat(section, 0.112, { bevel: 0.0015, steps: 1, curve: 2 }), white, { at: [x, 0.8, z], parent });
  add(box(0.0155, 0.017, 0.0165, 0.002), white, { at: [x, 0.7365, z], parent });
  add(cylinder(0.0062, 0.03, { segments: 16, top: 0.0068 }), white, { at: [x + 0.001, 0.716, z], turn: [0, 0, 0.06], parent });

  const [wall, tip] = [BODY.half - 0.001, 0.177];
  const fork = outline([
    [wall, z - 0.029], [tip, z - 0.029, 0.004], [tip, z - 0.017, 0.002], [wall + 0.005, z - 0.017, 0.006], [wall + 0.005, z + 0.017, 0.006], [tip, z + 0.017, 0.002],
    [tip, z + 0.029, 0.004], [wall, z + 0.029],
  ]);
  add(flat(fork, 0.0055, { bevel: 0.0006, steps: 1, curve: 4 }), bracket, { at: [0, 0.8475, 0], parent });
  add(box(0.0025, 0.05, 0.05, 0.001, 1), bracket, { at: [BODY.half + 0.001, 0.8235, z], parent });

  // The cable hangs beside the body, swings under it and climbs to a socket high on the back.
  const cable = [
    [x + 0.0017, 0.71, z], [0.16, 0.64, 0.0505], [0.161, 0.53, 0.048], [0.161, 0.4, 0.04], [0.161, 0.272, 0.018], [0.161, 0.178, -0.026], [0.161, 0.1395, -0.071],
    [0.161, 0.1335, -0.115], [0.161, 0.15, -0.168], [0.161, 0.205, -0.222], [0.161, 0.31, -0.27], [0.16, 0.44, -0.286], [0.156, 0.6, -0.284], [0.149, 0.74, -0.27],
    [0.134, 0.832, -0.246], [0.11, 0.876, -0.213], [0.095, 0.884, -0.183],
  ];
  add(tube(cable, 0.0056, { segments: 110, radial: 12 }), rubber, { parent });
}

/** The white return plate, hung through a slot in a shelf, with the thin cable that rises above the top. */
function returnPlate({ add }, { white, pale, bracket, rubber }) {
  const [x, z] = [0.158, -0.068];
  const upright = { turn: [0, Math.PI / 2, 0] };
  add(plate(roundRect(0.17, 0.277, 0.007), 0.01, { bevel: 0.0014, curve: 6 }), white, { at: [x, 0.8235, z], ...upright });
  // The moulded end of the cable and the round dip it sits in.
  add(new THREE.CircleGeometry(0.021, 20, Math.PI, Math.PI), pale, { at: [x + 0.0058, 0.9605, z], ...upright });
  add(box(0.0105, 0.042, 0.0125, 0.003), white, { at: [x, 0.976, z] });
  add(cylinder(0.0042, 0.02, { segments: 14, top: 0.0032 }), white, { at: [x, 1.005, z] });

  const shelf = outline([[BODY.half - 0.001, -0.172], [0.1745, -0.172, 0.004], [0.1745, 0.031, 0.004], [BODY.half - 0.001, 0.031]]);
  shelf.holes.push(outline([[0.1518, -0.1545], [0.1642, -0.1545], [0.1642, 0.0185], [0.1518, 0.0185]], 0.002, THREE.Path));
  add(flat(shelf, 0.006, { bevel: 0.0006, steps: 1, curve: 4 }), bracket, { at: [0, 0.945, 0] });
  add(box(0.0025, 0.045, 0.192, 0.001, 1), bracket, { at: [BODY.half + 0.001, 0.924, -0.0705] });

  const cable = [
    [x, 1.008, z], [x, 1.05, -0.069], [0.159, 1.088, -0.082], [0.16, 1.112, -0.112], [0.161, 1.1165, -0.145], [0.162, 1.1, -0.18], [0.163, 1.055, -0.206], [0.163, 0.95, -0.222],
    [0.162, 0.8, -0.231], [0.16, 0.6, -0.238], [0.153, 0.43, -0.243], [0.137, 0.32, -0.246], [0.115, 0.268, -0.238], [0.1, 0.2515, -0.219],
  ];
  add(tube(cable, 0.0026, { segments: 110, radial: 8 }), rubber);
}
