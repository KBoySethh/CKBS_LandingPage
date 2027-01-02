/**
 * Mxsella Time Belle Pro (MXSELLA-C1): the table-top head unit on its trolley.
 *
 * The sizes come from solving the cameras of the front photo and the photo of the +x side together, with
 * the 13.3 inch screen as the ruler. The third photo ("Time belle pro.png") is a mirror image of the +x
 * side. Page 5 of the manual confirms the layout: the gun-shaped handpiece hangs on the right as seen
 * from the front, the ultrasound handpiece on the left.
 *
 * No photo shows the -x side or the back of the trolley. They are kept plain: no pocket and no orange
 * patch on the -x side, a service panel at the back. The sockets of the head unit follow the manual.
 * The plug has no OPEN/LOCK knob, because the photos from CKBS show a smooth top.
 */
// CONFIRM: height 1.23 m. Not printed. Measured from the black glass of the 13.3 inch screen (294 x 166 mm
// lit area, about 302 mm wide with its border). The manual only prints a packing size for the head unit.
import { box, cylinder, display, ink, loft, machine, matte, metal, outline, paint, place, plate, ribbed, roundRect, sheet, shell, smooth, THREE, tube, turned } from './kit.mjs';

const { PI, sin, cos, tan, abs, hypot, min, max, sqrt, sign } = Math;

// --- Sizes -------------------------------------------------------------------------------------------

/** The black glass. `tilt` is how far it leans back from upright. */
const GLASS = { width: 0.302, height: 0.1815, y: 1.085, z: -0.006, tilt: 0.5154 };
/** The white face folds forward under the screen into the lip, which slopes down to the front. */
const FOLD = { at: -0.1075, radius: 0.035, slope: 0.47 };
/** Outline of the white face, measured along its surface from the middle of the screen. */
const FACE = {
  half: 0.169,
  top: { from: 0.058, high: 0.1107, power: 2.3 },
  bottom: { from: -0.066, high: 0.2215, power: 1.8 },
  rim: 0.0125,
  thick: 0.018,
};

const SHELL = { half: 0.166, bottom: 0.867, back: -0.243, corner: 0.085, upperBack: -0.147 };
const TRAY = { width: 0.333, bottom: 0.8235, top: 0.851, front: 0.155, back: -0.2644 };
const CABINET = { half: 0.1632, front: 0.1084, bottom: 0.1368, corner: 0.034 };
/** Lower and upper edge of each drawer. */
const DRAWERS = [[0.609, 0.7387], [0.4597, 0.5893]];
const DRAWER = { half: 0.1671, front: 0.111, back: 0.05, corner: 0.0355 };
const PANEL = { inner: 0.1645, outer: 0.178 };
const FOOT = { x: 0.1895, z: 0.187, radius: 0.0335 };

/** Where the two handpieces hang. `rim` is the top of the cup. */
const GUN = { x: 0.2375, z: -0.0502, rim: 1.0077 };
const SLIM = { x: -0.235, z: -0.0463, rim: 1.0164 };

// --- Helpers -----------------------------------------------------------------------------------------

/** A skin over rows of points. It faces along (next point) x (next row), or the other way with `flip`. */
function skin(rows, { closed = false, flip = false, crease = 0.5 } = {}) {
  const across = rows[0].length;
  const index = [];
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let i = 0; i < (closed ? across : across - 1); i++) {
      const j = (i + 1) % across;
      const [a, b, c, d] = [r * across + i, r * across + j, (r + 1) * across + i, (r + 1) * across + j];
      if (flip) index.push(a, c, b, b, c, d);
      else index.push(a, b, c, b, d, c);
    }
  }
  return surface(rows.flat(2), index, crease);
}

/** Triangles from a list of points. Those that have shrunk to a line are left out. */
function surface(positions, index, crease = 0) {
  const at = (i) => positions.slice(i * 3, i * 3 + 3).join();
  const solid = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.slice(i, i + 3);
    if (at(a) !== at(b) && at(b) !== at(c) && at(c) !== at(a)) solid.push(a, b, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(solid);
  geometry.computeVertexNormals();
  return crease ? smooth(geometry, crease) : geometry;
}

/** A flat shape whose points are then moved by `to`, which gets x and y and returns [x, y, z]. */
function bent(points, to, hole) {
  const toVectors = (line) => line.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(toVectors(points));
  if (hole) shape.holes.push(new THREE.Path(toVectors(hole)));
  const geometry = new THREE.ShapeGeometry(shape);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...to(position.getX(i), position.getY(i)));
  geometry.computeVertexNormals();
  return geometry;
}

/** `count` points spread evenly along a line of points. */
function spread(points, count, closed = false) {
  const line = closed ? [...points, points[0]] : points;
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far.at(-1) + hypot(...line[i].map((v, k) => v - line[i - 1][k])));
  let at = 0;
  return Array.from({ length: count }, (_, n) => {
    const want = (far.at(-1) * n) / (closed ? count : count - 1);
    while (at + 2 < line.length && far[at + 1] < want) at++;
    const share = (want - far[at]) / (far[at + 1] - far[at] || 1);
    return line[at].map((v, k) => v + (line[at + 1][k] - v) * share);
  });
}

/** Moves every point of a 2D line sideways: outwards when the line runs anticlockwise. */
function grow(points, by, closed = true) {
  const n = points.length;
  return points.map((point, i) => {
    const before = points[closed ? (i - 1 + n) % n : max(i - 1, 0)];
    const after = points[closed ? (i + 1) % n : min(i + 1, n - 1)];
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const length = hypot(dx, dy) || 1;
    return [point[0] + (dy / length) * by, point[1] - (dx / length) * by];
  });
}

/** Part of a ring turned around y, for the cups: `section` is a closed line of [radius, y], anticlockwise. */
function ringPart(section, from, to, segments = 30) {
  const rows = section.map(([r, y]) =>
    Array.from({ length: segments + 1 }, (_, i) => {
      const angle = from + ((to - from) * i) / segments;
      return [sin(angle) * r, y, cos(angle) * r];
    }),
  );
  const faces = THREE.ShapeUtils.triangulateShape(section.map(([r, y]) => new THREE.Vector2(r, y)), []);
  const end = (i) => surface(rows.flatMap((row) => row[i]), faces.flatMap(([a, b, c]) => (i === 0 ? [a, c, b] : [a, b, c])));
  return [skin([...rows, rows[0]], { crease: 0.6 }), end(0), end(segments)];
}

/** A smooth line through [position, value] pairs, listed from high to low positions. */
function through(pairs, at) {
  if (at >= pairs[0][0]) return pairs[0][1];
  const slope = (k) => (k <= 0 || k >= pairs.length - 1 ? 0 : (pairs[k + 1][1] - pairs[k - 1][1]) / (pairs[k - 1][0] - pairs[k + 1][0]));
  for (let i = 1; i < pairs.length; i++) {
    const [[a, from], [b, to]] = [pairs[i - 1], pairs[i]];
    if (at < b) continue;
    const t = (a - at) / (a - b);
    const bend = (1 - t) * slope(i - 1) - t * slope(i);
    return from + (to - from) * t * t * (3 - 2 * t) + t * (1 - t) * (a - b) * bend;
  }
  return pairs.at(-1)[1];
}

// --- The white face ----------------------------------------------------------------------------------

