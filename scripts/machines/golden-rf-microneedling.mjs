/**
 * Golden RF Microneedling System.
 *
 * CONFIRM: height 1.20 m is measured, not printed. The cameras of the front photo, the three-quarter photo
 * and the Louna-S2 picture were solved together from about forty points, with the 10.4 inch 4:3 screen
 * (211 x 158 mm) as the ruler. The three pictures then agree within about 2 mm on every point they share.
 *
 * z = 0 lies halfway between the front and back castors. The real unit carries the lettering of other
 * brands low on the front, on the screen and on the handpieces. It is left off on purpose.
 */
import {
  THREE, box, clear, cylinder, display, drape, ink, light, machine, matte, metal, outline, paint, place, plate, roundRect, sheet,
  shell, smooth, tube, turned,
} from './kit.mjs';

// --- Sizes, read off the photos ----------------------------------------------------------------------

const DECK = 0.8068; // where the white cabinet ends and the dark top begins
const STEM = [0.1786, 0.1992]; // castors, from the middle
const LEG = 0.113; // underside of the legs
const SCREEN = { at: [0, 1.086, 0.0334], tilt: 0.5605, width: 0.211, height: 0.158 };
const ARM = { at: [0.1303, 0.882, -0.0653], swing: 0.077 }; // the locking screw, where the bar swivels
const WHEEL = 0.043;

/** The cabinet from top to bottom: half width, front and back in the middle, half width at the back. */
const CABINET = [
  { y: DECK, w: 0.1478, zf: 0.16, zb: -0.1385, wb: 0.1395 },
  { y: 0.79, w: 0.1498, zf: 0.1618, zb: -0.1425, wb: 0.1418 },
  { y: 0.741, w: 0.1553, zf: 0.166, zb: -0.1485, wb: 0.1465 },
  { y: 0.7, w: 0.1591, zf: 0.169, zb: -0.152, wb: 0.15 },
  { y: 0.65, w: 0.1624, zf: 0.1716, zb: -0.1545, wb: 0.155 },
  { y: 0.58, w: 0.166, zf: 0.1743, zb: -0.156, wb: 0.1602 },
  { y: 0.5, w: 0.1691, zf: 0.1768, zb: -0.157, wb: 0.165 },
  { y: 0.42, w: 0.1712, zf: 0.1788, zb: -0.1573, wb: 0.169 },
  { y: 0.34, w: 0.1727, zf: 0.1805, zb: -0.1577, wb: 0.1715 },
  { y: 0.26, w: 0.174, zf: 0.182, zb: -0.1582, wb: 0.1735 },
  { y: 0.177, w: 0.175, zf: 0.183, zb: -0.1588, wb: 0.1745 },
].reverse();

// --- Shapes the kit does not have --------------------------------------------------------------------

