/**
 * SmoothX: diode hair removal and Nd:YAG laser in one cabinet.
 *
 * All sizes were measured from the three photos CKBS supplied. The cameras were worked out from 32 points
 * that show in more than one photo, scaled by the 15.6 inch screen (344 x 194 mm), to about 2 mm.
 */
// CONFIRM: height 1.35 m, measured from the photos. The brochure prints no size for the machine.
import { readFile } from 'node:fs/promises';
import {
  THREE, box, cylinder, light, loft, machine, matte, metal, outline, paint, place, plate,
  ribbed, roundRect, shell, sheet, smooth, tube, turned,
} from './kit.mjs';

const LOGO = new URL('../../incoming/5. PicoEvo/ppt/media/image2.png', import.meta.url);

// --- Sizes, in metres --------------------------------------------------------------------------------

/** The violet cabinet. Its front is folded: two flat flanks that meet in a round ridge. */
const CAB = { half: 0.1597, bottom: 0.1497, top: 1.043, back: -0.287, ridge: 0.0649, round: 0.05 };
const SLOPE = CAB.ridge / CAB.half;
const FOLD = Math.atan(SLOPE);
/** Where the round ridge ends and the flat flank starts. */
const FLANK = CAB.round * Math.sin(FOLD);
/** How deep the shield panel and the vent slots lie in the violet. */
const SHIELD_DEPTH = 0.0036;
const SLOT = { half: 0.0066, depth: 0.0045, from: [0.113, 0.4449], to: [0.0387, 0.3892], step: 0.0601 };
/** The dark panels on the sides, with the gap for the light strip between them. */
const SIDE = { thick: 0.0178, front: -0.0215, back: -0.2905, top: 1.0065, gap: [0.685, 0.7145] };
const BASE = { bottom: 0.1125, top: 0.1497, front: [0.245, 0.082], rear: [0.25, -0.42] };
const SCREEN = { at: [0, 1.2272, -0.023], tilt: -0.3158, width: 0.3936, height: 0.2545, active: [0.3442, 0.1936] };
/** The rod that carries each handpiece, and the knob that clamps it. */
const ROD = { x: 0.19, z: -0.23, knob: 0.952, top: 1.195 };

/** Depth of the folded front at `x`. */
function frontZ(x) {
  const side = Math.abs(x);
  if (side >= FLANK) return CAB.ridge - SLOPE * side;
  return CAB.ridge - SLOPE * FLANK - CAB.round * Math.cos(FOLD) + Math.sqrt(CAB.round ** 2 - side ** 2);
}

/** Which way the folded front faces at `x`. */
function frontNormal(x) {
  const lean = Math.abs(x) >= FLANK ? Math.sin(FOLD) * Math.sign(x) : x / CAB.round;
  return [lean, 0, Math.sqrt(1 - lean ** 2)];
}

// --- Small helpers -----------------------------------------------------------------------------------

/** A surface from triangles given as corner points. Bends over `angle` radians stay sharp. */
function faces(corners, angle = 0.6) {
  // Triangles without a surface, such as at the tip of the shield, would have no direction to face.
  const solid = [];
  for (let i = 0; i < corners.length; i += 3) {
    const [a, b, c] = corners.slice(i, i + 3).map((corner) => new THREE.Vector3(...corner));
    if (b.clone().sub(a).cross(c.clone().sub(a)).length() > 1e-10) solid.push(...corners.slice(i, i + 3));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(solid.flat(), 3));
  return smooth(geometry, angle);
}

/** Triangles between rows with the same number of points. The front is the side that sees the rows run down and the points run right. */
function between(rows, closed = false) {
  const corners = [];
  for (let r = 0; r + 1 < rows.length; r++) {
    const count = rows[r].length;
    for (let i = 0; i < (closed ? count : count - 1); i++) {
      const [a, b, c, d] = [rows[r][i], rows[r][(i + 1) % count], rows[r + 1][i], rows[r + 1][(i + 1) % count]];
      corners.push(a, c, b, b, c, d);
    }
  }
  return corners;
}

/** A `plate` whose flat faces stay flat: only the rounded edge bends the light, also where it is wide. */
function slab(shape, depth, options) {
  const geometry = plate(shape, depth, options);
  const { position, normal } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(Math.abs(position.getZ(i)) - depth / 2) < 1e-6 && Math.abs(normal.getZ(i)) > 0.5) normal.setXYZ(i, 0, 0, Math.sign(position.getZ(i)));
  }
  return geometry;
}

/** The same shape on the other side of the machine. */
const mirrored = (geometry) => place(geometry.clone(), { scale: [-1, 1, 1] });

/** Smooth scaling for a picture. The kit's pictures start out with hard pixels. */
function soft(texture, repeat = false) {
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** A flat shape that shows one part of a picture: `cell` is [left, top, right, bottom] from 0 to 1. */
function cut(geometry, [left, top, right, bottom]) {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, left + uv.getX(i) * (right - left), 1 - bottom + uv.getY(i) * (bottom - top));
  }
  return geometry;
}

// --- Pictures ----------------------------------------------------------------------------------------