/** Steepness of the screen part, and where the fold starts and ends along the surface. */
const STEEP = PI / 2 - GLASS.tilt;
const FOLD_START = FOLD.at + FOLD.radius * tan((STEEP - FOLD.slope) / 2);
const FOLD_END = FOLD_START - FOLD.radius * (STEEP - FOLD.slope);

/** A point on the face: `s` runs up the surface from the middle of the screen, `out` stands off from it. */
function onFace(x, s, out = 0) {
  const slope = s >= FOLD_START ? STEEP : s <= FOLD_END ? FOLD.slope : STEEP - (FOLD_START - s) / FOLD.radius;
  const flat = max(s, FOLD_START);
  let y = GLASS.y + flat * sin(STEEP);
  let z = GLASS.z - flat * cos(STEEP);
  if (s < FOLD_START) {
    y += FOLD.radius * (cos(STEEP) - cos(slope));
    z += FOLD.radius * (sin(STEEP) - sin(slope));
  }
  if (s < FOLD_END) {
    y -= (FOLD_END - s) * sin(FOLD.slope);
    z += (FOLD_END - s) * cos(FOLD.slope);
  }
  return [x, y + cos(slope) * out, z + sin(slope) * out];
}

/** The right half of the outline of the face as [x, s]: from the widest point up, or from there down. */
function outlinePart({ from, high, power }, up, steps = 400) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i / steps) * (PI / 2);
    return [FACE.half * cos(angle) ** (2 / power), from + up * high * sin(angle) ** (2 / power)];
  });
}

/** The whole outline, anticlockwise as seen from the front, starting at the middle of the bottom. */
function faceOutline(count) {
  const right = [...outlinePart(FACE.bottom, -1).reverse(), ...outlinePart(FACE.top, 1)];
  const left = right.slice(1, -1).reverse().map(([x, s]) => [-x, s]);
  return spread([...right, ...left], count, true);
}

function buildFace({ add }, { white, seam, glass }, screen) {
  const loop = faceOutline(144);
  // From the flat face over a fine step and a wide soft bevel to the edge, and a little way behind it.
  const edge = [
    [FACE.rim, 0], [FACE.rim - 0.0006, -0.0012], [0.0105, -0.0014], [0.0075, -0.0026], [0.0045, -0.0054],
    [0.002, -0.0093], [0.0005, -0.0135], [0, -FACE.thick], [0.004, -FACE.thick - 0.0005],
  ];
  const rim = edge.map(([inset, out]) => grow(loop, -inset).map(([x, s]) => onFace(x, s, out)));
  add(skin(rim, { closed: true, flip: true, crease: 0.42 }), white, { name: 'face' });

  // The face is flat above the fold, curved in it, and flat again on the lip.
  const inner = grow(loop, -FACE.rim);
  const right = inner.slice(0, inner.length / 2);
  const widthAt = (s) => {
    const i = right.findIndex((point, k) => point[1] <= s && right[k + 1]?.[1] > s);
    const [a, b] = [right[i], right[i + 1]];
    return a[0] + ((b[0] - a[0]) * (s - a[1])) / (b[1] - a[1]);
  };
  const [upper, lower] = [widthAt(FOLD_START), widthAt(FOLD_END)];
  const well = wellOutline();
  add(bent([[upper, FOLD_START], ...inner.filter(([, s]) => s > FOLD_START), [-upper, FOLD_START]], onFace), white);
  const firstOnLip = inner.findIndex(([, s], i) => i > inner.length / 2 && s < FOLD_END);
  const lip = [...inner.slice(firstOnLip), ...inner.slice(0, inner.findIndex(([, s]) => s > FOLD_END))];
  add(bent([...lip, [lower, FOLD_END], [-lower, FOLD_END]], (x, s) => onFace(x, s), well), white);
  const fold = Array.from({ length: 11 }, (_, i) => {
    const s = FOLD_START + ((FOLD_END - FOLD_START) * i) / 10;
    return [-1, 1].map((side) => onFace(side * widthAt(s), s));
  });
  add(skin(fold, { flip: true, crease: 0 }), white);
  buildWell({ add }, { white, seam }, well);

  // The glass is flush with its frame, with a dark line around it.
  const turn = [-GLASS.tilt, 0, 0];
  add(plate(roundRect(GLASS.width + 0.002, GLASS.height + 0.002, 0.0035), 0.0016), seam, { at: onFace(0, 0, -0.0004), turn });
  add(plate(roundRect(GLASS.width, GLASS.height, 0.0028), 0.002, { bevel: 0.0005, steps: 1 }), glass, { at: onFace(0, 0), turn });
  add(sheet(GLASS.width - 0.0035, GLASS.height - 0.0035, 8, 8), screen, { at: onFace(0, 0, 0.0012), turn, name: 'screen' });
}

/** The hollow in the lip that the plug sits in, as [x, s], anticlockwise. */
function wellOutline() {
  const half = [[0, 0.025], [0.03, 0.0265], [0.051, 0.037], [0.063, 0.06], [0.062, 0.088], [0.05, 0.113], [0.028, 0.128], [0, 0.132]];
  const clockwise = [...half, ...half.slice(1, -1).reverse().map(([x, down]) => [-x, down])];
  const curve = new THREE.CatmullRomCurve3(clockwise.map(([x, down]) => new THREE.Vector3(x, FOLD.at - down, 0)), true, 'centripetal');
  return curve.getSpacedPoints(56).slice(0, -1).reverse().map(({ x, y }) => [x, y]);
}

function buildWell({ add }, { white, seam }, well) {
  const ring = (inset, out) => grow(well, -inset).map(([x, s]) => onFace(x, s, out));
  const steps = [[0, 0], [0.0012, -0.0006], [0.0025, -0.0022], [0.0085, -0.0088], [0.011, -0.01], [0.019, -0.0106], [0.0198, -0.0114]];
  add(skin(steps.map(([inset, out]) => ring(inset, out)), { closed: true, crease: 0.45 }), white);
  const middle = onFace(0, FOLD.at - 0.08, -0.02);
  add(skin([ring(0.0198, -0.0114), ring(0.021, -0.0185), well.map(() => middle)], { closed: true }), seam);
}