/** A skin over closed rings of points, each ring ordered +x, +z, -x, -z. */
function skin(rings, { start = false, end = false } = {}) {
  const around = rings[0].length;
  const positions = rings.flat(2);
  const index = [];
  for (let r = 0; r + 1 < rings.length; r++) {
    for (let i = 0; i < around; i++) {
      const j = (i + 1) % around;
      const [a, b, c, d] = [r * around + i, r * around + j, (r + 1) * around + i, (r + 1) * around + j];
      index.push(a, c, b, b, c, d);
    }
  }
  for (const [wanted, ring, up] of [[start, rings[0], false], [end, rings.at(-1), true]]) {
    if (!wanted) continue;
    const middle = positions.length / 3;
    positions.push(...[0, 1, 2].map((axis) => ring.reduce((sum, point) => sum + point[axis], 0) / around), ...ring.flat());
    for (let i = 0; i < around; i++) {
      const [a, b] = [middle + 1 + i, middle + 1 + ((i + 1) % around)];
      index.push(middle, up ? b : a, up ? a : b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * The plan of the cabinet: a front that bows out by `bow`, round corners and sides that may close in
 * towards the back. Returns [x, z] points in the order `skin` wants.
 */
function plan({ w, zf, zb, wb = w, rf = 0.068, rb = 0.046, bow = 0.02, bowBack = 0.006 }, { corner = 9, front = 14, side = 7 } = {}) {
  const half = (width, face, radius, swell) => {
    // Where the corner arc leaves the bowed face, so that the two run into each other without a kink.
    let x = width - radius;
    for (let i = 0; i < 12; i++) {
      const slope = (2 * swell * x) / width ** 2;
      x = width - radius + (radius * slope) / Math.hypot(slope, 1);
    }
    const slope = (2 * swell * x) / width ** 2;
    const end = Math.atan2(1, slope);
    const centre = [width - radius, face - swell * (x / width) ** 2 - radius * Math.sin(end)];
    const arc = Array.from({ length: corner + 1 }, (_, i) => {
      const angle = (i / corner) * end;
      return [centre[0] + radius * Math.cos(angle), centre[1] + radius * Math.sin(angle)];
    });
    const edge = Array.from({ length: front - 1 }, (_, i) => {
      const at = x - (2 * x * (i + 1)) / front;
      return [at, face - swell * (at / width) ** 2];
    });
    return { arc, edge };
  };
  const ahead = half(w, zf, rf, bow);
  const behind = half(wb, -zb, rb, bowBack);
  const mirror = (points) => points.map(([x, z]) => [-x, z]).reverse();
  const back = (points) => points.map(([x, z]) => [x, -z]);
  const between = (from, to) => Array.from({ length: side - 1 }, (_, i) => [0, 1].map((k) => from[k] + ((to[k] - from[k]) * (i + 1)) / side));
  const left = mirror(ahead.arc);
  const leftBack = back(mirror(behind.arc)).reverse();
  const rightBack = back(behind.arc).reverse();
  return [
    ...ahead.arc, ...ahead.edge, ...left, ...between(left.at(-1), leftBack[0]),
    ...leftBack, ...back(behind.edge).reverse(), ...rightBack, ...between(rightBack.at(-1), ahead.arc[0]),
  ];
}

/** Values between the rows of a table of objects, as a smooth curve. `t` runs from 0 to rows - 1. */
function between(rows, t) {
  const i = Math.min(Math.floor(t), rows.length - 2);
  const f = t - i;
  const at = (k) => rows[Math.max(0, Math.min(rows.length - 1, k))];
  const blend = (a, b, c, d) => b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  return Object.fromEntries(Object.keys(rows[0]).map((key) => [key, blend(at(i - 1)[key], at(i)[key], at(i + 1)[key], at(i + 2)[key])]));
}

/** A smooth curve through points that each hold any number of values. */
const curveThrough = (points, steps) =>
  Array.from({ length: (points.length - 1) * steps + 1 }, (_, i) => {
    const row = between(points.map((point) => ({ ...point })), i / steps);
    return points[0].map((_, k) => row[k]);
  });

const ray = new THREE.Raycaster();
/** The point where a line from `from` along `way` meets a mesh. */
function meet(mesh, from, way) {
  ray.set(new THREE.Vector3(...from), new THREE.Vector3(...way).normalize());
  const hit = ray.intersectObject(mesh, false)[0];
  if (!hit) throw new Error(`Nothing to meet from ${from}`);
  return hit.point.toArray();
}

// --- The machine -------------------------------------------------------------------------------------

export async function build() {
  const m = machine('golden-rf-microneedling');
  const M = {
    white: shell('#faf7f2', { roughness: 0.42, coat: 0.3 }),
    trim: shell('#f0ede7', { roughness: 0.5, coat: 0.15 }),
    dark: shell('#5b5f62', { roughness: 0.46, coat: 0.38, coatRoughness: 0.3 }),
    gap: matte('#14161a', 0.8),
    seam: matte('#a9adb0', 0.7),
    black: matte('#1b1d20', 0.55),
    steel: metal('#e6e7e8', 0.4, { metalness: 0.35 }),
    bar: metal('#eceded', 0.36, { metalness: 0.35 }),
    tyre: matte('#757b80', 0.58),
    grip: shell('#f8f5f0', { roughness: 0.46, coat: 0.2 }),
    hose: matte('#d6d3ca', 0.5),
    green: light('#39e06a', 1.1, '#0c2414'),
    glow: light('#1f9c46', 0.5, '#0b1a10'),
    gold: metal('#d9a944', 0.3),
  };

  const cabinet = buildCabinet(m, M);
  buildDeck(m, M);
  const neck = buildNeck(m, M);
  await buildPlate(m, M, cabinet);
  buildVents(m, M, cabinet);
  buildBase(m, M);
  await buildScreen(m, M);
  const arm = buildArm(m, M);
  buildHoses(m, M, arm);
  const wheel = buildCastors(m, M);

  const middle = [0, -0.003 * Math.sin(SCREEN.tilt), -0.003 * Math.cos(SCREEN.tilt)];
  return {
    ...m,
    spots: {
      screen: SCREEN.at.map((at, i) => at + middle[i]),
      'needle-handpiece': arm.clear.tip,
      'non-invasive-handpiece': arm.blue.tip,
      shelf: meet(neck, [0, 1.2, 0.185], [0, -1, 0]),
      wheels: wheel,
    },
  };
}

/** The white, tapered cabinet and the joints between its front, side and back panels. */
function buildCabinet({ add }, M) {
  const rows = (CABINET.length - 1) * 2;
  const rings = Array.from({ length: rows + 1 }, (_, i) => {
    const row = between(CABINET, i / 2);
    return plan(row).map(([x, z]) => [x, row.y, z]);
  });
  const cabinet = add(skin(rings), M.white, { name: 'cabinet' });

  // The front shell wraps round to the sides, the back panel starts behind the vents.
  const joint = (side, along) =>
    tube(along.map(([y, z]) => meet(cabinet, [side * 0.4, y, z], [-side, 0, 0])), 0.0007, { segments: 30, radial: 5 });
  for (const side of [-1, 1]) {
    add(joint(side, [[0.8054, 0.0858], [0.6414, 0.0838], [0.4414, 0.0868], [0.2914, 0.0858], [0.1814, 0.0858]]), M.seam);
    add(joint(side, [[0.8054, -0.0822], [0.6814, -0.0982], [0.5814, -0.1052], [0.4614, -0.1092], [0.3514, -0.1112], [0.1814, -0.1152]]), M.seam);
  }

  // No photo shows the back. A mains inlet with its switch and a row of vents are assumed.
  const back = (shape, x, y, material) =>
    add(drape(shape, cabinet, { direction: [0, 0, 1], lift: 0.0009, at: [x, y, -0.4], turn: [0, Math.PI, 0] }), material);
  for (let i = 0; i < 7; i++) back(new THREE.ShapeGeometry(roundRect(0.1, 0.0036, 0.0018), 3), 0, 0.652 - i * 0.0158, M.gap);
  back(new THREE.ShapeGeometry(roundRect(0.06, 0.03, 0.003), 3), -0.07, 0.262, M.black);
  add(box(0.016, 0.02, 0.006, 0.002, 1), M.gap, { at: [-0.086, 0.262, -0.16] });
  add(box(0.024, 0.018, 0.005, 0.003, 1), M.gap, { at: [-0.062, 0.262, -0.16] });
  return cabinet;
}

/** How high the dark top is. It falls a little towards the front. */
const deckHeight = (z) => 0.8338 - 0.052 * z;

/** The dark top of the cabinet with the power button. */
function buildDeck({ add, group }, M) {
  const size = CABINET.at(-1);
  const ring = (inset, height) => {
    const points = plan({ ...size, w: size.w - inset, zf: size.zf - inset, zb: size.zb + inset, wb: size.wb - inset, rf: 0.068 - inset * 0.5, rb: 0.046 - inset * 0.5 });
    return points.map(([x, z]) => [x, height(z), z]);
  };
  add(skin([ring(0.0022, () => DECK - 0.003), ring(0.0022, () => DECK + 0.0012)]), M.gap);
  const edge = [[-0.0002, 0.0012], [0.0006, 0.002]].map(([inset, up]) => ring(inset, () => DECK + up));
  const rise = [[0.0045, 0.0062], [0.0058, 0.003], [0.008, 0.0009], [0.0112, 0]].map(([inset, down]) => ring(inset, (z) => deckHeight(z) - down));
  add(skin([...edge, ...rise], { start: true, end: true }), M.dark);

  const button = group({ at: [0, deckHeight(0.1332), 0.1332], turn: [0.052, 0, 0] });
  add(turned([[0.0128, -0.001], [0.0128, 0.0012], [0.0115, 0.0026], [0.0098, 0.0026]], { segments: 32 }), M.steel, { parent: button });
  add(turned([[0.0098, 0.0021], [0.0078, 0.0028], [0.0072, 0.0029]], { segments: 32 }), M.green, { parent: button });
  add(turned([[0.0072, 0.0027], [0.004, 0.0033], [0, 0.0035]], { segments: 32 }), M.steel, { parent: button });
  const mark = new THREE.TorusGeometry(0.0032, 0.0005, 5, 18, Math.PI * 1.6);
  add(mark, M.green, { at: [0, 0.0035, 0], turn: [-Math.PI / 2, 0, -Math.PI * 1.3], parent: button });
  add(box(0.0009, 0.0006, 0.0036, 0.0002, 1), M.green, { at: [0, 0.0036, -0.0026], parent: button });
}

/**
 * The neck, a C seen from the side: up from the cabinet and forward again as a shelf. Each row is one cut
 * through it: back or top side [z, y], front or under side [z, y], half width, radius of the edges there.
 */
const NECK = [
  [-0.1262, 0.8254, 0.0288, 0.8254, 0.0985, 0.02, 0.011],
  [-0.1242, 0.8574, 0.0318, 0.8414, 0.0988, 0.02, 0.011],
  [-0.1207, 0.8964, 0.0378, 0.8519, 0.0995, 0.02, 0.011],
  [-0.1162, 0.9314, 0.0443, 0.8599, 0.1005, 0.02, 0.011],
  [-0.1087, 0.9594, 0.0518, 0.8671, 0.1015, 0.02, 0.011],
  [-0.0952, 0.9779, 0.0598, 0.8742, 0.1022, 0.018, 0.011],
  [-0.0742, 0.9879, 0.0678, 0.8799, 0.1026, 0.016, 0.011],
  [-0.0472, 0.9889, 0.0768, 0.8852, 0.103, 0.013, 0.01],
  [-0.0122, 0.9804, 0.0863, 0.8904, 0.1035, 0.01, 0.01],
  [0.0258, 0.9669, 0.0973, 0.8956, 0.1038, 0.008, 0.009],
  [0.0593, 0.9507, 0.1088, 0.9002, 0.104, 0.006, 0.008],
  [0.0843, 0.9364, 0.1213, 0.904, 0.104, 0.005, 0.007],
  [0.1038, 0.9299, 0.1348, 0.9067, 0.104, 0.005, 0.006],
  [0.1238, 0.9302, 0.1488, 0.9086, 0.104, 0.005, 0.006],
  [0.1478, 0.9346, 0.1628, 0.91, 0.104, 0.005, 0.006],
  [0.1678, 0.938, 0.1753, 0.9106, 0.104, 0.005, 0.006],
];

function buildNeck({ add, group }, M) {
  const cuts = curveThrough(NECK, 3);
  // The shelf ends in two round corners.
  const [round, tip] = [0.036, 0.2143];
  const last = cuts.at(-1);
  for (let i = 1; i <= 9; i++) {
    const angle = (i / 9) * (Math.PI / 2) * 0.995;
    const z = (from) => from + (tip - from) * Math.sin(angle);
    cuts.push([z(last[0]), 0.9387, z(last[2]), 0.9106, 0.104 - round * (1 - Math.cos(angle)), 0.005, 0.006]);
  }
  const ring = ([z0, y0, z1, y1, half, r0, r1]) => {
    const length = Math.hypot(z1 - z0, y1 - y0);
    const [az, ay] = [(z1 - z0) / length, (y1 - y0) / length];
    const put = (x, along) => [x, y0 + ay * along, z0 + az * along];
    const corner = (sx, near) => {
      const r = near ? r1 : r0;
      return Array.from({ length: 6 }, (_, i) => {
        const angle = (i / 5) * (Math.PI / 2);
        const [out, over] = [Math.cos(angle) * r, Math.sin(angle) * r];
        return put(sx * (half - r + out), near ? length - r + over : r - over);
      });
    };
    const line = (from, to, steps) => Array.from({ length: steps - 1 }, (_, i) => from.map((v, k) => v + ((to[k] - v) * (i + 1)) / steps));
    const [a, b, c, d] = [corner(1, true), corner(-1, true).reverse(), corner(-1, false), corner(1, false).reverse()];
    return [...a, ...line(a.at(-1), b[0], 8), ...b, ...line(b.at(-1), c[0], 5), ...c, ...line(c.at(-1), d[0], 8), ...d, ...line(d.at(-1), a[0], 5)];
  };
  const neck = add(skin(cuts.map(ring), { end: true }), M.dark, { name: 'neck' });

  // Two mouldings meet in a fine joint that runs up the side and all the way round the shelf.
  const side = [[-0.0102, 0.8364], [-0.0017, 0.8484], [0.0073, 0.8654], [0.0253, 0.8879], [0.0463, 0.9029], [0.0788, 0.9189], [0.1138, 0.9271], [0.1478, 0.9277], [0.1748, 0.9279]];
  const along = side.map(([z, y]) => meet(neck, [0.3, y, z], [-1, 0, 0]));
  const corner = [25, 50, 75].map((degrees) => {
    const angle = (degrees * Math.PI) / 180;
    const way = [Math.cos(angle), 0, Math.sin(angle)];
    return meet(neck, [0.068 + way[0] * 0.2, 0.9281, 0.1778 + way[2] * 0.2], way.map((v) => -v));
  });
  const half = [...along, ...corner, [0.06, 0.9283, tip]];
  add(tube([...half, ...half.map(([x, y, z]) => [-x, y, z]).reverse()], 0.0007, { segments: 130, radial: 5 }), M.gap);

  // Under the shelf: a shallow recess with a green light at its back edge, and four screws.
  const under = (shape, x, z, material, lift = 0.0008) =>
    add(drape(shape, neck, { direction: [0, 1, 0], lift, at: [x, 0.86, z], turn: [Math.PI / 2, 0, 0] }), material);
  const recess = new THREE.ShapeGeometry(outline([[-0.078, -0.03, 0.03], [0.078, -0.03, 0.03], [0.07, 0.03, 0.03], [-0.07, 0.03, 0.03]]), 6);
  under(recess, 0, 0.1338, M.gap);
  under(sheet(0.07, 0.0026, 8, 1), 0, 0.1063, M.glow, 0.0014);
  for (const [x, z] of [[-0.037, 0.0945], [0.023, 0.0945], [-0.085, 0.168], [0.085, 0.168]]) under(new THREE.CircleGeometry(0.0045, 12), x, z, M.black);

  // The hole the handpiece bar swivels in, with a dark collar.
  const hole = meet(neck, [0.3, ARM.at[1], -0.0625], [-1, 0, 0]);
  add(turned([[0, 0], [0.0128, 0], [0.0138, 0.0012], [0.0138, -0.004]].reverse(), { segments: 28 }), M.gap, { at: hole, turn: [0, 0, -Math.PI / 2] });

  // The white foot of the screen stands on the slope behind the shelf.
  const foot = outline([[0.015, 0.95, 0.002], [0.015, 1.043, 0.004], [-0.039, 1.119, 0.01], [-0.039, 0.967, 0.002]], 0.003);
  const pivot = group({ turn: [0, -Math.PI / 2, 0] });
  add(plate(foot, 0.1, { bevel: 0.003, steps: 2, curve: 4 }), M.trim, { parent: pivot });
  return neck;
}

/** The small silver plate on the front. The real one has a swirl on it, here it is a plain oval. */
async function buildPlate({ add }, M, cabinet) {
  const y = 0.7408;
  // The plate is flat and the front bows out behind it, so it stands a little proud at its ends.
  const [low, high] = [-0.015, 0.015].map((off) => meet(cabinet, [0, y + off, 1], [0, 0, -1])[2]);
  const badge = add(plate(roundRect(0.099, 0.0395, 0.0068), 0.0045, { bevel: 0.0008, steps: 2, curve: 6 }), metal('#c9ccce', 0.42, { metalness: 0.5 }), {
    name: 'plate', at: [0, y, (low + high) / 2 - 0.0009], turn: [Math.atan2(low - high, 0.03), 0, 0],
  });
  const ring = (rx, ry, width) => `<ellipse cx="256" cy="102" rx="${rx}" ry="${ry}" transform="rotate(24 256 102)" fill="none" stroke="#000" stroke-width="${width}"/>`;
  const oval = await ink(ring(112, 54, 7) + ring(74, 34, 5), 512, 204, '#23262a');
  add(drape(sheet(0.0985, 0.0393, 10, 4), badge, { at: [0, y, 0.4], lift: 0.0004 }), oval);
}

/** Two groups of slots on the +x side, eight above and twelve below, all the same distance apart. */
function buildVents({ add }, M, cabinet) {
  const slot = new THREE.ShapeGeometry(roundRect(0.0712, 0.0037, 0.0014), 2);
  const lip = new THREE.ShapeGeometry(roundRect(0.0722, 0.0048, 0.0018), 2);
  const lay = (shape, y, lift) => drape(shape, cabinet, { direction: [-1, 0, 0], lift, at: [0.4, y, -0.0226], turn: [0, Math.PI / 2, 0] });
  const pitch = 0.0158;
  for (const [top, count] of [[0.7596, 8], [0.4269, 12]]) {
    for (let i = 0; i < count; i++) {
      add(lay(lip, top - i * pitch - 0.0004, 0.0004), M.seam);
      add(lay(slot, top - i * pitch, 0.0008), M.gap);
    }
  }
}

/** The height of the top edge of the base: a crest in front and behind, low along the sides. */
const WAVE = [[0, 0.2348], [12, 0.2335], [25, 0.228], [33, 0.2216], [41, 0.2138], [47, 0.208], [60, 0.1985], [75, 0.1959], [90, 0.1955]];
function rim(x, z) {
  const angle = (Math.atan2(Math.abs(x) / 0.186, Math.abs(z) / 0.19) * 180) / Math.PI;
  const i = Math.max(1, WAVE.findIndex(([to]) => angle <= to + 1e-6));
  const [[a, from], [b, to]] = [WAVE[i - 1], WAVE[i]];
  return from + ((to - from) * (angle - a)) / (b - a);
}

/** The dark base with its wavy edge, and the four legs. */
function buildBase({ add }, M) {
  const ring = (inset, height) => {
    const points = plan(
      { w: 0.1838 - inset, wb: 0.18 - inset, zf: 0.193 - inset, zb: -0.188 + inset, rf: 0.068 - inset * 0.6, rb: 0.058 - inset * 0.6, bow: 0.024, bowBack: 0.018 },
      { corner: 9, front: 20, side: 10 },
    );
    return points.map(([x, z]) => [x, height(x, z), z]);
  };
  const below = (down) => (x, z) => rim(x, z) - down;
  add(
    skin([
      ring(0.004, () => 0.1125), ring(0.001, () => 0.1133), ring(0, () => 0.116), ring(0, () => 0.155), ring(0.0004, below(0.01)),
      ring(0.0014, below(0.0045)), ring(0.0038, below(0.0012)), ring(0.0068, below(0)), ring(0.0094, below(0.0008)),
    ], { start: true }),
    M.dark,
    { name: 'base' },
  );
  add(skin([ring(0.0094, below(0.0008)), ring(0.0102, below(0.003)), ring(0.0145, below(0.006))]), M.gap);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      // Built along the line from the middle of the base to the castor, then turned into place.
      const way = Math.atan2(sx * 0.066, sz * 0.072);
      const [half, inner] = [0.0265, -0.09];
      const around = (inset, height) => {
        const r = half - inset;
        const points = [];
        for (let i = 0; i <= 12; i++) {
          const angle = (i / 12) * Math.PI;
          points.push([Math.cos(angle) * r, Math.sin(angle) * r]);
        }
        for (let i = 1; i <= 4; i++) points.push([-r, (inner * i) / 4]);
        for (let i = 1; i < 4; i++) points.push([-r + (r * i) / 2, inner]);
        for (let i = 4; i >= 1; i--) points.push([r, (inner * i) / 4]);
        return points.map(([x, z]) => [x, height(z, x), z]);
      };
      // Crowned towards the body, so that it meets the round corner of the base in one line.
      const top = (z, x) => Math.min(0.178, 0.1525 + (half - z) * 0.36) + 0.0045 * (1 - (x / half) ** 2) * Math.min(1, Math.max(0, -z / 0.04));
      add(
        skin([
          around(0.003, () => LEG), around(0.0007, () => LEG + 0.0008), around(0, () => LEG + 0.003), around(0.0004, (z, x) => top(z, x) - 0.0065),
          around(0.0014, (z, x) => top(z, x) - 0.0028), around(0.0036, (z, x) => top(z, x) - 0.0006), around(0.0065, top),
        ], { start: true, end: true }),
        M.dark,
        { at: [sx * STEM[0], 0, sz * STEM[1]], turn: [0, way, 0] },
      );
    }
  }
}

/** The tablet-shaped screen: a front slab and a back shell, both open at the two grips. */
async function buildScreen({ add, group }, M) {
  const head = group({ at: SCREEN.at, turn: [-SCREEN.tilt, 0, 0] });
  // Right half of the outline, from the top down. Every edge bows out a little.
  const edge = [
    [0.04, 0.1304], [0.08, 0.1297], [0.118, 0.1282], [0.1455, 0.1258], [0.1638, 0.1192], [0.1763, 0.1078], [0.1828, 0.0932], [0.1855, 0.0765], [0.1868, 0.05],
    [0.1871, 0.02], [0.1872, -0.012], [0.1863, -0.042], [0.1843, -0.067], [0.1802, -0.089], [0.1718, -0.1068], [0.157, -0.1178], [0.135, -0.1228], [0.108, -0.1252],
    [0.06, -0.1284],
  ];
  const all = [[0, 0.1306], ...edge, [0, -0.1297], ...edge.map(([x, y]) => [-x, y]).reverse()];
  const fine = new THREE.CatmullRomCurve3(all.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getSpacedPoints(720).slice(0, -1);
  // Points close together round the corners, far apart along the edges.
  const loop = [fine[0]];
  for (let i = 1; i + 1 < fine.length; i++) {
    const [a, b] = [fine[i].clone().sub(loop.at(-1)), fine[i + 1].clone().sub(fine[i])];
    if (a.angleTo(b) > 0.045 || a.length() > 0.045) loop.push(fine[i]);
  }
  const body = (scaleX, scaleY) => new THREE.Shape(loop.map(({ x, y }) => new THREE.Vector2(x * scaleX, y * scaleY)).reverse());
  const grip = (side, grow) => {
    const hole = new THREE.Path();
    const [half, top, bottom] = [0.0106 + grow, 0.0667, -0.0606];
    const bend = (y) => 0.1496 + 0.0018 * (1 - ((y - 0.003) / 0.064) ** 2);
    const points = [];
    for (let i = 0; i <= 8; i++) points.push([bend(top) + half * Math.cos((i / 8) * Math.PI), top + half * Math.sin((i / 8) * Math.PI)]);
    for (let i = 1; i < 6; i++) points.push([bend(top + ((bottom - top) * i) / 6) - half, top + ((bottom - top) * i) / 6]);
    for (let i = 0; i <= 8; i++) points.push([bend(bottom) - half * Math.cos((i / 8) * Math.PI), bottom - half * Math.sin((i / 8) * Math.PI)]);
    for (let i = 5; i > 0; i--) points.push([bend(top + ((bottom - top) * i) / 6) + half, top + ((bottom - top) * i) / 6]);
    hole.setFromPoints(points.map(([x, y]) => new THREE.Vector2(side * x, y)));
    return hole;
  };
  const front = body(1, 1);
  front.holes.push(grip(-1, 0), grip(1, 0), roundRect(SCREEN.width, SCREEN.height, 0.0012, THREE.Path));
  add(plate(front, 0.0115, { bevel: 0.0032, steps: 3, curve: 2 }), M.white, { at: [0, 0, -0.00575], parent: head, name: 'housing' });
  const shellBack = body(0.962, 0.945);
  shellBack.holes.push(grip(-1, 0.0004), grip(1, 0.0004));
  add(plate(shellBack, 0.0235, { bevel: 0.0055, steps: 3 }), M.trim, { at: [0, 0, -0.01775], parent: head });
  // The electronics bulge out behind, between the grips.
  add(plate(roundRect(0.25, 0.19, 0.03), 0.026, { bevel: 0.009, steps: 3, curve: 6 }), M.trim, { at: [0, 0.002, -0.03], parent: head });

  add(sheet(SCREEN.width + 0.0008, SCREEN.height + 0.0008, 8, 8), display(await screenPicture(), 0.95), { at: [0, 0, -0.0042], parent: head, name: 'screen' });
}

/** The start page as on the photos of the unit, redrawn: the same fields and values, no brand. */
function screenPicture() {
  const text = (x, y, size, words, { fill = '#ffffff', weight = 600, anchor = 'middle' } = {}) =>
    `<text x="${x}" y="${y}" font-family="Arial" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${words}</text>`;
  const label = (x, y, words) => text(x, y, 25, words, { fill: '#a9e2fb', anchor: 'start' });
  const key = (x, y, width, height, words, size = 34, fill = 'url(#key)') =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="18" fill="${fill}" stroke="#0a1c30" stroke-width="2"/>${text(x + width / 2, y + height * 0.68, size, words)}`;
  return paint(
    `<defs>
      <linearGradient id="back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b4377"/><stop offset=".16" stop-color="#4d90c4"/><stop offset=".5" stop-color="#7db4dc"/><stop offset=".8" stop-color="#2d6fa8"/><stop offset="1" stop-color="#0c2f55"/></linearGradient>
      <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f6cad"/><stop offset="1" stop-color="#08417c"/></linearGradient>
      <linearGradient id="key" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb6c8"/><stop offset=".42" stop-color="#2c4257"/><stop offset=".5" stop-color="#0a121c"/><stop offset="1" stop-color="#05090f"/></linearGradient>
      <linearGradient id="value" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9dff2"/><stop offset=".45" stop-color="#2f9ad0"/><stop offset="1" stop-color="#0a3e70"/></linearGradient>
      <linearGradient id="ready" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b77ad8"/><stop offset=".5" stop-color="#8b3fbb"/><stop offset="1" stop-color="#672495"/></linearGradient>
    </defs>
    <rect width="1024" height="768" fill="url(#back)"/>
    <rect x="52" y="36" width="76" height="34" rx="13" fill="#dcebf6"/>
    <path d="M52 92H960" stroke="#7fd4f5" stroke-width="3"/>
    <path d="M114 300C114 196 176 142 272 142H640Q668 142 668 170V588Q668 622 636 622H146Q114 622 114 590Z" fill="url(#panel)"/>
    ${label(158, 244, 'Power Level')}
    <rect x="152" y="264" width="246" height="142" rx="36" fill="url(#value)" stroke="#9fe0fa" stroke-width="5"/>
    ${text(275, 366, 92, '06', { weight: 700 })}
    ${label(156, 448, 'Count')}
    <rect x="152" y="458" width="236" height="42" rx="14" fill="#07111c"/>${text(270, 490, 30, '00000000')}
    ${label(156, 540, 'Adsorb')}
    <rect x="152" y="550" width="236" height="42" rx="14" fill="#07111c"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${178 + i * 32}" y="561" width="14" height="20" rx="3" fill="${i < 3 ? '#35b8ef' : '#33465a'}"/>`).join('')}
    ${label(470, 192, 'Needle Length')}${key(470, 204, 168, 84, 'Off', 38)}
    ${label(470, 338, 'Operation')}${key(470, 350, 168, 84, 'Touch', 36)}
    ${label(470, 484, 'Repeat Time')}${key(470, 496, 168, 84, 'OFF', 38)}
    ${label(716, 214, 'Sound')}<rect x="708" y="228" width="268" height="52" rx="22" fill="#0a131e"/><rect x="796" y="228" width="90" height="52" fill="url(#ready)"/>
    ${text(752, 263, 26, 'Low')}${text(841, 263, 26, 'Mid')}${text(930, 263, 26, 'High')}
    ${label(716, 356, 'Needle tip')}<path d="M730 370H842V422H730Q708 422 708 396T730 370Z" fill="#c99a3c"/><path d="M842 370H954Q976 370 976 396T954 422H842Z" fill="#0a131e"/>
    ${text(778, 405, 26, 'On')}${text(908, 405, 26, 'Off')}
    ${label(716, 496, 'Standby / Ready')}${key(708, 510, 268, 84, 'STANDBY', 38, 'url(#ready)')}
    <path d="M70 768V712Q70 682 100 682H924Q954 682 954 712V768Z" fill="#050b13" stroke="#2a7f8c" stroke-width="3"/>
    ${['Memory1', 'Memory2', 'Memory3', 'Memory4', 'Save'].map((words, i) => text(168 + i * 174, 736, 29, words, i === 4 ? { fill: '#7fd4f5' } : {})).join('')}`,
    1024,
    768,
  );
}

/** The swivelling bar with both handpieces in their holders. Returns where the hoses begin and a point on each cap. */
function buildArm({ add, group }, M) {
  const arm = group({ at: ARM.at, turn: [0, ARM.swing, 0] });
  const lying = { turn: [0, 0, -Math.PI / 2], parent: arm };
  add(cylinder(0.0084, 0.06, { segments: 24, chamfer: 0.0006 }), M.bar, { at: [-0.038, 0, 0], ...lying });
  add(cylinder(0.01, 0.2485, { segments: 28, chamfer: 0.0014 }), M.bar, { at: [0.1135, 0, 0], ...lying });
  add(cylinder(0.0101, 0.0008, { segments: 28, chamfer: 0.0001 }), M.gap, { at: [-0.0108, 0, 0], ...lying });
  add(cylinder(0.0058, 0.006, { segments: 20, chamfer: 0.0008 }), M.steel, { at: [0, 0, 0.0085], turn: [Math.PI / 2, 0, 0], parent: arm });

  const caps = {
    blue: {
      cover: clear('#1a78ea', 0.42, { roughness: 0.06 }), ring: metal('#1c66cf', 0.36, { metalness: 0.45 }), dot: matte('#58b4ef', 0.4),
      block: matte('#35c3ec', 0.5), board: matte('#12807c', 0.5), disc: matte('#4bbde0', 0.5), pins: 7, rim: false,
    },
    clear: {
      cover: clear('#dfeaf2', 0.26, { roughness: 0.05 }), ring: metal('#c4c8cc', 0.38, { metalness: 0.5 }), dot: matte('#f2d21f', 0.45),
      block: matte('#f4f6f6', 0.5), board: matte('#2c9a68', 0.5), disc: matte('#e6eae8', 0.5), pins: 5, rim: true,
    },
  };
  const outlet = {};
  for (const [name, x] of [['blue', 0.114], ['clear', 0.211]]) {
    buildHolder(add, M, arm, x - 0.003);
    const hand = group({ at: [x, 0, -0.0672], parent: arm });
    buildHandpiece(add, M, hand, caps[name]);
    const point = (y, z) => hand.localToWorld(new THREE.Vector3(0, y, z)).toArray();
    outlet[name] = { hose: point(-0.0706, 0), tip: point(0.1545, 0.0172) };
  }
  return outlet;
}

/** A bent white sheet: a plate against the bar, with two shelves that fork around the handpiece. */
function buildHolder(add, M, parent, x) {
  const [width, height, thick, middle] = [0.066, 0.0745, 0.0032, -0.0022];
  const plateZ = -0.0278;
  add(plate(roundRect(width, height, 0.005), thick, { bevel: 0.0012, steps: 2, curve: 5 }), M.grip, { at: [x, middle, plateZ - thick / 2], parent });
  // Drawn from above: the fork opens to the back.
  const fork = new THREE.Shape();
  const [half, back, slot] = [width / 2, -0.077, 0.0232];
  fork.moveTo(-half, 0).lineTo(half, 0).lineTo(half, back + 0.005).quadraticCurveTo(half, back, half - 0.0045, back);
  fork.quadraticCurveTo(slot + 0.0015, back, slot + 0.0005, back + 0.006).lineTo(slot, -0.0418).absarc(0, -0.0418, slot, 0, Math.PI, false);
  fork.lineTo(-slot - 0.0005, back + 0.006).quadraticCurveTo(-slot - 0.0015, back, -half + 0.0045, back).quadraticCurveTo(-half, back, -half, back + 0.005).closePath();
  for (const up of [-1, 1]) {
    add(plate(fork, thick, { bevel: 0.0011, steps: 2, curve: 8 }), M.grip, {
      at: [x, middle + up * (height / 2 - thick / 2), plateZ - 0.0006], turn: [Math.PI / 2, 0, 0], scale: [1, 1, 1], parent,
    });
  }
  add(plate(roundRect(0.0262, 0.038, 0.005), 0.021, { bevel: 0.0022, steps: 2, curve: 5 }), M.steel, { at: [x + 0.0005, -0.0015, -0.0235], parent });
}

/** Radius of the white grip at each height, from the axis of the bar. */
const GRIP = [[0.1237, 0.0208], [0.1164, 0.0211], [0.1034, 0.0217], [0.0884, 0.0224], [0.0734, 0.0229], [0.0584, 0.0229], [0.0434, 0.0225], [0.0284, 0.0218], [0.0084, 0.0214], [-0.0216, 0.0213], [-0.0356, 0.0211]];
const gripRadius = (y) => {
  const i = Math.max(1, GRIP.findIndex(([at]) => y >= at));
  const [[a, from], [b, to]] = [GRIP[i - 1], GRIP[i]];
  return from + ((to - from) * (y - a)) / (b - a);
};

/** One handpiece, standing. Heights count from the axis of the bar. */
function buildHandpiece(add, M, parent, kind) {
  const put = (y, rest = {}) => ({ at: [0, y, 0], parent, ...rest });

  add(turned([[0.014, -0.0438], [0.0185, -0.0432], [0.0203, -0.0406], ...[...GRIP].reverse().map(([y, r]) => [r, y]), [0.0203, 0.1242]], { segments: 40, crease: 0.8 }), M.grip, put(0));
  // Three groups of four raised lines. They dip on the side where the hand closes.
  for (const top of [0.1149, 0.0899, 0.0649]) {
    for (let i = 0; i < 4; i++) {
      const points = Array.from({ length: 40 }, (_, k) => {
        const angle = (k / 40) * Math.PI * 2;
        const off = Math.abs(((angle + Math.PI) % (Math.PI * 2)) - Math.PI) / 0.1584;
        const dip = off < 1 ? (0.5 + 0.5 * Math.cos(off * Math.PI)) * (0.0052 - i * 0.0006) : 0;
        const y = top - i * 0.0036 - dip;
        const r = gripRadius(y) - 0.0006;
        return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      });
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 36, 0.0011, 4, true), M.grip, { parent });
    }
  }
  // The thumb rest: a shallow oval outlined on the lower part, half hidden by the holder.
  const ringPoints = Array.from({ length: 20 }, (_, k) => {
    const t = (k / 20) * Math.PI * 2;
    const [angle, y] = [Math.cos(t) * 0.5, 0.0044 + Math.sin(t) * 0.022];
    const r = gripRadius(y) - 0.0006;
    return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
  });
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringPoints, true), 32, 0.001, 4, true), M.grip, { parent });

  // Anodised ring with the dot that has to line up with the one on the cap.
  add(turned([[0.0204, 0.1237], [0.0211, 0.1241], [0.0212, 0.1359], [0.0206, 0.1367], [0.019, 0.1369]], { segments: 40 }), kind.ring, put(0));
  const dot = add(new THREE.CircleGeometry(0.0031, 16), kind.dot, { at: [0.02135, 0.1299, 0], turn: [0, Math.PI / 2, 0], parent });
  dot.name = 'dot';

  // Inside the cap: a white disc, the circuit board, the needle block and its four springs.
  add(turned([[0, 0.1369], [0.0192, 0.1369], [0.0192, 0.1389], [0, 0.1396]], { segments: 28 }), kind.disc, put(0));
  add(cylinder(0.0172, 0.0014, { segments: 28, chamfer: 0.0002 }), kind.board, put(0.142));
  add(box(0.0125, 0.0105, 0.0125, 0.0012, 2), kind.block, put(0.1479));
  for (const turn of [0, 1, 2, 3]) {
    const angle = (turn * Math.PI) / 2 + Math.PI / 4;
    const at = [Math.cos(angle) * 0.0118, 0, Math.sin(angle) * 0.0118];
    add(cylinder(0.0021, 0.0095, { segments: 10 }), kind.block, { at: [at[0], 0.1474, at[2]], parent });
  }
  const spread = kind.pins === 7 ? 0.0118 : 0.0092;
  const pin = new THREE.CylinderGeometry(0.00022, 0.00022, 0.0157, 4, 1, true);
  for (let i = 0; i < kind.pins; i++) {
    for (let k = 0; k < kind.pins; k++) {
      const at = [(i / (kind.pins - 1) - 0.5) * spread, 0.161, (k / (kind.pins - 1) - 0.5) * spread];
      add(pin, M.gold, { at, parent });
    }
  }

  // The cap itself: round where it meets the ring, square at the tip.
  const cover = [
    [0.1367, 0.0424, 0.0212], [0.1389, 0.0424, 0.0212], [0.1429, 0.0418, 0.0205], [0.1482, 0.0398, 0.018], [0.1539, 0.0356, 0.0138], [0.1589, 0.0304, 0.0095],
    [0.1634, 0.0248, 0.0062], [0.1669, 0.0202, 0.0045], [0.1686, 0.0184, 0.004],
  ];
  const ring = ([y, width, r]) => squareRing(width / 2, r).map(([a, b]) => [a, y, b]);
  const rings = cover.map(ring);
  if (kind.rim) rings.push(ring([0.1716, 0.0184, 0.004]), ring([0.172, 0.0176, 0.0036]), ring([0.1716, 0.0166, 0.0032]), ring([0.1688, 0.0162, 0.003]));
  else rings.push(ring([0.1692, 0.0172, 0.0035]));
  add(skin(rings, { end: true }), kind.cover, { parent, name: 'cap' });

  // Metal end piece and the taper the hose leaves from.
  add(turned([[0, -0.0421], [0.0122, -0.0421], [0.0122, -0.0571], [0.0109, -0.0576], [0.0075, -0.0731], [0, -0.0731]].reverse(), { segments: 28 }), M.steel, put(0));
}

/** A square with round corners as [x, z] points, in the order `skin` wants. */
function squareRing(half, radius, corner = 6, side = 3) {
  const points = [];
  for (let c = 0; c < 4; c++) {
    const turn = (c * Math.PI) / 2;
    const spin = ([x, z]) => [x * Math.cos(turn) - z * Math.sin(turn), x * Math.sin(turn) + z * Math.cos(turn)];
    for (let i = 0; i <= corner; i++) {
      const angle = (i / corner) * (Math.PI / 2);
      points.push(spin([half - radius + Math.cos(angle) * radius, half - radius + Math.sin(angle) * radius]));
    }
    for (let i = 1; i < side; i++) points.push(spin([(half - radius) * (1 - (2 * i) / side), half]));
  }
  return points;
}

/** The two hoses. Their upper parts follow the photos, the sockets at the back are assumed. */
function buildHoses({ add }, M, arm) {
  const paths = {
    blue: [
      [0.2332, 0.7762, -0.1385], [0.2328, 0.7418, -0.1368], [0.235, 0.7067, -0.1366], [0.2389, 0.6716, -0.1357], [0.2434, 0.6366, -0.1342], [0.2478, 0.6017, -0.1318],
      [0.2515, 0.5662, -0.1288], [0.2546, 0.5318, -0.1238], [0.2565, 0.4976, -0.1178], [0.2573, 0.4628, -0.1118], [0.2576, 0.4289, -0.1062], [0.256, 0.3945, -0.1],
      [0.25, 0.3612, -0.0905], [0.2365, 0.3292, -0.0775], [0.2155, 0.2985, -0.0695], [0.2005, 0.279, -0.0775], [0.1905, 0.2695, -0.0965], [0.182, 0.2655, -0.1225],
      [0.1685, 0.266, -0.1515], [0.15, 0.27, -0.176], [0.134, 0.2765, -0.1835], [0.1265, 0.281, -0.1745], [0.125, 0.2825, -0.1615],
    ],
    clear: [
      [0.3352, 0.7762, -0.1395], [0.3345, 0.7417, -0.1345], [0.3339, 0.7066, -0.1312], [0.3335, 0.672, -0.1282], [0.3334, 0.6369, -0.1249], [0.3335, 0.6024, -0.1221],
      [0.3341, 0.5674, -0.1194], [0.3348, 0.5325, -0.1159], [0.3356, 0.4979, -0.1112], [0.3356, 0.4636, -0.1042], [0.334, 0.4303, -0.0975], [0.3299, 0.3963, -0.0905],
      [0.3226, 0.3624, -0.0835], [0.3115, 0.3293, -0.0735], [0.293, 0.298, -0.0625], [0.265, 0.2675, -0.0545], [0.2355, 0.2425, -0.0575], [0.2125, 0.2255, -0.073],
      [0.197, 0.2185, -0.0965], [0.186, 0.218, -0.1235], [0.17, 0.222, -0.1535], [0.149, 0.2295, -0.1785], [0.125, 0.237, -0.1885], [0.102, 0.2425, -0.186], [0.088, 0.2445, -0.1745],
      [0.085, 0.245, -0.1615],
    ],
  };
  for (const [name, path] of Object.entries(paths)) {
    add(tube([arm[name].hose, ...path], 0.0064, { segments: 92, radial: 10 }), M.hose, { name: 'hose' });
    const [x, y, z] = path.at(-1);
    add(turned([[0.0125, -0.006], [0.0125, 0.003], [0.0108, 0.0045], [0.0092, 0.005], [0.0086, 0.013], [0.0066, 0.0148]], { segments: 24 }), M.black, {
      at: [x, y, z + 0.0035], turn: [-Math.PI / 2, 0, 0],
    });
  }
}

/** Castors with two wheels each, all turned a little differently, as on the photos. */
function buildCastors({ add, group }, M) {
  const turned30 = { segments: 32, crease: 0.6 };
  const tyre = turned([[0.029, -0.0088], [0.0395, -0.0088], [0.0422, -0.0066], [0.043, -0.003], [0.043, 0.003], [0.0422, 0.0066], [0.0395, 0.0088], [0.0335, 0.0092], [0.0325, 0.008]], turned30);
  const disc = turned([[0.0328, 0.0078], [0.0322, 0.0096], [0.026, 0.0108], [0, 0.0116]], turned30);
  const inner = turned([[0, -0.0078], [0.0295, -0.0078]], { segments: 24 });
  const spacing = 0.0203;
  const trail = 0.029;
  // Seen from the side, as [backwards, up]: the fork hangs from the collar and wraps the axle.
  const arc = Array.from({ length: 9 }, (_, i) => {
    const angle = ((62 - i * 21) * Math.PI) / 180;
    return [trail + Math.cos(angle) * 0.037, WHEEL + Math.sin(angle) * 0.037, 0.004];
  });
  const fork = plate(outline([[-0.0165, 0.082, 0.003], [0.019, 0.0825, 0.004], ...arc, [-0.008, 0.05, 0.012], [-0.0165, 0.068, 0.008]]), 0.0226, { bevel: 0.0022, steps: 2, curve: 3 });
  place(fork, { turn: [0, -Math.PI / 2, 0] });

  let spot;
  for (const [sx, sz, heading, brake] of [[-1, 1, -39, true], [1, 1, 26, true], [1, -1, 7, false], [-1, -1, -14, false]]) {
    const parent = group({ at: [sx * STEM[0], 0, sz * STEM[1]], turn: [0, (heading * Math.PI) / 180, 0] });
    for (const side of [-1, 1]) {
      const at = { at: [side * spacing, WHEEL, trail], turn: [0, 0, -side * (Math.PI / 2)], parent };
      add(tyre, M.tyre, at);
      add(inner, M.tyre, at);
      add(disc, M.trim, at);
    }
    add(fork, M.trim, { parent });
    add(cylinder(0.0182, 0.0155, { segments: 28, chamfer: 0.0025 }), M.trim, { at: [0, 0.0857, 0], parent });
    add(smooth(new THREE.CylinderGeometry(0.0122, 0.0122, 0.0098, 6), 0.3), M.steel, { at: [0, 0.0972, 0], turn: [0, 0.3, 0], parent });
    add(cylinder(0.0098, 0.013, { segments: 18, chamfer: 0.0008 }), M.black, { at: [0, 0.108, 0], parent });
    if (brake) {
      const lever = outline([
        [trail + 0.036, 0.0405, 0.002], [trail + 0.049, 0.0435, 0.004], [trail + 0.064, 0.034, 0.002], [trail + 0.061, 0.0295, 0.002], [trail + 0.0485, 0.0375, 0.004],
        [trail + 0.0465, 0.026, 0.006], [trail + 0.037, 0.008, 0.004], [trail + 0.031, 0.0125, 0.004],
      ]);
      add(place(plate(lever, 0.0235, { bevel: 0.0012, steps: 1, curve: 4 }), { turn: [0, -Math.PI / 2, 0] }), M.tyre, { parent });
      add(box(0.0125, 0.005, 0.006, 0.001, 1), M.gap, { at: [0, 0.0435, trail + 0.0355], parent });
    }
    if (sx === 1 && sz === 1) spot = parent.localToWorld(new THREE.Vector3(spacing, WHEEL + 0.0215, trail + 0.0372)).toArray();
  }
  return spot;
}