/** What the display shows in the photos: a blue glow with the CKBS logo in the middle. */
async function paintScreen() {
  const logo = (await readFile(LOGO)).toString('base64');
  return soft(await paint(
    `<defs>
      <radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="540" cy="285" r="330" gradientTransform="translate(540 285) scale(1 .86) translate(-540 -285)">
        <stop offset="0" stop-color="#0b55a8"/><stop offset=".28" stop-color="#083f86"/><stop offset=".6" stop-color="#051d4a"/><stop offset="1" stop-color="#030b22"/>
      </radialGradient>
      <linearGradient id="arc" x1="0" x2="1"><stop offset="0" stop-color="#2f7fe0" stop-opacity="0"/><stop offset=".6" stop-color="#2f7fe0" stop-opacity=".55"/><stop offset="1" stop-color="#2f7fe0" stop-opacity="0"/></linearGradient>
    </defs>
    <rect width="1024" height="576" fill="#030b22"/>
    <rect width="1024" height="576" fill="url(#glow)"/>
    <path d="M150 134 C230 96 300 78 380 76" fill="none" stroke="url(#arc)" stroke-width="4"/>
    <path d="M846 150 C874 190 880 226 866 262" fill="none" stroke="#2f7fe0" stroke-opacity=".35" stroke-width="4"/>
    ${[[118, 40], [186, 96], [318, 52], [402, 28], [596, 18], [742, 62], [884, 92], [968, 176], [905, 342], [828, 452], [690, 508], [452, 520], [214, 486], [96, 402], [60, 250]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#8fc0ff" opacity="${0.35 + (i % 3) * 0.2}"/>`).join('')}
    <image x="269" y="169" width="486" height="243" xlink:href="data:image/png;base64,${logo}"/>`,
    1024, 576,
  ));
}

/** The lettering on the shield, traced from the front photo (units are photo pixels). */
async function paintLettering() {
  const words = `<g font-family="Garamond, 'Times New Roman', serif">
      <text transform="translate(25 118.5) scale(.92 1)" font-size="77">S</text>
      <text transform="translate(58.5 118.5) scale(.935 1)" font-size="47">MOOTH</text></g>`;
  return soft(await paint(
    `<defs>
      <linearGradient id="silver" x1="0" x2="1" y1="0" y2=".25"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#c9cacb"/><stop offset=".5" stop-color="#fff"/><stop offset=".7" stop-color="#fafafa"/><stop offset="1" stop-color="#b4b6b8"/></linearGradient>
      <linearGradient id="blue" gradientUnits="userSpaceOnUse" x1="28" x2="300" y1="0" y2="0"><stop offset="0" stop-color="#3f76b4"/><stop offset=".55" stop-color="#6ea4d8"/><stop offset="1" stop-color="#8fc0ea"/></linearGradient>
      <linearGradient id="deep" gradientUnits="userSpaceOnUse" x1="200" x2="250" y1="30" y2="78"><stop offset="0" stop-color="#3a6fb0"/><stop offset="1" stop-color="#84b6e4"/></linearGradient>
    </defs>
    <g transform="scale(1.5148) translate(-18 -18)">
      <path d="M197 28.5h20l35.6 38.2-12 11.6z" fill="url(#deep)"/>
      <path d="M311 28.5h37l-19 4.9-53.4 57.7 59.2 66.3h-21l-49.3-54.2-49 54.2h-186.700l175.600-9.800z" fill="url(#blue)"/>
      <g fill="#23221f" opacity=".5" transform="translate(.7 1)">${words}</g>
      <g fill="url(#silver)">${words}</g>
    </g>`,
    512, 228,
  ));
}

/** Two cream rings with their words, and the top of the stop button, in one picture of 2 x 2 fields. */
async function paintButtons() {
  const around = (word, { from, to, radius, flip = false }) =>
    [...word].map((letter, i) => {
      const angle = from + ((to - from) * i) / (word.length - 1);
      const [x, y] = [128 + Math.sin(angle) * radius, 128 - Math.cos(angle) * radius];
      const turn = (angle * 180) / Math.PI + (flip ? 180 : 0);
      return `<text transform="translate(${x} ${y}) rotate(${turn})" text-anchor="middle" y="7" font-size="22" font-weight="700" font-family="'Times New Roman', serif" fill="#4d4a3c">${letter}</text>`;
    }).join('');
  const star = (x) => `<path d="M${x} 142l2.500 9 9 2.500-9 2.500-2.500 9-2.500-9-9-2.500 9-2.500z" fill="#4d4a3c"/>`;
  const ring = (top, bottom, spread, low) =>
    `<circle cx="128" cy="128" r="127" fill="#45443f"/><circle cx="128" cy="128" r="120" fill="#f4eabf"/>
     ${around(top, { from: -spread, to: spread, radius: 101 })}${around(bottom, { from: Math.PI + low, to: Math.PI - low, radius: 101, flip: true })}${star(30)}${star(226)}`;
  const arrow = [0, 120, 240].map((turn) =>
    `<path transform="rotate(${turn} 128 128)" d="M44 96A90 90 0 0 1 112 39L110 24L150 46L117 74L114 58A71 71 0 0 0 62 103Z" fill="none" stroke="#ffe9e2" stroke-width="5"/>`).join('');
  // Turned steel: light and dark fans around the middle.
  const brushed = Array.from({ length: 48 }, (_, i) => {
    const [a, b] = [i, i + 1.1].map((k) => (k / 48) * Math.PI * 2);
    const tone = Math.round(188 + 52 * Math.cos(a * 4 + 0.6) + 12 * Math.cos(a * 11));
    return `<path d="M128 128L${128 + Math.cos(a) * 190} ${128 + Math.sin(a) * 190}L${128 + Math.cos(b) * 190} ${128 + Math.sin(b) * 190}Z" fill="rgb(${tone - 6} ${tone - 2} ${tone})"/>`;
  }).join('');
  return soft(await paint(
    `<rect width="512" height="512" fill="#f4eabf"/>
     <svg width="256" height="256">${ring('EMERGENCY', 'STOP', 1.13, 0.5)}</svg>
     <svg x="256" width="256" height="256">${ring('SWITCH', 'BUTTON', 0.95, 0.66)}</svg>
     <svg y="256" width="256" height="256"><rect width="256" height="256" fill="#e5301f"/>${arrow}
       <text x="128" y="139" text-anchor="middle" font-size="31" font-weight="700" font-family="Arial" fill="#fff">STOP</text></svg>
     <svg x="256" y="256" width="256" height="256"><rect width="256" height="256" fill="#c3c9cf"/>${brushed}</svg>`,
    512, 512,
  ));
}

/** The perforated metal in the slots: one tile of a honeycomb of holes. */
async function paintMesh() {
  const hole = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="#141413"/><path d="M${x - 15} ${y + 9}a17 17 0 0 0 30 0" fill="none" stroke="#b9b5aa" stroke-width="4"/>`;
  return soft(await paint(
    `<rect width="64" height="112" fill="#85827a"/>${hole(32, 28)}${hole(0, 84)}${hole(64, 84)}`,
    64, 112,
  ), true);
}

/** The pressed vents on the sides: rows of small scoops, 15 across and 12 down. */
async function paintVents() {
  const scoops = [];
  for (let row = 0; row < 12; row++) {
    for (let i = 0; i < 15; i++) {
      const [x, y] = [14 + i * 33 + (row % 2) * 15, 14 + row * 41];
      scoops.push(`<path d="M${x} ${y}h11l-2 15-5 5z" fill="#0c0c0d"/><path d="M${x + 11} ${y + 1}l-2 15-4 4" fill="none" stroke="#a7a499" stroke-width="3.500"/>`);
    }
  }
  return soft(await paint(scoops.join(''), 512, 512));
}

// --- Materials ---------------------------------------------------------------------------------------