/** The large plug of the gun handpiece, lying in its hollow. The hose leaves through its open neck. */
function buildPlug({ add, group }, { white, seam }) {
  // Local y runs down the lip to the front, local z stands out of it.
  const parent = group({ at: onFace(0, FOLD.at - 0.0425, -0.0035), turn: [PI / 2 + FOLD.slope, 0, 0] });
  const turned180 = group({ turn: [0, PI, 0], parent });
  const body = [
    { y: 0, w: 0.04, d: 0.02, r: 0.009 },
    { y: 0.0015, w: 0.048, d: 0.0285, r: 0.0125 },
    { y: 0.0055, w: 0.0555, d: 0.0345, r: 0.0145 },
    { y: 0.014, w: 0.0595, d: 0.0375, r: 0.0155 },
    { y: 0.03, w: 0.0605, d: 0.0385, r: 0.016 },
    { y: 0.0305, w: 0.0588, d: 0.0372, r: 0.0155, hard: true },
    { y: 0.0325, w: 0.0588, d: 0.0372, r: 0.0155, hard: true },
    { y: 0.033, w: 0.0605, d: 0.0385, r: 0.016 },
    { y: 0.05, w: 0.06, d: 0.038, r: 0.0165 },
    { y: 0.061, w: 0.056, d: 0.0365, r: 0.0168 },
    { y: 0.07, w: 0.0465, d: 0.0335, r: 0.0163 },
    { y: 0.078, w: 0.0375, d: 0.0305, r: 0.015 },
    { y: 0.088, w: 0.033, d: 0.029, r: 0.0143 },
    { y: 0.11, w: 0.0305, d: 0.028, r: 0.0139 },
    { y: 0.1125, w: 0.0285, d: 0.0264, r: 0.0131 },
    { y: 0.1128, w: 0.0228, d: 0.0222, r: 0.0111 },
    { y: 0.1115, w: 0.021, d: 0.021, r: 0.0105, hard: true },
    { y: 0.103, w: 0.0185, d: 0.0185, r: 0.0092 },
  ];
  add(loft(body, { corner: 8, side: 3 }), white, { parent: turned180, name: 'plug' });
  add(new THREE.CylinderGeometry(0.0021, 0.0021, 0.0006, 14), seam, { at: [0, 0.0425, -0.0192], turn: [PI / 2, 0, 0], parent });
  // The neck rests in a cut-out of the rim, seen as a dark edge under it.
  add(cylinder(0.0148, 0.04), seam, { at: [0, 0.1, 0.0088], parent });
}

// --- The shell of the head unit ----------------------------------------------------------------------

/** The top edge of the side wall: behind the face, along the roof, then in a sweep down to the back. */
function wallTop(z, pastRoof = 0) {
  const s = (GLASS.z - FACE.thick * cos(GLASS.tilt) - z) / sin(GLASS.tilt);
  if (s < FACE.top.from) return GLASS.y + s * cos(GLASS.tilt) - FACE.thick * sin(GLASS.tilt);
  const [, startY, startZ] = onFace(0, FACE.top.from, -FACE.thick);
  const roof = (at) => startY - (startZ - at) * tan(GLASS.tilt);
  if (pastRoof === 0) return roof(z);
  return 0.998 + (roof(SHELL.upperBack) - 0.998) * (1 - min(1, pastRoof / 0.07)) ** 2.3;
}

/** The wall seen from above, from the middle of the front past the +x side to the middle of the back. */
function halfWall() {
  const points = [];
  for (const [x, s] of spread(grow(outlinePart(FACE.bottom, -1).reverse(), -0.003, false), 26)) {
    const [, y, z] = onFace(x, s, -FACE.thick + 0.001);
    points.push({ x: max(x, 0), z, top: y });
  }
  points[0].x = 0;
  const from = points.at(-1).z;
  const [, , roofStart] = onFace(0, FACE.top.from, -FACE.thick);
  const stops = Array.from({ length: 20 }, (_, i) => from - ((from - SHELL.upperBack) * (i + 1)) / 20);
  for (const z of [...stops, roofStart].sort((a, b) => b - a)) points.push({ x: SHELL.half, z, top: wallTop(z) });
  const turnZ = SHELL.back + SHELL.corner;
  for (let i = 1; i <= 14; i++) {
    const angle = (i / 14) * (PI / 2);
    points.push({
      x: SHELL.half - SHELL.corner * (1 - cos(angle)),
      z: turnZ - SHELL.corner * sin(angle),
      top: wallTop(-1, angle * SHELL.corner + SHELL.upperBack - turnZ),
    });
  }
  const reach = points.at(-1).x;
  for (let i = 1; i <= 5; i++) {
    const x = reach * (1 - i / 5);
    points.push({ x, z: backAt(x), top: 0.998 });
  }
  // A scoop is cut out of the lower edge on both sides. The white base shows through it.
  const scoop = [[0.115, 0.867], [0.062, 0.8705], [0.012, 0.8845], [-0.046, 0.8995], [-0.077, 0.901], [-0.115, 0.8945], [-0.152, 0.882], [-0.19, 0.867]];
  return points.map((point) => ({ ...point, bottom: point.x > 0.1 ? through(scoop, point.z) : SHELL.bottom }));
}

/** The back wall bulges a little between its corners. */
const backAt = (x) => SHELL.back - 0.006 * (1 - (x / (SHELL.half - SHELL.corner)) ** 2);

function buildShell({ add }, { bronze, white, seam }) {
  const half = halfWall();
  const wall = [...half, ...half.slice(1, -1).reverse().map((point) => ({ ...point, x: -point.x }))];
  const plan = wall.map(({ x, z }) => [x, -z]);
  const row = (inset, height) => grow(plan, -inset).map(([x, z], i) => [x, height(wall[i]), -z]);
  const rows = [
    row(0.012, ({ bottom }) => bottom + 0.004),
    row(0.0012, ({ bottom }) => bottom),
    row(0, ({ bottom }) => bottom + 0.0014),
    row(0, ({ bottom, top }) => (bottom + top) / 2),
    row(0, ({ top }) => top - 0.0014),
    row(0.0012, ({ top }) => top),
    row(0.012, ({ top }) => top - 0.001),
  ];
  add(skin(rows, { closed: true, crease: 0.55 }), bronze, { name: 'shell' });
  // A dark joint between the face and the shell.
  const joint = grow(faceOutline(120), -0.0042);
  add(skin([0.001, -0.004].map((out) => joint.map(([x, s]) => onFace(x, s, out - FACE.thick))), { closed: true, flip: true }), seam);
  // The white base that stands on the tray.
  add(skin([row(0.0135, () => TRAY.top), row(0.0115, () => TRAY.top + 0.002), row(0.0115, () => 0.9045)], { closed: true }), white);
}

/** The roof runs back at a right angle to the face and rounds over into an upright back. */
function buildRoof({ add }, { bronze }) {
  const round = 0.022;
  const right = spread(grow(outlinePart(FACE.top, 1), -0.003, false), 30);
  const arch = [...right, ...right.slice(0, -1).reverse().map(([x, s]) => [-x, s])];
  const outwards = grow(arch, 1, false).map(([x, s], i) => [x - arch[i][0], s - arch[i][1]]);
  const edge = SHELL.upperBack + round;
  const rows = [0, 0.33, 0.67, 1].map((t) =>
    arch.map(([x, s]) => {
      const [, y, z] = onFace(x, s, -FACE.thick + 0.001);
      const back = min(edge, z - 0.001);
      return [x, y - (z - back) * tan(GLASS.tilt) * t, z + (back - z) * t];
    }),
  );
  const last = rows.at(-1);
  for (let i = 1; i <= 6; i++) {
    const angle = (i / 6) * (PI / 2);
    const inwards = round * (1 - cos(angle));
    const sink = round * sin(angle) * tan(GLASS.tilt) * 0.6;
    rows.push(last.map(([x, y, z], k) => [x - outwards[k][0] * inwards, y - outwards[k][1] * inwards - sink * abs(outwards[k][1]), z - (z - SHELL.upperBack) * sin(angle)]));
  }
  add(skin(rows, { flip: true, crease: 0.6 }), bronze);
  const end = rows.at(-1).map(([x, y]) => [x, y]);
  add(bent([...end, [end.at(-1)[0], 1.03], [end[0][0], 1.03]], (x, y) => [-x, y, SHELL.upperBack]), bronze);
}