async function createMaterials() {
  const [screen, lettering, buttons, mesh, vents] = await Promise.all([
    paintScreen(), paintLettering(), paintButtons(), paintMesh(), paintVents(),
  ]);
  // The brochure calls it anti-glare glass, so it mirrors the lights of the room only faintly.
  const glareFree = (options) => new THREE.MeshPhysicalMaterial({ color: '#07090d', roughness: 0.24, specularIntensity: 0.3, ...options });
  const printed = (map, rest = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.5, ...rest });
  return {
    violet: shell('#9ba5da', { metalness: 0.62, roughness: 0.38, coat: 0.3, coatRoughness: 0.3 }),
    violetDark: shell('#70729f', { metalness: 0.4, roughness: 0.4, coat: 0.3 }),
    titan: shell('#9b978d', { metalness: 0.35, roughness: 0.42, coat: 0.15, coatRoughness: 0.4 }),
    dark: shell('#807c75', { metalness: 0.5, roughness: 0.42, coat: 0.2, coatRoughness: 0.35 }),
    base: shell('#66635d', { metalness: 0.35, roughness: 0.42, coat: 0.25, coatRoughness: 0.3 }),
    gap: matte('#131315', 0.8),
    silver: metal('#dcdfe2', 0.34, { metalness: 0.72 }),
    chrome: metal('#dfe4ea', 0.14),
    glass: glareFree({ color: '#0b0d11' }),
    screen: glareFree({ emissive: '#ffffff', emissiveMap: screen, emissiveIntensity: 1.15 }),
    glow: light('#7fb4ff', 1.2, '#2a4a78'),
    strip: light('#3f5cff', 1.9),
    lettering: printed(lettering, { transparent: true, roughness: 0.4, emissive: '#ffffff', emissiveMap: lettering, emissiveIntensity: 0.45 }),
    buttons: printed(buttons, { roughness: 0.42 }),
    mesh: printed(mesh, { roughness: 0.45, metalness: 0.4 }),
    vents: printed(vents, { transparent: true }),
    red: shell('#e5301f', { roughness: 0.3, coat: 0.6 }),
    white: shell('#dcdedf', { metalness: 0.25, roughness: 0.34, coat: 0.3 }),
    black: shell('#16171a', { roughness: 0.3, coat: 0.7, coatRoughness: 0.12 }),
    line: matte('#5b6069', 0.35),
    blue: metal('#2ba2ea', 0.28, { metalness: 0.7 }),
    hose: shell('#35373c', { roughness: 0.32, coat: 0.5, coatRoughness: 0.2 }),
    castor: shell('#eef0ef', { roughness: 0.38, coat: 0.3 }),
    tyre: matte('#7c7e80', 0.55),
    pedal: shell('#6f7c86', { roughness: 0.45, coat: 0.2 }),
  };
}

// --- Cabinet -----------------------------------------------------------------------------------------

/**
 * The right half of the shield outline, from its peak down to its point. The shield is one flat cut into
 * the folded front that runs out at the top and the bottom, so the fold itself gives it this shape.
 */
function shieldEdge() {
  const measured = [
    [0, 0.941], [0.012, 0.9397], [0.029, 0.9357], [0.056, 0.928], [0.083, 0.9185], [0.1015, 0.9075], [0.1102, 0.895],
    [0.1126, 0.879], [0.1126, 0.84], [0.1126, 0.62], [0.1126, 0.584], [0.111, 0.563], [0.1045, 0.5495], [0.084, 0.5365],
    [0.056, 0.5212], [0.029, 0.5066], [0.012, 0.498], [0, 0.496],
  ];
  const loop = [...measured, ...measured.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  const curve = new THREE.CatmullRomCurve3(loop.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal');
  // Each measured point plus a few between them, where the line bends.
  const points = [];
  for (let i = 0; i < measured.length - 1; i++) {
    const steps = i >= 7 && i <= 9 ? 1 : 4;
    for (let s = 0; s < steps; s++) {
      const { x, y } = curve.getPoint((i + s / steps) / loop.length);
      points.push([Math.max(0, x), y]);
    }
  }
  points.push(measured.at(-1));
  // The front skin is cut along the ridge, so the line needs a point exactly there.
  const cutAt = (x, list) => {
    const i = list.findIndex((point, k) => k + 1 < list.length && (point[0] - x) * (list[k + 1][0] - x) < 0);
    const [a, b] = [list[i], list[i + 1]];
    list.splice(i + 1, 0, [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])]);
  };
  cutAt(FLANK, points);
  points.reverse();
  cutAt(FLANK, points);
  return points.reverse();
}

/** The corners of a slot, seen flat on the flank, `grow` metres outside its edge. */
function slotEdge(number, grow = 0) {
  const flat = ([x, y]) => [x / Math.cos(FOLD), y - SLOT.step * number];
  const [a, b] = [flat(SLOT.from), flat(SLOT.to)];
  const along = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const radius = SLOT.half + grow;
  const points = [];
  for (const [end, start] of [[a, along + Math.PI / 2], [b, along - Math.PI / 2]]) {
    for (let i = 0; i <= 8; i++) {
      const angle = start + (i / 8) * Math.PI;
      points.push([(end[0] + Math.cos(angle) * radius) * Math.cos(FOLD), end[1] + Math.sin(angle) * radius]);
    }
  }
  return { points, ends: [a, b] };
}

/** A point on the folded front, moved `depth` into the machine. */
function onFront([x, y], depth = 0) {
  const [nx, , nz] = frontNormal(x);
  return [x - nx * depth, y, frontZ(x) - nz * depth];
}

/** The folded front with the openings for the shield and the vent slots. */
function frontSkin(edge, top) {
  const corners = [];
  const normals = [];
  const triangle = (...points) => {
    for (const point of points) {
      corners.push(onFront(point));
      normals.push(frontNormal(point[0]));
    }
  };
  // The round ridge above and below the shield.
  const ridge = (points, y, below) => {
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i], points[i + 1]];
      const [lowA, lowB, highA, highB] = below ? [[a[0], y], [b[0], y], a, b] : [a, b, [a[0], y], [b[0], y]];
      triangle(lowA, lowB, highA);
      triangle(highA, lowB, highB);
    }
  };
  const inside = edge.filter(([x]) => x <= FLANK + 1e-6);
  const upper = inside.filter(([, y]) => y > 0.7);
  const lower = inside.filter(([, y]) => y < 0.7).reverse();
  ridge(upper, top, false);
  ridge(lower, CAB.bottom, true);

  // The flat flank.
  const right = CAB.half - 0.0027;
  const border = edge.filter(([x]) => x >= FLANK - 1e-6);
  const shape = new THREE.Shape([[FLANK, CAB.bottom], [right, CAB.bottom], [right, top], [FLANK, top], ...border].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const number of [0, 1, 2]) {
    shape.holes.push(new THREE.Path(slotEdge(number, 0.0009).points.map(([x, y]) => new THREE.Vector2(x, y))));
  }
  const flat = new THREE.ShapeGeometry(shape).toNonIndexed().attributes.position;
  for (let i = 0; i < flat.count; i += 3) triangle(...[0, 1, 2].map((k) => [flat.getX(i + k), flat.getY(i + k)]));

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals.flat(), 3));
  return geometry;
}

/** The outline of the cabinet from above, from the ridge round to the back, `inset` metres inside. */
function plan({ half = CAB.half, back = CAB.back, inset = 0 } = {}) {
  const [x, z] = [half - inset, back + inset];
  const right = [];
  for (let i = 0; i <= 4; i++) right.push([(FLANK * i) / 4, frontZ((FLANK * i) / 4) - inset]);
  const corner = half - 0.0027;
  right.push([corner - inset * 0.8, frontZ(corner) - inset], [x - 0.0008, frontZ(half) - 0.0014 - inset * 0.8], [x, frontZ(half) - 0.0038 - inset * 0.8]);
  right.push([x, z + 0.006], [x - 0.0018, z + 0.0018], [x - 0.006, z]);
  return [...right, ...right.slice(1).reverse().map(([a, b]) => [-a, b])];
}

const flatCap = (points, y) => {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  return place(new THREE.ShapeGeometry(shape), { at: [0, y, 0], turn: [-Math.PI / 2, 0, 0] });
};

function addCabinet({ add }, m) {
  const edge = shieldEdge();
  const bevel = 0.0016;

  // Violet body: folded front, then the walls from corner to corner around the back.
  const skin = frontSkin(edge, CAB.top - bevel);
  add(skin, m.violet, { name: 'cabinet' });
  add(mirrored(skin), m.violet);
  const loop = plan();
  const walls = loop.slice(5, loop.length - 4);
  add(faces(between([CAB.top - bevel, CAB.bottom].map((y) => walls.map(([x, z]) => [x, y, z])))), m.violet);
  const inner = plan({ inset: bevel });
  add(faces(between([inner.map(([x, z]) => [x, CAB.top, z]), loop.map(([x, z]) => [x, CAB.top - bevel, z])], true)), m.violet);
  add(flatCap(inner, CAB.top), m.violet);

  addShield(add, m, edge);
  addSlots(add, m);

  // The dark lid follows the fold and stands a little inside the violet.
  const lid = (inset) => plan({ half: 0.1478, back: CAB.back - 0.002, inset }).map(([x, z]) => [x, Math.min(z, frontZ(x) - 0.011 - inset)]);
  add(faces(between([
    lid(0.0016).map(([x, z]) => [x, 1.0578, z]),
    lid(0).map(([x, z]) => [x, 1.0562, z]),
    lid(0).map(([x, z]) => [x, 1.0442, z]),
  ], true)), m.titan);
  add(flatCap(lid(0.0016), 1.0578), m.titan);
  add(faces(between([1.0446, 1.0428].map((y) => lid(0.0012).map(([x, z]) => [x, y, z])), true)), m.gap);
}

/** The dark shield: the flat panel, its round lip in the violet, the buttons and the lettering. */
function addShield(add, m, edge) {
  // Inwards along the front, for the lip between the violet and the panel.
  const inwards = edge.map(([x, y], i) => {
    const [a, b] = [edge[i - 1] ?? [-edge[1][0], edge[1][1]], edge[i + 1] ?? [-edge.at(-2)[0], edge.at(-2)[1]]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [x + ((b[1] - a[1]) / length) * 0.0017, y - ((b[0] - a[0]) / length) * 0.0017];
  }).map(([x, y], i) => [i === 0 || i === edge.length - 1 ? 0 : Math.max(0, x), y]);
  const mix = (t) => edge.map(([x, y], i) => [x + (inwards[i][0] - x) * t, y + (inwards[i][1] - y) * t]);
  const floor = inwards.map(([x, y], i) => [x, y, frontZ(edge[i][0]) - SHIELD_DEPTH]);
  const lip = faces(between([
    edge.map((point) => onFront(point)),
    mix(0.45).map((point) => onFront(point, 0.0004)),
    mix(0.85).map((point) => onFront(point, 0.0013)),
    inwards.map((point) => onFront(point, 0.0024)),
    floor,
  ]), 0.9);
  add(lip, m.violet);
  add(mirrored(lip), m.violet);

  const panel = faces(between(floor.map(([x, y, z]) => [[-x, y, z], [x, y, z]])), 0.9);
  add(panel, m.titan, { name: 'shield' });

  const z = frontZ(0.1126) - SHIELD_DEPTH;
  add(sheet(0.338 * 0.5535, 0.150 * 0.5535), m.lettering, { at: [0.0037, 0.6355, z + 0.0006] });
  addButtons(add, m, z);
}

/** Emergency stop and power button on their capsule-shaped plate. */
function addButtons(add, m, z) {
  const face = z + 0.0062;
  add(slab(roundRect(0.0654, 0.1464, 0.0326), 0.003, { curve: 14 }), m.gap, { at: [0, 0.8045, z] });
  add(slab(roundRect(0.0645, 0.1455, 0.0322), 0.007, { bevel: 0.0024, steps: 2, curve: 14 }), m.violet, { at: [0, 0.8045, face - 0.0035] });
  const disc = (radius, cell) => cut(new THREE.CircleGeometry(radius, 36), cell);
  add(disc(0.0254, [0, 0, 0.5, 0.5]), m.buttons, { at: [0, 0.835, face + 0.0005] });
  add(disc(0.0254, [0.5, 0, 1, 0.5]), m.buttons, { at: [0, 0.772, face + 0.0005] });

  const towardsYou = [Math.PI / 2, 0, 0];
  add(turned([[0.0125, 0], [0.0125, 0.011]], { segments: 24 }), m.violetDark, { at: [0, 0.835, face], turn: towardsYou });
  add(turned([[0.0125, 0.010], [0.0163, 0.011], [0.0168, 0.0135], [0.0165, 0.021], [0.0152, 0.0232], [0, 0.0232]], { segments: 32 }), m.red, { at: [0, 0.835, face], turn: towardsYou });
  add(disc(0.0142, [0, 0.5, 0.5, 1]), m.buttons, { at: [0, 0.835, face + 0.0235] });

  add(turned([[0.0098, 0.001], [0.0104, 0.0032], [0.012, 0.0036], [0.0132, 0.0024], [0.0135, 0]].reverse(), { segments: 28 }), m.chrome, { at: [0, 0.772, face + 0.0004], turn: towardsYou });
  add(new THREE.RingGeometry(0.0086, 0.0102, 28), m.glow, { at: [0, 0.772, face + 0.0017] });
  add(disc(0.0086, [0.5, 0.5, 1, 1]), m.buttons, { at: [0, 0.772, face + 0.0026] });
}

/** Six slanted vent slots, each with perforated metal behind it. */
function addSlots(add, m) {
  const along = Math.cos(FOLD);
  for (const number of [0, 1, 2]) {
    const row = (grow, depth) => slotEdge(number, grow).points.map((point) => onFront(point, depth)).reverse();
    const rim = faces(between([row(0.0009, 0), row(0.0002, 0.0004), row(0, 0.0012), row(0, SLOT.depth)], true), 0.9);
    add(rim, m.violet);
    add(mirrored(rim), m.violet);

    const { points, ends: [a, b] } = slotEdge(number);
    const flat = new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))));
    const { position, uv } = flat.attributes;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let i = 0; i < position.count; i++) {
      const [x, y] = [position.getX(i), position.getY(i)];
      const [dx, dy] = [x / along - a[0], y - a[1]];
      // The holes run along the slot, 3 mm apart.
      uv.setXY(i, (dx * (b[0] - a[0]) + dy * (b[1] - a[1])) / length / 0.0031, (dy * (b[0] - a[0]) - dx * (b[1] - a[1])) / length / 0.0054);
      position.setXYZ(i, ...onFront([x, y], SLOT.depth - 0.0004));
    }
    flat.computeVertexNormals();
    add(flat, m.mesh);
    add(mirrored(flat), m.mesh);
  }
}