/** The ribbed back above the sockets. */
function buildRibs({ add }, { white }) {
  const ribs = 17;
  const profile = [[0, 0], [0.12, 1], [0.5, 1.12], [0.88, 1]];
  // Seen from above: a wide flat curve just inside the corners of the shell.
  const curve = Array.from({ length: 201 }, (_, i) => {
    const angle = (PI * i) / 200;
    return [0.152 * sign(cos(angle)) * abs(cos(angle)) ** 0.62, SHELL.back + SHELL.corner + 0.004 - 0.0935 * sin(angle) ** 0.62];
  });
  const even = spread(curve, 401);
  const columns = [];
  for (let rib = 0; rib < ribs; rib++) for (const [share, high] of profile) columns.push({ point: even[Math.round(((rib + share) / ribs) * 400)], high });
  columns.push({ point: even[400], high: 0 });
  // Each rib runs back out of the upper wall, rounds over and drops to just above the sockets.
  const rows = Array.from({ length: 13 }, (_, v) =>
    columns.map(({ point: [x, z], high }) => {
      const top = 1.062 + 0.045 * (1 - abs(x / 0.152) ** 3);
      const angle = min(1, v / 8) * (PI / 2);
      const swell = high * 0.0022;
      const y = v <= 8 ? top - (top - 1.045) * (1 - cos(angle)) : 1.045 - ((v - 8) / 4) * 0.048;
      const start = SHELL.upperBack + 0.001;
      return [x * (0.95 + 0.05 * sin(angle)), y + swell * cos(angle), start + (z - start - swell) * sin(angle)];
    }),
  );
  rows.push(rows.at(-1).map(([x, y, z]) => [x * 0.96, y, z + 0.012]));
  add(skin(rows, { flip: true, crease: 0.45 }), white);
}

/** Sockets and water inlet on the back, as the manual shows them. */
function buildSockets({ add, group }, { rubber, black, seam, steel, red }) {
  for (const [x, material] of [[-0.039, rubber], [-0.073, steel]]) {
    const gland = [[0, 0], [0.0155, 0], [0.0155, 0.0035], [0.0135, 0.005], [0.0135, 0.011], [0.0118, 0.0125], [0.0118, 0.024], [0.0095, 0.029], [0.006, 0.0295]];
    add(turned(gland, { segments: 22 }), material, { at: [x, 0.967, backAt(x) + 0.001], turn: [-PI / 2, 0, 0] });
  }

  const inlet = group({ at: [-0.05, 0.906, backAt(-0.05)], turn: [0, PI, 0] });
  const housing = outline([[-0.013, 0.033], [-0.0235, 0], [-0.013, -0.033], [0.013, -0.033], [0.0235, 0], [0.013, 0.033]], 0.002);
  add(plate(housing, 0.004, { bevel: 0.0008, steps: 1 }), black, { at: [0, 0, 0.001], parent: inlet });
  add(box(0.021, 0.0165, 0.005, 0.0012, 1), red, { at: [0, 0.0145, 0.003], parent: inlet });
  add(plate(roundRect(0.0255, 0.021, 0.003), 0.002), seam, { at: [0, -0.0185, 0.0024], parent: inlet });

  const tank = group({ at: [0.039, 0.93, backAt(0.039)], turn: [0, PI, 0] });
  add(plate(roundRect(0.0125, 0.06, 0.004), 0.003), black, { at: [0, 0, 0.001], parent: tank });
  const lid = outline([[-0.016, 0.012], [-0.013, -0.01], [-0.005, -0.019], [0.011, -0.011], [0.016, 0.01], [0.004, 0.02]], 0.008);
  add(plate(lid, 0.006, { bevel: 0.0015 }), rubber, { at: [0.001, 0.026, 0.0042], parent: tank });
  add(cylinder(0.0125, 0.006, { segments: 22, chamfer: 0.0015 }), rubber, { at: [0, -0.029, 0.0042], turn: [PI / 2, 0, 0], parent: tank });
}

// --- The two handpieces ------------------------------------------------------------------------------

/** An arm from the shell with a cup that is open at the front. */
function buildHolder({ add, group }, { bronze, seam }, { x, z, rim }) {
  const side = sign(x);
  const cup = group({ at: [x, rim, z] });
  const section = [[0.0178, -0.0465], [0.0192, -0.0465], [0.0212, -0.0035], [0.0262, -0.003], [0.0268, -0.0015], [0.0262, 0], [0.0195, 0]];
  for (const part of ringPart(section, 0.34, 2 * PI - 0.34, 34)) add(part, bronze, { parent: cup });
  const from = side * (SHELL.half - 0.004);
  const to = x - side * 0.0205;
  add(box(abs(to - from), 0.0175, 0.013, 0.0015, 1), bronze, { at: [(from + to) / 2, rim - 0.0098, z + 0.004] });
  const gusset = plate(outline([[0, 0], [0, -0.0145], [0.019, 0]], 0.001), 0.011);
  add(place(gusset, { scale: [side, 1, 1] }), bronze, { at: [side * (SHELL.half - 0.001), rim - 0.0185, z + 0.004] });
  add(box(0.002, 0.034, 0.02, 0.0008, 1), seam, { at: [side * (SHELL.half + 0.0002), rim - 0.0155, z + 0.004] });
}