/** Dark panels on both sides with the light strip between them, and the plain back. */
function addSides({ add, group }, m) {
  const { thick, front, back, top, gap } = SIDE;
  for (const side of [1, -1]) {
    const parent = group();
    parent.scale.x = side;
    // Drawn as seen from the side: the first number runs from the back to the front.
    const panel = (points) => place(slab(outline(points), thick + 0.002, { bevel: 0.0038, steps: 3, curve: 10 }), { scale: [-1, 1, 1] });
    const stand = { at: [CAB.half + thick / 2 - 0.001, 0, 0], turn: [0, Math.PI / 2, 0], parent };
    const upper = [[back, gap[1], 0.002], [front, gap[1], 0.002], [front, top, 0.058], [back, top, 0.008]];
    const lower = [[back, CAB.bottom + 0.002, 0.002], [front, CAB.bottom + 0.002, 0.002], [front, gap[0], 0.002], [back, gap[0], 0.002]];
    add(panel(upper), m.dark, { ...stand, name: 'side' });
    add(panel(lower), m.dark, stand);

    // The light strip lies a few millimetres deeper, in its own frame.
    const [low, high] = gap;
    const middle = (low + high) / 2;
    const deep = CAB.half + thick - 0.0072;
    add(box(deep - CAB.half + 0.01, high - low + 0.006, front - back - 0.004, 0.0015, 1), m.dark, { at: [(deep + CAB.half - 0.01) / 2, middle, (front + back) / 2 + 0.003], parent });
    add(box(0.0016, 0.0122, 0.2045, 0.0006, 1), m.gap, { at: [deep, middle, -0.1345], parent });
    add(box(0.0024, 0.0082, 0.2, 0.0008, 1), m.strip, { at: [deep + 0.0002, middle, -0.1345], parent, name: 'strip' });

    const outside = CAB.half + thick + 0.0004;
    const facing = [0, Math.PI / 2, 0];
    add(cut(sheet(0.152, 0.061), [0, 0, 1, 7 / 12]), m.vents, { at: [outside, 0.7925, -0.1555], turn: facing, parent });
    add(sheet(0.152, 0.131), m.vents, { at: [outside, 0.4395, -0.1555], turn: facing, parent });
  }
}

/** The back shows in no photo. It is kept plain: a flat service panel, vents, mains inlet and two hose glands. */
function addBack({ add }, m) {
  const z = CAB.back;
  add(slab(roundRect(0.292, 0.86, 0.008), 0.006, { bevel: 0.0016 }), m.dark, { at: [0, 0.597, z - 0.002] });
  const away = [0, Math.PI, 0];
  add(cut(sheet(0.17, 0.09), [0, 0, 1, 8 / 12]), m.vents, { at: [0, 0.43, z - 0.0055], turn: away });
  add(box(0.062, 0.044, 0.006, 0.003), m.gap, { at: [0, 0.225, z - 0.006] });
  add(box(0.028, 0.022, 0.006, 0.002), m.black, { at: [0.009, 0.225, z - 0.0085] });
  add(box(0.012, 0.022, 0.006, 0.002), m.dark, { at: [-0.019, 0.225, z - 0.0085] });
  for (const [x, y] of [GUN_HOSE.at(-1), DIODE_HOSE.at(-1)]) {
    const gland = turned([[0.021, 0], [0.021, 0.006], [0.017, 0.008], [0.017, 0.02], [0.0145, 0.026], [0.0115, 0.027]], { segments: 20 });
    add(gland, m.gap, { at: [x, y, z - 0.004], turn: [-Math.PI / 2, 0, 0] });
  }
}

// --- Base, handle and castors ------------------------------------------------------------------------

function addBase(machineParts, m) {
  const { add } = machineParts;
  // Seen from above, with the front at the bottom of the drawing. The third number rounds the corner.
  const right = [
    [0, -0.0885, 0.05], [0.135, -0.0385, 0.03], [0.158, -0.048, 0.022], [0.2197, -0.1097, 0.018],
    [0.2405, -0.1265, 0.024], [0.2775, -0.1055, 0.024], [0.2755, -0.069, 0.024], [0.1905, 0.0095, 0.04],
    [0.1905, 0.318, 0.05], [0.2695, 0.3865, 0.018], [0.2865, 0.41, 0.022], [0.2755, 0.443, 0.022], [0.246, 0.4555, 0.022], [0.222, 0.4405, 0.02],
    [0.124, 0.358, 0.04],
  ];
  const points = [...right, ...right.slice(1).reverse().map(([x, y, r]) => [-x, y, r])];
  add(slab(outline(points), BASE.top - BASE.bottom, { bevel: 0.003, steps: 2, curve: 6 }), m.base, {
    at: [0, (BASE.top + BASE.bottom) / 2, 0],
    turn: [-Math.PI / 2, 0, 0],
    name: 'base',
  });
  for (const side of [1, -1]) {
    addCastor(machineParts, m, { x: side * BASE.front[0], z: BASE.front[1], towards: [side * 0.8, 0.6], brake: true });
    addCastor(machineParts, m, { x: side * BASE.rear[0], z: BASE.rear[1], towards: [side * 0.75, -0.66], brake: false });
  }
}