/** The gun-shaped head for temperature-controlled radio frequency. Its tip points to the back. */
function buildGun(m, materials) {
  const { add, group } = m;
  const { white, black, seam, green, gold, miniScreen, marks, steel } = materials;
  buildHolder(m, materials, GUN);
  const parent = group({ at: [GUN.x, 0, 0] });

  const grip = [
    { y: 0.9425, w: 0.0262, d: 0.0228, r: 0.011, z: -0.0486 },
    { y: 0.944, w: 0.0285, d: 0.0245, r: 0.0115, z: -0.0487 },
    { y: 0.947, w: 0.0305, d: 0.0265, r: 0.0125, z: -0.0488 },
    { y: 0.966, w: 0.0322, d: 0.03, r: 0.014, z: -0.0494 },
    { y: 0.985, w: 0.0336, d: 0.0328, r: 0.0152, z: -0.0499 },
    { y: 1.005, w: 0.035, d: 0.0354, r: 0.0163, z: -0.0503 },
    { y: 1.029, w: 0.0365, d: 0.0378, r: 0.0172, z: -0.0509 },
    { y: 1.0485, w: 0.0372, d: 0.0384, r: 0.0178, z: -0.0516 },
  ];
  add(loft(grip, { corner: 7, side: 3 }), white, { parent, name: 'gun' });
  const cuff = [
    { y: 0.909, w: 0.0184, d: 0.0184, r: 0.0092, z: -0.0502 },
    { y: 0.911, w: 0.0194, d: 0.0194, r: 0.0097, z: -0.0502 },
    { y: 0.944, w: 0.0238, d: 0.0216, r: 0.0105, z: -0.049 },
  ];
  add(loft(cuff, { corner: 7, side: 2 }), white, { parent });
  const bend = [[0, 1.036, -0.051], [0, 1.05, -0.0522], [0, 1.0625, -0.0583], [0, 1.0705, -0.0685], [0, 1.0735, -0.0805], [0, 1.0737, -0.0845]];
  add(ribbed(bend, (t) => 0.0189 - 0.0029 * t, { segments: 20, radial: 26 }), white, { parent });
  add(box(0.0085, 0.019, 0.006, 0.0022, 2), white, { at: [0, 1.034, -0.0705], turn: [0.06, 0, 0], parent });

  // Everything on the barrel sits on an axis that runs to the back.
  const barrel = group({ at: [0, 1.0737, -0.0842], turn: [-PI / 2, 0, 0], parent });
  add(turned([[0, 0], [0.0157, 0], [0.0157, 0.001]], { segments: 30 }), seam, { parent: barrel });
  add(turned([[0.0158, 0.0006], [0.0163, 0.0012], [0.0161, 0.018], [0.0146, 0.036], [0.0141, 0.0372], [0, 0.0372]], { segments: 32 }), green, { parent: barrel });
  const tip = [
    { y: 0.036, w: 0.024, d: 0.024, r: 0.011 },
    { y: 0.0385, w: 0.0262, d: 0.0262, r: 0.0115 },
    { y: 0.043, w: 0.0282, d: 0.0282, r: 0.0095 },
    { y: 0.0555, w: 0.0288, d: 0.0288, r: 0.009 },
    { y: 0.0572, w: 0.0272, d: 0.0272, r: 0.0084 },
    { y: 0.0574, w: 0.024, d: 0.024, r: 0.0072, hard: true },
  ];
  add(loft(tip, { corner: 5, side: 3 }), white, { parent: barrel });
  add(box(0.0222, 0.0016, 0.0222, 0.0007, 2), gold, { at: [0, 0.0576, 0], parent: barrel });
  for (const side of [-1, 1]) add(box(0.003, 0.0095, 0.0062, 0.0011, 2), steel, { at: [side * 0.0157, 0.0036, 0], parent: barrel });

  // The display leans back on a neck that widens like a trumpet. It is an oval, so its round parts are squeezed.
  const head = group({ at: [0, 1.0638, -0.0152], turn: [-0.42, 0, 0], parent });
  const oval = { turn: [PI / 2, 0, 0], scale: [0.69, 1, 1], parent: head };
  add(turned([[0.0168, -0.031], [0.0158, -0.024], [0.0166, -0.018], [0.0198, -0.012], [0.0245, -0.0075], [0.0284, -0.0045], [0.0293, -0.0036]], { segments: 36, crease: 0.9 }), white, oval);
  add(turned([[0, -0.004], [0.0288, -0.004], [0.0302, -0.003], [0.0303, -0.0008], [0.0292, 0.0006], [0.0272, 0.001], [0, 0.0012]], { segments: 40, crease: 0.7 }), black, oval);
  add(sheet(0.0225, 0.0205), miniScreen, { at: [0, 0.0062, 0.0016], parent: head });
  add(sheet(0.027, 0.0135), marks, { at: [0, -0.0135, 0.0016], parent: head });
}

/** The upright ultrasound head. Its nose points to the back and its display to the front. */
function buildSlim(m, materials) {
  const { add, group } = m;
  const { white, black, miniScreen, steel } = materials;
  buildHolder(m, materials, SLIM);
  const parent = group({ at: [SLIM.x, 0, 0] });

  const grip = [
    { y: 0.9285, w: 0.0268, d: 0.0278, r: 0.0128, z: -0.0477 },
    { y: 0.9305, w: 0.0274, d: 0.029, r: 0.0132, z: -0.0477 },
    { y: 0.9447, w: 0.0298, d: 0.0334, r: 0.0145, z: -0.0474 },
    { y: 0.9667, w: 0.0325, d: 0.0393, r: 0.0158, z: -0.0466 },
    { y: 0.9997, w: 0.0342, d: 0.0447, r: 0.0166, z: -0.0458 },
    { y: 1.0327, w: 0.0346, d: 0.0455, r: 0.0168, z: -0.0454 },
    { y: 1.0547, w: 0.0348, d: 0.0444, r: 0.0168, z: -0.0448 },
    { y: 1.0765, w: 0.0354, d: 0.0405, r: 0.0165, z: -0.0447 },
    { y: 1.095, w: 0.036, d: 0.036, r: 0.015, z: -0.0465 },
  ];
  add(loft(grip, { corner: 7, side: 3 }), white, { parent, name: 'slim' });
  const cuff = [
    { y: 0.893, w: 0.0168, d: 0.0168, r: 0.0084, z: -0.0476 },
    { y: 0.895, w: 0.0178, d: 0.0178, r: 0.0089, z: -0.0476 },
    { y: 0.9285, w: 0.0262, d: 0.0275, r: 0.0128, z: -0.0477 },
  ];
  add(loft(cuff, { corner: 7, side: 2 }), white, { parent });

  // The head is built lying on its back: local y runs from the display to the nose, local z is up.
  const head = group({ at: [0, 0, -0.0295], turn: [-PI / 2, 0, 0], parent });
  const part = (along, low, high, w, r) => ({ y: along, w, d: high - low, r, z: (high + low) / 2 });
  const nose = [
    part(0, 1.083, 1.1545, 0.0335, 0.0145),
    part(0.0016, 1.0795, 1.1565, 0.0365, 0.0165),
    part(0.0055, 1.072, 1.1578, 0.038, 0.0172),
    part(0.02, 1.066, 1.1572, 0.038, 0.0165),
    part(0.0325, 1.0695, 1.1562, 0.0376, 0.0155),
    part(0.04, 1.079, 1.155, 0.0372, 0.0145),
    part(0.049, 1.0858, 1.1535, 0.0368, 0.0135),
    part(0.066, 1.0898, 1.1502, 0.036, 0.0125),
    part(0.0675, 1.0912, 1.1492, 0.0345, 0.0118),
    part(0.078, 1.0995, 1.143, 0.0305, 0.0105),
    part(0.0825, 1.1015, 1.1412, 0.0292, 0.0098),
    part(0.0838, 1.103, 1.1397, 0.0262, 0.0085),
  ];
  add(loft(nose, { corner: 7, side: 4 }), white, { parent: head });
  add(box(0.0095, 0.0028, 0.007, 0.0008, 1), white, { at: [0, 1.1585, -0.0425], parent });
  add(box(0.0085, 0.021, 0.006, 0.0022, 2), white, { at: [0, 1.054, -0.0685], turn: [0.12, 0, 0], parent });

  const face = new THREE.Shape();
  face.moveTo(0, -0.0369).bezierCurveTo(0.0125, -0.0369, 0.0152, -0.012, 0.0152, 0.006);
  face.bezierCurveTo(0.0152, 0.024, 0.0115, 0.0369, 0, 0.0369).bezierCurveTo(-0.0115, 0.0369, -0.0152, 0.024, -0.0152, 0.006);
  face.bezierCurveTo(-0.0152, -0.012, -0.0125, -0.0369, 0, -0.0369);
  add(plate(face, 0.004, { bevel: 0.001, steps: 2, curve: 14 }), black, { at: [0, 1.1167, -0.0288], parent });
  add(sheet(0.0222, 0.0197), miniScreen, { at: [0, 1.1245, -0.0264], parent });
  for (const x of [-0.0085, 0, 0.0085]) add(cylinder(0.003, 0.0016, { segments: 14, chamfer: 0.0006 }), steel, { at: [x, 1.1012, -0.0265], turn: [PI / 2, 0, 0], parent });
}

// --- The trolley -------------------------------------------------------------------------------------

function buildTray({ add }, { bronze, trim }) {
  const layer = (y, inset, hard = false) => ({
    y,
    w: TRAY.width - inset * 2,
    d: TRAY.front - TRAY.back - inset * 2,
    r: 0.05 - inset,
    z: (TRAY.front + TRAY.back) / 2,
    hard,
  });
  const { bottom, top } = TRAY;
  add(loft([layer(bottom, 0.0025), layer(bottom + 0.0007, 0.0007), layer(bottom + 0.0024, 0), layer(top - 0.0018, 0), layer(top - 0.0006, 0.0005)], { corner: 12, side: 4 }), bronze);
  add(loft([layer(top - 0.0006, 0.0005), layer(top, 0.0016, true)], { corner: 12, side: 4 }), trim);
}

function buildCabinet({ add, group }, { bronze, seam, steel }) {
  const layer = (y, back, inset = 0) => {
    const d = CABINET.front - back - inset;
    return { y, w: (CABINET.half - inset) * 2, d, rf: CABINET.corner, rb: 0.008, z: CABINET.front - inset - d / 2 };
  };
  const body = [
    layer(CABINET.bottom, -0.207, 0.0015), layer(CABINET.bottom + 0.002, -0.209), layer(0.3, -0.209), layer(0.55, -0.204),
    layer(0.637, -0.195), layer(0.72, -0.183), layer(0.788, -0.167), layer(TRAY.bottom + 0.001, -0.15),
  ];
  add(loft(body, { corner: 10, side: 4 }), bronze, { name: 'cabinet' });

  const service = group({ at: [0, 0.345, -0.209], turn: [0, PI, 0] });
  add(plate(roundRect(0.25, 0.37, 0.008), 0.004, { bevel: 0.001, steps: 1 }), bronze, { at: [0, 0, 0.001], parent: service });
  for (let i = 0; i < 7; i++) add(plate(roundRect(0.13, 0.0052, 0.0026), 0.0012), seam, { at: [0, -0.12 + i * 0.014, 0.0028], parent: service });
  for (const x of [-0.115, 0.115]) for (const y of [-0.172, 0.172]) add(screw(), steel, { at: [x, y, 0.003], turn: [PI / 2, 0, 0], parent: service });
}

const screw = () => turned([[0.0024, 0], [0.002, 0.0011], [0, 0.0014]], { segments: 12 });

/** A drawer front is one sheet that wraps around both corners of the cabinet. */
function buildDrawers({ add }, { gloss }) {
  const round = 0.012;
  const right = [];
  for (let i = 0; i <= 6; i++) right.push([DRAWER.half, DRAWER.back + round * (1 - cos((i / 6) * (PI / 2)))]);
  for (let i = 0; i <= 12; i++) {
    const angle = (i / 12) * (PI / 2);
    right.push([DRAWER.half - DRAWER.corner * (1 - cos(angle)), DRAWER.front - DRAWER.corner * (1 - sin(angle))]);
  }
  const plan = [...right.map(([x, z]) => [-x, -z]), ...right.reverse().map(([x, z]) => [x, -z])];
  // Near its ends the sheet gets lower, which rounds the corners.
  const cut = plan.map(([, z]) => round - sqrt(max(0, round ** 2 - max(0, DRAWER.back + round + z) ** 2)));
  for (const [low, high] of DRAWERS) {
    const row = (inset, y, up) => grow(plan, -inset, false).map(([x, z], i) => [x, y + up * cut[i], -z]);
    const rows = [row(0.0045, low + 0.0004, 1), row(0.0008, low, 1), row(0, low + 0.0012, 1), row(0, high - 0.0012, -1), row(0.0008, high, -1), row(0.0045, high - 0.0004, -1)];
    add(skin(rows), gloss, { name: 'drawers' });
    // The grip: a lip along the upper edge to pull at.
    const lip = outline([[-0.0518, 0.0008], [-0.0515, -0.0012], [-0.0355, -0.0072], [0.0355, -0.0072], [0.0515, -0.0012], [0.0518, 0.0008]], 0.0008);
    add(plate(lip, 0.007, { bevel: 0.0008, steps: 1 }), gloss, { at: [0, high, DRAWER.front + 0.0012] });
  }
}

/** The thick side panels with their slanted top, and a small handle on each. */
function buildSides({ add, group }, { bronze, seam, white }) {
  const profile = [
    [0.0488, 0.7757, 0.034], [-0.1628, 0.8193, 0.014], [-0.1788, 0.7877, 0.02], [-0.1946, 0.7209, 0.04], [-0.2067, 0.637, 0.04],
    [-0.2155, 0.54, 0.05], [-0.2195, 0.4, 0.06], [-0.2207, 0.25, 0.03], [-0.2207, CABINET.bottom, 0.028], [0.0488, CABINET.bottom, 0.002],
  ];
  const shadow = profile.map(([z, y, r]) => [-0.086 + (z + 0.086) * 1.012, 0.48 + (y - 0.48) * 1.0045, r]);
  const thick = PANEL.outer - PANEL.inner;
  const turn = [0, -PI / 2, 0];
  for (const side of [-1, 1]) {
    add(plate(outline(profile), thick, { bevel: 0.0018, steps: 2, curve: 10 }), bronze, { at: [side * (PANEL.inner + thick / 2), 0, 0], turn });
    add(plate(outline(shadow), 0.003, { curve: 10 }), seam, { at: [side * (PANEL.inner - 0.001), 0, 0], turn });
    const handle = group({ at: [side * 0.2112, 0.7576, -0.0548], turn: [0.185, 0, 0] });
    add(plate(roundRect(0.143, 0.0182, 0.0088), 0.007, { bevel: 0.0014, steps: 3, curve: 10 }), white, { turn, parent: handle });
    for (const z of [-0.058, 0.0575]) add(cylinder(0.0064, 0.033, { segments: 18 }), white, { at: [-side * 0.0185, 0, z], turn: [0, 0, PI / 2], parent: handle });
  }
}

/** The sheet-metal pocket on the +x side with the orange energy patch in it. */
function buildPocket({ add }, { bronze, seam, orange, steel }) {
  const turn = [0, -PI / 2, 0];
  const { outer } = PANEL;
  const [low, high, front, back] = [0.1597, 0.4378, 0.0214, -0.1765];
  const patch = [[front - 0.003, 0.335], [front - 0.003, 0.4588, 0.013], [-0.1492, 0.4588, 0.004], [-0.1873, 0.4828, 0.003], [-0.1997, 0.4702, 0.003], [-0.1775, 0.4345, 0.002], [-0.1775, 0.335]];
  add(plate(outline(patch, 0.001), 0.0036, { bevel: 0.0011 }), orange, { at: [outer + 0.0024, 0, 0], turn, name: 'patch' });

  // The front sheet has a cut-out to take hold of the patch.
  const sheetMetal = [[front, high, 0.002], [-0.0645, high, 0.014], [-0.0645, 0.351, 0.0175], [-0.1013, 0.351, 0.0175], [-0.1013, high, 0.014], [back, high, 0.001], [back, low, 0.001], [front, low, 0.001]];
  add(plate(outline(sheetMetal), 0.0016, { bevel: 0.0004, steps: 1, curve: 10 }), bronze, { at: [outer + 0.0058, 0, 0], turn });
  const tall = high - low;
  const middle = low + tall / 2;
  for (const z of [front - 0.0006, back + 0.0006]) add(box(0.0062, tall, 0.0013, 0.0004, 1), bronze, { at: [outer + 0.003, middle, z] });
  add(box(0.0062, 0.0013, front - back, 0.0004, 1), bronze, { at: [outer + 0.003, low + 0.0006, (front + back) / 2] });
  // Flanges with their screws, and the shadow line along each fold.
  for (const [from, to, hole] of [[front, 0.0418, 0.0344], [back, -0.2, -0.1843]]) {
    add(box(0.0016, tall, abs(to - from), 0.0006, 1), bronze, { at: [outer + 0.0007, middle, (from + to) / 2] });
    add(box(0.0006, tall - 0.002, 0.002, 0.0002, 1), seam, { at: [outer + 0.0016, middle, from + sign(to - from) * 0.0011] });
    for (const y of [0.2345, 0.3603]) add(screw(), steel, { at: [outer + 0.0015, y, hole], turn: [0, 0, -PI / 2] });
  }
}