/** A twin castor with white discs and grey tyres. `towards` is the side its wheels trail to, as [x, z]. */
function addCastor({ add, group }, m, { x, z, towards, brake }) {
  const radius = 0.0405;
  const trail = 0.024;
  const parent = group({ at: [x, 0, z], turn: [0, Math.atan2(-towards[1], towards[0]), 0] });
  // In here the wheels trail to +x and the axle runs along z.
  for (const side of [1, -1]) {
    const wheel = { at: [trail, radius, side * 0.0175], turn: [side * (Math.PI / 2), 0, 0], parent };
    add(turned([[0.02, -0.0075], [0.036, -0.0075], [0.0392, -0.0055], [radius, 0], [0.0396, 0.0052], [0.037, 0.0082], [0.0338, 0.0086]], { segments: 28, crease: 0.9 }), m.tyre, wheel);
    add(turned([[0.0341, 0.0062], [0.0336, 0.0088], [0.026, 0.0104], [0, 0.0112]], { segments: 28, crease: 0.9 }), m.castor, wheel);
  }
  add(cylinder(0.0325, 0.021, { segments: 28, chamfer: 0.002 }), m.castor, { at: [trail, radius, 0], turn: [Math.PI / 2, 0, 0], parent });
  // The neck leans from the swivel down to the axle.
  const neck = outline([[-0.011, 0.095], [-0.0125, 0.06, 0.02], [0.004, 0.032, 0.01], [0.034, 0.045, 0.01], [0.0135, 0.08, 0.012], [0.011, 0.095]]);
  add(slab(neck, 0.0225, { bevel: 0.004, steps: 2, curve: 5 }), m.castor, { parent });
  add(turned([[0, 0.083], [0.0135, 0.083], [0.0162, 0.0875], [0.0162, 0.1015], [0.0152, 0.103], [0, 0.103]], { segments: 24 }), m.castor, { parent });
  add(turned([[0.0118, 0.102], [0.0118, 0.115]], { segments: 16 }), m.pedal, { parent });
  if (!brake) return;
  // A sloping foot plate on a short post between the wheels.
  const pedal = [[0.0555, 0.047], [0.0605, 0.0545, 0.004], [0.0845, 0.0475, 0.004], [0.083, 0.0435, 0.002], [0.0665, 0.0465, 0.006], [0.056, 0.042]];
  add(slab(outline(pedal), 0.034, { bevel: 0.0018, steps: 1, curve: 4 }), m.pedal, { parent });
  add(slab(outline([[0.0535, 0.045], [0.0685, 0.045], [0.0675, 0.016, 0.004], [0.0575, 0.022, 0.006]].reverse()), 0.011, { bevel: 0.0015, steps: 1, curve: 4 }), m.pedal, { parent });
}

/** The violet push handle: a flat band from a pin on one side, round the back, to the other side. */
function addHandle({ add }, m) {
  const half = 0.2053;
  const [front, back, bend] = [-0.1305, -0.352, 0.036];
  const path = [];
  const step = (x, z, nx, nz, tall) => path.push({ x, z, nx, nz, tall });
  // The ends are round, so the band grows to its full height over the first centimetre.
  for (let i = 0; i <= 5; i++) {
    const t = Math.sin(((i / 5) * Math.PI) / 2);
    step(half, front - (1 - Math.cos(((i / 5) * Math.PI) / 2)) * 0.012, 1, 0, 0.006 + 0.011 * t);
  }
  for (let i = 0; i <= 7; i++) {
    const angle = (i / 7) * (Math.PI / 2);
    step(half - bend + Math.cos(angle) * bend, back + bend - Math.sin(angle) * bend, Math.cos(angle), -Math.sin(angle), 0.017);
  }
  const whole = [...path, ...path.slice().reverse().map((p) => ({ ...p, x: -p.x, nx: -p.nx }))];
  const middle = 0.9;
  const rings = whole.map(({ x, z, nx, nz, tall }) => [[0.0027, -1], [0.0027, 1], [-0.0027, 1], [-0.0027, -1]]
    .map(([out, up]) => [x + nx * out, middle + up * tall, z + nz * out]));
  add(faces(between(rings, true)), m.violetDark, { name: 'handle' });
  for (const [ring, flip] of [[rings[0], false], [rings.at(-1), true]]) {
    const [a, b, c, d] = flip ? [...ring].reverse() : ring;
    add(faces([a, b, c, a, c, d]), m.violetDark);
  }
  for (const side of [1, -1]) {
    add(cylinder(0.0072, 0.03, { segments: 18 }), m.violetDark, { at: [side * 0.191, 0.902, -0.1455], turn: [0, 0, Math.PI / 2] });
  }
}

// --- Screen ------------------------------------------------------------------------------------------

function addScreen({ add, group }, m) {
  const { at, tilt, width, height, active } = SCREEN;
  // Neck: a collar on the lid and a flat column up to the hinge behind the screen.
  add(slab(roundRect(0.0905, 0.06, 0.008), 0.0135, { bevel: 0.002 }), m.titan, { at: [0, 1.0642, -0.096], turn: [-Math.PI / 2, 0, 0] });
  add(box(0.061, 0.15, 0.035, 0.0025, 2), m.titan, { at: [0, 1.143, -0.0965] });
  add(cylinder(0.0155, 0.072, { segments: 20 }), m.dark, { at: [0, 1.213, -0.0865], turn: [0, 0, Math.PI / 2] });

  const parent = group({ at, turn: [tilt, 0, 0] });
  const up = 0.0013;
  add(slab(roundRect(width, height, 0.0205), 0.02, { bevel: 0.0026, steps: 3, curve: 10 }), m.dark, { at: [0, up, -0.0106], parent });
  add(slab(roundRect(width - 0.0052, height - 0.0052, 0.0179), 0.002, { bevel: 0.0006, steps: 1, curve: 10 }), m.silver, { at: [0, up, -0.0009], parent });
  add(slab(roundRect(width - 0.0074, height - 0.0074, 0.0168), 0.002, { bevel: 0.0005, steps: 1, curve: 10 }), m.glass, { at: [0, up, -0.0002], parent });
  add(sheet(active[0], active[1], 8, 8), m.screen, { at: [0, 0, 0.0011], parent, name: 'screen' });
  // The back shows in no photo: a plain raised cover and the arm to the hinge.
  add(slab(roundRect(0.31, 0.18, 0.02), 0.014, { bevel: 0.005, steps: 2 }), m.dark, { at: [0, up, -0.026], parent });
  add(box(0.084, 0.07, 0.03, 0.004), m.dark, { at: [0, -0.006, -0.045], parent });
}

// --- Handpieces --------------------------------------------------------------------------------------

/** Knob, rod and the open fork a handpiece hangs in. Built for the right side. */
function addHolder({ add, group }, m, side) {
  const parent = group();
  parent.scale.x = side;
  const { x, z, knob, top } = ROD;
  add(turned([[0.0252, 0], [0.0252, 0.0195], [0.0228, 0.0222], [0.0022, 0.0222], [0.0018, 0.0205], [0, 0.0205]], { segments: 36 }), m.silver, { at: [CAB.half + SIDE.thick, knob, z], turn: [0, 0, -Math.PI / 2], parent });
  add(cylinder(0.0052, top - knob, { segments: 16 }), m.silver, { at: [x, (top + knob) / 2, z], parent });
  add(cylinder(0.0108, 0.0165, { segments: 22 }), m.silver, { at: [x, top, z], parent });

  // The fork from above: a short bridge and two prongs, open to the outside. The same part is used on both
  // sides, so its long prong is in front on the right and behind on the left.
  const fork = [
    [0.006, -0.008], [0.0125, -0.008, 0.004], [0.0165, -0.0238, 0.007], [0.0875, -0.0238, 0.004], [0.0905, -0.0185, 0.003], [0.085, -0.0192, 0.002],
    [0.0218, -0.0192, 0.006], [0.0218, 0.0192, 0.006], [0.074, 0.0192, 0.002], [0.0795, 0.0185, 0.003], [0.0765, 0.0238, 0.004], [0.0165, 0.0238, 0.007], [0.0125, 0.008, 0.004], [0.006, 0.008],
  ];
  const shape = outline(side > 0 ? fork : fork.map(([a, b, r]) => [a, -b, r]).reverse());
  add(slab(shape, 0.0155, { bevel: 0.0014, steps: 2, curve: 4 }), m.silver, { at: [x, top, z], turn: [-Math.PI / 2, 0, 0], parent });
}