/** The star base. Its four legs slope down a little to the castors. */
function buildBase({ add }, { white }) {
  const quarter = [[0.082, 0.065, 0.035], [0.1535, 0.158, 0.03], [0.1535, 0.2235, 0.03], [0.2285, 0.2235, 0.03], [0.2285, 0.155, 0.03], [0.2005, 0.082, 0.025]];
  const mirrored = [...quarter].reverse();
  // Anticlockwise in x and -z, which is how the base looks from above.
  const points = [
    ...quarter.map(([x, z, r]) => [x, -z, r]),
    ...mirrored.map(([x, z, r]) => [x, z, r]),
    ...quarter.map(([x, z, r]) => [-x, z, r]),
    ...mirrored.map(([x, z, r]) => [-x, -z, r]),
  ];
  const loop = spread(outline(points).getPoints(9).map(({ x, y }) => [x, y]), 260, true);
  const drop = (x, z) => {
    const t = min(1, max(0, min((abs(x) - 0.08) / 0.075, (abs(z) - 0.07) / 0.085)));
    return -0.0242 * t * t * (3 - 2 * t);
  };
  const ring = (inset, y) => grow(loop, -inset).map(([x, z]) => [x, y + drop(x, z), -z]);
  const [bottom, top] = [0.103, 0.1366];
  const rows = [ring(0.003, bottom), ring(0.0009, bottom + 0.0008), ring(0, bottom + 0.0028), ring(0, top - 0.006), ring(0.0011, top - 0.0028), ring(0.0035, top - 0.0008), ring(0.0065, top)];
  add(skin(rows, { closed: true, crease: 0.6 }), white, { name: 'base' });
  add(cover(rows[0], false), white);
  add(cover(rows.at(-1), true), white);
}

/** Closes a ring of points that lies roughly flat, facing up or down. */
function cover(ring, up) {
  const flat = ring.map(([x, , z]) => new THREE.Vector2(x, -z));
  const faces = THREE.ShapeUtils.triangulateShape(flat, []);
  return surface(ring.flat(), faces.flatMap(([a, b, c]) => (up ? [a, b, c] : [a, c, b])), 0.3);
}

/** A twin-wheel castor with white discs, a black hood and a brake bar at the front. */
function buildCastor({ add, group }, { tyre, white, black }, x, z) {
  const parent = group({ at: [x, 0, z] });
  const r = FOOT.radius;
  const rubber = [[0.012, -0.0078], [0.0275, -0.0078], [0.0316, -0.0058], [0.0333, -0.0018], [0.0333, 0.0018], [0.0316, 0.0058], [0.0275, 0.0079], [0.0255, 0.0066]];
  const disc = [[0.0257, 0.0066], [0.0246, 0.0079], [0.011, 0.0086], [0.0098, 0.0094], [0, 0.0097]];
  for (const side of [-1, 1]) {
    const wheel = { at: [side * 0.0185, r, 0], turn: [0, 0, (-side * PI) / 2], parent };
    add(turned(rubber, { segments: 30, crease: 0.9 }), tyre, wheel);
    add(turned(disc, { segments: 26 }), white, wheel);
  }
  const hood = new THREE.Shape();
  hood.absarc(0, 0, r * 0.99, -0.5, PI * 0.72, false).lineTo(-0.016, 0.004).lineTo(0.004, -0.016);
  add(plate(hood, 0.0196, { bevel: 0.0012, steps: 1, curve: 16 }), black, { at: [0, r, 0], turn: [0, -PI / 2, 0], parent });
  add(box(0.0205, 0.0032, 0.022, 0.0012, 2), black, { at: [0, r + 0.001, 0.0295], parent });
  add(box(0.0098, 0.014, 0.008, 0.0015, 1), black, { at: [0, 0.02, 0.022], parent });
  // The housing of the swivel, under the foot.
  const swivel = [{ y: 0.0585, w: 0.0225, d: 0.032, r: 0.006 }, { y: 0.0665, w: 0.0235, d: 0.036, r: 0.007 }, { y: 0.0675, w: 0.046, d: 0.04, r: 0.012 }, { y: 0.0805, w: 0.047, d: 0.042, r: 0.013 }];
  add(loft(swivel, { corner: 5, side: 2 }), white, { at: [0, 0, -0.002], parent });
}

// --- Hoses -------------------------------------------------------------------------------------------

function buildHoses({ add }, { hoseGrey, cable, rubber }) {
  // From the plug in the lip, down in front of the drawers and up to the gun handpiece. Measured in 3D.
  const gunHose = [
    onFace(0, FOLD.at - 0.14, -0.0045), [0.0008, 0.9075, 0.1985], [0.0007, 0.8813, 0.2177], [0.0018, 0.8062, 0.2359], [0.0044, 0.7323, 0.2393],
    [0.0085, 0.6586, 0.2383], [0.0148, 0.5745, 0.2352], [0.0251, 0.4645, 0.2285], [0.0325, 0.4009, 0.2215], [0.0444, 0.336, 0.2105], [0.0595, 0.2706, 0.1952],
    [0.0817, 0.2098, 0.1755], [0.108, 0.1645, 0.1525], [0.1344, 0.1378, 0.1325], [0.1573, 0.13, 0.117], [0.1806, 0.1405, 0.0955], [0.2012, 0.1755, 0.0695],
    [0.2151, 0.2213, 0.0455], [0.224, 0.2742, 0.0235], [0.2306, 0.3549, 0.0005], [0.2335, 0.4285, -0.0155], [0.235, 0.51, -0.029], [0.2362, 0.6632, -0.0425],
    [0.237, 0.8188, -0.0495], [GUN.x, 0.915, -0.0502],
  ];
  add(tube(gunHose, 0.0069, { segments: 120, radial: 12 }), hoseGrey, { name: 'hose' });
  // From the ultrasound handpiece down the side, and behind the cabinet up to its socket.
  const slimHose = [
    [SLIM.x, 0.9, -0.0476], [-0.2358, 0.8, -0.048], [-0.2365, 0.62, -0.05], [-0.235, 0.42, -0.058], [-0.2285, 0.255, -0.083], [-0.217, 0.17, -0.122],
    [-0.2025, 0.1375, -0.173], [-0.184, 0.165, -0.236], [-0.166, 0.25, -0.27], [-0.137, 0.45, -0.294], [-0.098, 0.7, -0.309], [-0.06, 0.865, -0.316],
    [-0.043, 0.935, -0.312], [-0.039, 0.9635, -0.295], [-0.039, 0.967, -0.272],
  ];
  add(tube(slimHose, 0.0075, { segments: 100, radial: 12 }), hoseGrey);
  // The thin lead of the energy patch hangs in a loop behind the cabinet.
  const tab = [PANEL.outer + 0.0024, 0.4785, -0.1935];
  const lead = [
    tab, [0.1795, 0.489, -0.2075], [0.177, 0.4985, -0.2225], [0.172, 0.49, -0.24], [0.164, 0.42, -0.2525], [0.156, 0.28, -0.2625], [0.149, 0.165, -0.27],
    [0.141, 0.128, -0.279], [0.132, 0.155, -0.288], [0.122, 0.3, -0.2915], [0.107, 0.55, -0.293], [0.075, 0.745, -0.298], [0.005, 0.875, -0.308],
    [-0.048, 0.945, -0.315], [-0.07, 0.9665, -0.305], [-0.073, 0.967, -0.272],
  ];
  add(tube(lead, 0.0029, { segments: 110, radial: 7 }), cable);
  add(tube([tab, [0.1798, 0.4868, -0.2045]], 0.0042, { segments: 2 }), rubber);
}