/** A `loft` that lies along x. Sections: x, lower edge, upper edge, depth, corner radius and how far the sides swell. */
function lying(sections, options) {
  const geometry = loft(sections.map(([x, low, high, d, r, bulge]) => ({ y: x, w: high - low, d, r, x: -(low + high) / 2, bulge })), options);
  return place(geometry, { turn: [0, 0, -Math.PI / 2] });
}

/** Leans the ends of a lying body: `start` and `end` say how far the top moves forward per metre of height. */
function leaning(geometry, { from, to, start, end, middle }) {
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const t = THREE.MathUtils.clamp((position.getX(i) - from) / (to - from), 0, 1);
    position.setX(i, position.getX(i) + (position.getY(i) - middle) * (start + (end - start) * t));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The black Nd:YAG handpiece, pointing away from the machine on its left side. */
function addLaserHandpiece({ add }, m) {
  const z = -0.2335;
  const part = { at: [0, 0, z] };
  // The barrel, from the nose to the slanted tail.
  const swell = 0.0012;
  add(leaning(lying([
    [-0.348, 1.2225, 1.2755, 0.034, 0.006, 0], [-0.3474, 1.2195, 1.2787, 0.0385, 0.0075, swell], [-0.3462, 1.2187, 1.2795, 0.04, 0.008, swell],
    [-0.315, 1.218, 1.2788, 0.041, 0.009, swell], [-0.288, 1.2165, 1.278, 0.0415, 0.0095, swell], [-0.262, 1.2125, 1.277, 0.0415, 0.0095, swell],
    [-0.236, 1.2115, 1.2762, 0.0415, 0.0095, swell], [-0.208, 1.2135, 1.2752, 0.0412, 0.0095, swell], [-0.188, 1.2192, 1.2746, 0.041, 0.0095, swell],
    [-0.1365, 1.221, 1.2735, 0.0395, 0.009, swell], [-0.1335, 1.2215, 1.2725, 0.037, 0.008, swell], [-0.132, 1.2245, 1.269, 0.032, 0.007, 0],
  ], { corner: 5, side: 4 }), { from: -0.22, to: -0.135, start: 0, end: -0.5, middle: 1.248 }), m.black, { ...part, name: 'laser handpiece' });
  // The grip widens into the barrel, more to the front than to the back.
  const slice = (y, left, right, d, r) => ({ y, x: (left + right) / 2, w: right - left, d, r, bulge: 0.0015 });
  add(loft([
    slice(1.1095, -0.2385, -0.2068, 0.03, 0.005), slice(1.111, -0.2402, -0.205, 0.0342, 0.0065), slice(1.145, -0.2445, -0.2075, 0.0352, 0.0075), slice(1.175, -0.2485, -0.2112, 0.036, 0.008),
    slice(1.19, -0.252, -0.2122, 0.0366, 0.0085), slice(1.2, -0.2572, -0.2118, 0.0372, 0.009), slice(1.2065, -0.2655, -0.2085, 0.0385, 0.0095), slice(1.2115, -0.279, -0.2025, 0.0398, 0.0095), slice(1.2155, -0.294, -0.197, 0.0405, 0.0095),
  ], { corner: 5, side: 4 }), m.black, part);
  add(box(0.0115, 0.045, 0.037, 0.006, 2), m.black, { at: [-0.3525, 1.2515, z] });

  // Fine joints and the long thumb mark on both faces.
  for (const face of [1, -1]) {
    const on = z + face * 0.0216;
    const joint = (points) => add(tube(points.map(([x, y]) => [x, y, on]), 0.0007, { radial: 5, segments: points.length * 5 }), m.line);
    joint([[-0.3405, 1.263], [-0.334, 1.2455], [-0.3245, 1.2225]]);
    joint([[-0.3405, 1.263], [-0.31, 1.2625], [-0.27, 1.2585], [-0.225, 1.2475], [-0.175, 1.2285]]);
    const mark = new THREE.Path();
    mark.absarc(-0.2815, 1.2435, 0.0052, -Math.PI / 2, Math.PI / 2, false).absarc(-0.3175, 1.2435, 0.0052, Math.PI / 2, Math.PI * 1.5, false);
    joint([...mark.getPoints(7), mark.getPoints(7)[0]].map(({ x, y }) => [x, y]));
  }

  const ahead = { at: [-0.3575, 1.2545, z], turn: [0, 0, Math.PI / 2] };
  add(turned([[0.0142, -0.001], [0.0142, 0.0035], [0.013, 0.0045], [0.0127, 0.006], [0.0127, 0.0365], [0.0095, 0.0425], [0.0072, 0.0445], [0.0072, 0.0455], [0.0083, 0.0475], [0.0083, 0.0495], [0.0066, 0.053], [0.0055, 0.0555], [0, 0.0555]], { segments: 28, crease: 0.35 }), m.blue, ahead);
  add(turned([[0.0042, 0.054], [0.0042, 0.0735], [0.0046, 0.0775], [0.0038, 0.0785], [0.003, 0.0775], [0.003, 0.074], [0, 0.074]], { segments: 18 }), m.chrome, ahead);
}

/** The silver-white diode handpiece, pointing away from the machine on its right side. */
function addDiodeHandpiece({ add }, m) {
  const z = -0.229;
  const part = { at: [0, 0, z] };
  const [from, to, start, end] = [0.211, 0.3, 0.17, -0.06];
  add(leaning(lying([
    [0.2105, 1.2185, 1.2695, 0.038, 0.012], [0.2118, 1.214, 1.2735, 0.045, 0.014], [0.2145, 1.212, 1.2755, 0.0475, 0.015], [0.2155, 1.2126, 1.2749, 0.0465, 0.015], [0.2165, 1.212, 1.2755, 0.0478, 0.015],
    [0.24, 1.2065, 1.2755, 0.0485, 0.016], [0.262, 1.206, 1.2768, 0.0485, 0.017], [0.279, 1.2095, 1.2805, 0.049, 0.016], [0.2935, 1.2133, 1.2845, 0.0505, 0.015],
  ], { corner: 7, side: 2 }), { from, to, start, end, middle: 1.246 }), m.white, { ...part, name: 'diode handpiece' });
  add(leaning(lying([
    [0.293, 1.2145, 1.283, 0.049, 0.015], [0.2938, 1.2125, 1.2855, 0.0518, 0.016], [0.302, 1.2135, 1.2855, 0.0518, 0.016], [0.3034, 1.215, 1.284, 0.049, 0.015],
  ], { corner: 7, side: 2 }), { from, to, start, end, middle: 1.246 }), m.white, part);
  // The nose cap has flat, slanted faces that meet in hard edges.
  add(smooth(leaning(lying([
    [0.3028, 1.2143, 1.2847, 0.0506, 0.0156], [0.3058, 1.217, 1.282, 0.0478, 0.0142], [0.3152, 1.2365, 1.2635, 0.024, 0.0035],
  ], { corner: 4, side: 1 }), { from, to, start, end, middle: 1.246 }), 0.3), m.white, part);
  add(box(0.0022, 0.018, 0.008, 0.001, 1), m.chrome, { at: [0.3146, 1.25, z], turn: [0, 0, 0.06] });
  for (const face of [1, -1]) {
    add(box(0.007, 0.0235, 0.0024, 0.001, 1), m.silver, { at: [0.2995, 1.2495, z + face * 0.0262], turn: [0, 0, 0.07] });
  }

  const round = (y, x, radius) => ({ y, x, w: radius * 2, d: radius * 2, r: radius });
  add(loft([
    round(1.0705, 0.2339, 0.0155), round(1.0715, 0.234, 0.0162), round(1.0895, 0.2356, 0.0164), round(1.0905, 0.2357, 0.0158),
    round(1.0915, 0.2358, 0.0163), round(1.13, 0.2392, 0.0174), round(1.18, 0.2428, 0.0186),
    { y: 1.192, x: 0.2438, w: 0.0415, d: 0.0372, r: 0.0186 }, { y: 1.1995, x: 0.2442, w: 0.053, d: 0.0376, r: 0.018 }, { y: 1.2055, x: 0.2455, w: 0.064, d: 0.041, r: 0.017 }, { y: 1.2125, x: 0.248, w: 0.0735, d: 0.0455, r: 0.016 },
  ], { corner: 7, side: 1 }), m.white, part);
  // The trigger under the nose.
  add(box(0.013, 0.017, 0.013, 0.0055, 3), m.silver, { at: [0.2655, 1.1795, z], turn: [0, 0, -0.35] });
}

// --- Hoses -------------------------------------------------------------------------------------------

/** From the grip of the laser handpiece down beside the cabinet, round, and up into the back. */
const GUN_HOSE = [
  [-0.2245, 1.118, -0.2345], [-0.2235, 1.07, -0.24], [-0.2225, 1, -0.252], [-0.2235, 0.92, -0.259], [-0.226, 0.84, -0.26], [-0.231, 0.77, -0.258],
  [-0.2365, 0.709, -0.255], [-0.2395, 0.647, -0.254], [-0.241, 0.584, -0.252], [-0.241, 0.522, -0.251], [-0.238, 0.46, -0.251], [-0.2325, 0.396, -0.255],
  [-0.2245, 0.345, -0.264], [-0.211, 0.301, -0.281], [-0.193, 0.285, -0.308], [-0.178, 0.305, -0.335], [-0.167, 0.352, -0.354], [-0.159, 0.408, -0.377],
  [-0.151, 0.467, -0.401], [-0.143, 0.527, -0.424], [-0.134, 0.588, -0.44], [-0.124, 0.645, -0.447], [-0.113, 0.702, -0.437], [-0.104, 0.739, -0.405],
  [-0.1, 0.752, -0.36], [-0.1, 0.754, -0.302],
];
const DIODE_HOSE = [
  [0.2342, 1.078, -0.229], [0.2338, 1.03, -0.2295], [0.235, 0.954, -0.2295], [0.2395, 0.894, -0.229], [0.245, 0.833, -0.2275], [0.2515, 0.774, -0.2255],
  [0.259, 0.714, -0.223], [0.2675, 0.653, -0.222], [0.278, 0.592, -0.2225], [0.291, 0.528, -0.225], [0.3055, 0.464, -0.2305], [0.3225, 0.4, -0.237],
  [0.341, 0.335, -0.248], [0.353, 0.27, -0.267], [0.3555, 0.222, -0.291], [0.349, 0.178, -0.328], [0.329, 0.146, -0.38], [0.292, 0.141, -0.438],
  [0.25, 0.161, -0.485], [0.224, 0.192, -0.512], [0.208, 0.226, -0.523], [0.196, 0.262, -0.526], [0.182, 0.32, -0.528], [0.168, 0.385, -0.535],
  [0.156, 0.445, -0.538], [0.147, 0.495, -0.528], [0.135, 0.543, -0.502], [0.122, 0.578, -0.457], [0.112, 0.596, -0.405], [0.108, 0.603, -0.35], [0.107, 0.604, -0.302],
];

function addHoses({ add }, m) {
  // The laser hose has deep rings 7 mm apart, the diode hose is a nearly smooth sleeve with fine ones.
  const ringed = (points, radius, depth, rings, rows, radial) =>
    ribbed(points, (t) => radius - (Math.round(t * rings * rows) % rows === 0 ? depth : 0), { segments: rings * rows, radial });
  // Three rows of points make a round ring with a narrow groove. The fine sleeve of the other hose needs two.
  add(ringed(GUN_HOSE, 0.0122, 0.0022, 215, 3, 9), m.hose, { name: 'laser hose' });
  add(ringed(DIODE_HOSE, 0.0124, 0.0009, 250, 2, 8), m.hose, { name: 'diode hose' });
}

// --- The machine -------------------------------------------------------------------------------------

export async function build() {
  const parts = machine('smoothx');
  const m = await createMaterials();

  addCabinet(parts, m);
  addSides(parts, m);
  addBack(parts, m);
  addBase(parts, m);
  addHandle(parts, m);
  addScreen(parts, m);
  addHolder(parts, m, 1);
  addHolder(parts, m, -1);
  addLaserHandpiece(parts, m);
  addDiodeHandpiece(parts, m);
  addHoses(parts, m);

  const shieldZ = frontZ(0.1126) - SHIELD_DEPTH;
  return {
    ...parts,
    spots: {
      screen: [0, SCREEN.at[1], SCREEN.at[2] + 0.0012],
      'diode-handpiece': [0.262, 1.243, -0.2045],
      'laser-handpiece': [-0.262, 1.243, -0.2116],
      controls: [0, 0.8045, shieldZ + 0.0063],
      wheels: [0.247, 0.0405, 0.1196],
    },
  };
}