// --- Pictures ----------------------------------------------------------------------------------------

/** A dim version of the start menu in the manual, where each handpiece floats over a ring of light. */
async function drawScreen() {
  const ring = (x, color, id) => `
    <radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="0.5"/><stop offset="0.55" stop-color="${color}" stop-opacity="0.17"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
    <ellipse cx="${x}" cy="352" rx="150" ry="52" fill="url(#${id})"/>
    <ellipse cx="${x}" cy="348" rx="92" ry="24" fill="none" stroke="${color}" stroke-width="3" opacity="0.75"/>
    <ellipse cx="${x}" cy="352" rx="112" ry="31" fill="none" stroke="${color}" stroke-width="1.5" opacity="0.4"/>`;
  return paint(
    `<linearGradient id="dark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#23262a"/><stop offset="0.5" stop-color="#1a1d21"/><stop offset="1" stop-color="#15181b"/></linearGradient>
     <radialGradient id="dawn" cx="0.02" cy="0.45" r="0.5"><stop offset="0" stop-color="#41566b" stop-opacity="0.5"/><stop offset="0.72" stop-color="#2b3947" stop-opacity="0.18"/><stop offset="1" stop-color="#2b3947" stop-opacity="0"/></radialGradient>
     <rect width="1024" height="616" fill="url(#dark)"/><rect width="1024" height="616" fill="url(#dawn)"/>
     ${ring(400, '#4fd28a', 'left')}${ring(680, '#58b4ea', 'right')}
     <g fill="#9aa3ab" opacity="0.62">
       <path d="M352 222 q-10 -22 12 -32 l34 -14 q24 -8 34 12 l6 18 q42 52 58 96 q2 10 -10 12 q-38 -34 -72 -84 l-36 18 q-18 6 -26 -26z"/>
       <path d="M712 176 q20 -10 32 8 l20 44 q4 14 -10 18 l-16 0 q-54 22 -98 64 q-12 4 -14 -8 q28 -56 78 -96 z"/>
     </g>
     <g fill="#8a939b" opacity="0.4"><circle cx="452" cy="578" r="4"/><circle cx="492" cy="578" r="4"/><circle cx="532" cy="578" r="4"/><circle cx="572" cy="578" r="4"/></g>`,
    1024,
    616,
  );
}

/** The small display on both handpieces, lit but without readings. */
const drawMiniScreen = () =>
  paint(
    `<rect width="128" height="112" fill="#e9eef4"/><path d="M44 30 q20 -16 40 0" fill="none" stroke="#b9cfe2" stroke-width="5"/>
     <rect x="16" y="52" width="96" height="2.5" fill="#cfdae6"/><rect x="26" y="72" width="26" height="11" rx="5.5" fill="#6f9fd2"/><rect x="76" y="72" width="26" height="11" rx="5.5" fill="#6f9fd2"/>`,
    128,
    112,
  );

/** The minus, plus and S keys under the display of the gun handpiece. */
const drawMarks = () =>
  ink(
    `<g stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M34 26 h22 M200 26 h22 M211 15 v22"/></g>
     <g fill="none" stroke="#fff" stroke-width="3" opacity="0.35"><path d="M8 8 h108 v30 q-44 8 -82 24 z M140 8 h108 l-26 54 q-38 -16 -82 -24 z"/><ellipse cx="128" cy="86" rx="66" ry="30"/></g>
     <path d="M140 78 q-12 -9 -22 0 q-4 8 10 10 q14 3 10 11 q-10 9 -22 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
    256,
    128,
    '#d8dce0',
  );

// --- The machine -------------------------------------------------------------------------------------

export async function build() {
  const m = machine('mxsella-time-belle-pro');
  const materials = {
    bronze: shell('#8f8883', { metalness: 0.35, roughness: 0.4, coat: 0.25, coatRoughness: 0.3 }),
    trim: shell('#3a3532', { metalness: 0.5, roughness: 0.4, coat: 0.2 }),
    white: shell('#f0efec', { roughness: 0.38, coat: 0.45 }),
    gloss: shell('#f3f2f0', { roughness: 0.3, coat: 0.7, coatRoughness: 0.15 }),
    seam: matte('#1d1b1a', 0.7),
    glass: shell('#141619', { roughness: 0.2, coat: 0.8, coatRoughness: 0.06 }),
    black: shell('#1c1e21', { roughness: 0.3, coat: 0.7, coatRoughness: 0.12 }),
    tyre: shell('#202225', { roughness: 0.46, coat: 0.35 }),
    hoseGrey: shell('#d3d4d6', { roughness: 0.5, coat: 0.15 }),
    cable: matte('#cfd0d3', 0.5),
    rubber: matte('#a9aea5', 0.6),
    orange: shell('#e5731c', { roughness: 0.55, coat: 0.15 }),
    green: shell('#58ac22', { roughness: 0.28, coat: 0.6, coatRoughness: 0.12 }),
    gold: metal('#d9b469', 0.3),
    steel: metal('#c4c8cc', 0.3),
    red: shell('#b3161b', { roughness: 0.35, coat: 0.4 }),
    miniScreen: display(await drawMiniScreen(), 0.85),
    marks: await drawMarks(),
  };

  buildFace(m, materials, display(await drawScreen(), 0.9));
  buildPlug(m, materials);
  buildShell(m, materials);
  buildRoof(m, materials);
  buildRibs(m, materials);
  buildSockets(m, materials);
  buildGun(m, materials);
  buildSlim(m, materials);
  buildTray(m, materials);
  buildCabinet(m, materials);
  buildDrawers(m, materials);
  buildSides(m, materials);
  buildPocket(m, materials);
  buildBase(m, materials);
  for (const x of [-FOOT.x, FOOT.x]) for (const z of [-FOOT.z, FOOT.z]) buildCastor(m, materials, x, z);
  buildHoses(m, materials);

  return {
    ...m,
    spots: {
      screen: onFace(0.06, 0.02, 0.0012),
      'rf-handpiece': [GUN.x + 0.018, 1.022, -0.05],
      'ultrasound-handpiece': [SLIM.x, 1.1167, -0.0268],
      connector: onFace(0, FOLD.at - 0.07, 0.0155),
      drawers: [0.085, 0.674, DRAWER.front],
    },
  };
}
