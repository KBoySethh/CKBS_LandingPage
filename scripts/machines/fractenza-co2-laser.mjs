/**
 * Fractenza CO2 laser: a black, waisted casing on four castors, a tilted touch screen, and an
 * articulated optical arm folded up behind it.
 *
 * Nearly every position below was worked out from CKBS's three photos together: about twenty points seen
 * in more than one photo gave the place and lens of each camera, and the cameras gave the rest.
 */
// CONFIRM: height 2.02 m with the arm folded up. No size is printed in the brochure. It follows from the
// 15.6 inch screen (345 x 194 mm lit area), and the castors then come out at a normal 78 mm.
import sharp from 'sharp';
import { THREE, box, cylinder, display, drape, ink, light, loft, machine, matte, metal, outline, paint, place, plate, roundRect, sheet, shell, smooth, tube, turned } from './kit.mjs';

// --- Sizes, in metres ----------------------------------------------------------------------------------

/** The screen: middle of the glass, how far it leans back, and the lit area. */
const SCREEN = { at: [0, 1.238, 0.092], lean: -0.627, lit: [0.3452, 0.1942], glass: [0.363, 0.213], body: [0.37, 0.22, 0.018] };
/** The silver bar across the front: middle height, front face, half the distance between its end tubes. */
const BAR = { y: 0.9255, z: 0.181, half: 0.1205, radius: 0.0205 };
/** Where the arm turns on the casing. */
const TURRET = { x: -0.028, z: -0.106, deck: 1.207, elbow: 1.384 };
const CASTOR = { x: 0.2, z: 0.241, radius: 0.039, top: 0.1 };

/** Curves through [position, value] pairs that never overshoot. */
function curve(pairs) {
  const slopes = pairs.slice(1).map(([x, v], i) => (v - pairs[i][1]) / (x - pairs[i][0]));
  const ends = pairs.map((_pair, i) => {
    const [a, b] = [slopes[i - 1] ?? slopes[i], slopes[i] ?? slopes[i - 1]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    const i = Math.max(0, Math.min(pairs.length - 2, pairs.findLastIndex((pair) => pair[0] <= x)));
    const width = pairs[i + 1][0] - pairs[i][0];
    const t = Math.max(0, Math.min(1, (x - pairs[i][0]) / width));
    const [t2, t3] = [t * t, t * t * t];
    return (
      pairs[i][1] * (2 * t3 - 3 * t2 + 1) + ends[i] * width * (t3 - 2 * t2 + t) +
      pairs[i + 1][1] * (3 * t2 - 2 * t3) + ends[i + 1] * width * (t3 - t2)
    );
  };
}
const soft = (t) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

// The casing, by height. Half its width, the front on the middle line, and the radius of the front corners.
const halfWidth = curve([
  [0.17, 0.1725], [0.21, 0.1725], [0.28, 0.1665], [0.35, 0.16], [0.42, 0.1548], [0.5, 0.149], [0.6, 0.1432], [0.7, 0.139], [0.8, 0.1383],
  [0.88, 0.1405], [0.94, 0.1435], [1, 0.147], [1.06, 0.1512], [1.1, 0.1545], [1.14, 0.157], [1.175, 0.1575], [1.19, 0.156], [1.2, 0.152], [1.207, 0.144],
]);
const front = curve([
  [0.17, 0.184], [0.21, 0.1875], [0.28, 0.1865], [0.35, 0.1785], [0.42, 0.17], [0.5, 0.1615], [0.6, 0.154], [0.7, 0.1485], [0.8, 0.1455], [0.88, 0.1445],
  [0.94, 0.1445], [0.975, 0.1425], [1, 0.1345], [1.02, 0.125], [1.06, 0.1025], [1.1, 0.081], [1.132, 0.061], [1.165, 0.034], [1.185, 0.01], [1.197, -0.016],
  [1.204, -0.045], [1.207, -0.07],
]);
const cornerRadius = curve([[0.17, 0.055], [0.7, 0.052], [0.88, 0.045], [0.94, 0.034], [1, 0.02], [1.06, 0.012], [1.21, 0.012]]);
/** The front swells towards the middle. */
const CROWN = 0.9;
/** The sunken panel on the front: wide under the screen, a V below the bar, a slot for the light below that. */
const panelHalf = curve([
  [0.318, 0.0005], [0.3205, 0.006], [0.325, 0.0102], [0.332, 0.013], [0.342, 0.0142], [0.45, 0.0145], [0.535, 0.0155], [0.6, 0.0185], [0.645, 0.0215],
  [0.713, 0.0295], [0.798, 0.045], [0.832, 0.055], [0.892, 0.079], [0.936, 0.0995], [1, 0.117], [1.033, 0.125], [1.088, 0.136], [1.134, 0.1425], [1.175, 0.144],
  [1.207, 0.13],
]);
const panelWall = curve([[0.318, 0.005], [0.6, 0.006], [0.8, 0.009], [0.9, 0.013], [0.97, 0.013], [1.05, 0.01], [1.2, 0.007]]);
const panelDepth = curve([[0.318, 0], [0.326, 0.004], [0.34, 0.0075], [0.45, 0.0085], [0.9, 0.0095], [0.95, 0.007], [1, 0.007], [1.06, 0.006], [1.17, 0.006], [1.207, 0.002]]);
/** The front and top are one moulding. This is where it ends on the sides, by height. */
const mouldingEnd = curve([
  [0.17, 0.042], [0.29, 0.046], [0.54, 0.053], [0.68, 0.058], [0.765, 0.051], [0.8, 0.042], [0.835, 0.021], [0.88, -0.015], [0.92, -0.057], [0.955, -0.107], [0.985, -0.15],
]);
const WRAP = 0.985; // above this the moulding goes right around the back
const back = curve([[0.985, -0.153], [1, -0.17], [1.03, -0.188], [1.06, -0.198], [1.15, -0.213], [1.19, -0.21], [1.207, -0.196]]);

/** The lip of the pocket under the screen: its height in the middle, and how far it rises to the sides. */
const LIP = 0.9725;
const lipRise = (x) => 20 * Math.abs(x) ** 2.78;

/** The front surface. Above the curved lip under the screen it steps back into the pocket with the letters. */
function frontZ(x, y) {
  const skin = front(y) - CROWN * x * x;
  const within = 1 - soft((Math.abs(x) - panelHalf(y)) / panelWall(y));
  const sunk = skin - panelDepth(y) * within;
  const pocket = 0.1245 - 0.11 * (y - 0.975) - 1.35 * x * x;
  // Where the pocket runs out into the slope above it, the two blend softly.
  const near = Math.max(0, 1 - Math.abs(sunk - pocket) / 0.012);
  const floor = Math.min(sunk, pocket) - 0.003 * near * near;
  return sunk + (floor - sunk) * soft((y - LIP - lipRise(x)) / 0.0075 + 0.5) * within;
}

const between = (from, to, steps) => Array.from({ length: steps }, (_step, i) => from + ((to - from) * i) / steps);

/** The moulding, as a net of points: each row runs from the middle of the front around to its end. */
function moulding() {
  const rows = [
    ...between(0.171, 0.318, 7), ...between(0.318, 0.345, 8), ...between(0.345, 0.655, 12), ...between(0.655, 0.965, 15), 0.965, 0.968, 0.9695, 0.971, 0.9725, 0.974, 0.9755, 0.977, 0.98,
    ...between(0.987, 1.11, 17), ...between(1.11, 1.165, 5), ...between(1.165, 1.207, 9), 1.207,
  ];
  // The side wall of the slot needs close rows, and so does the edge where the moulding wraps around.
  rows.splice(rows.findIndex((y) => y > WRAP), 0, WRAP, WRAP + 0.0015);
  const half = (y) => {
    const [width, sunk, wall] = [halfWidth(y), panelHalf(y), panelWall(y)];
    const radius = Math.min(cornerRadius(y), width - sunk - wall);
    const start = width - radius;
    const points = [];
    for (const x of between(0, sunk, 8)) points.push([x, frontZ(x, y)]);
    for (const x of between(sunk, sunk + wall, 4)) points.push([x, frontZ(x, y)]);
    for (const x of between(sunk + wall, start, 3)) points.push([x, frontZ(x, y)]);
    const edge = front(y) - CROWN * start * start;
    for (let i = 0; i <= 7; i++) {
      const angle = (i / 7) * (Math.PI / 2);
      points.push([start + radius * Math.sin(angle), edge - radius * (1 - Math.cos(angle)) - 2 * CROWN * start * radius * Math.sin(angle) * Math.cos(angle)]);
    }
    const from = points.at(-1)[1];
    const wrapped = y > WRAP;
    const rear = wrapped ? back(y) : mouldingEnd(y);
    const turn = wrapped ? 0.022 : 0;
    for (let i = 1; i <= 4; i++) points.push([width, from + ((rear + turn - from) * i) / 4]);
    for (let i = 1; i <= 4; i++) {
      const angle = (i / 4) * (Math.PI / 2);
      points.push([width - turn * (1 - Math.cos(angle)), rear + turn - turn * Math.sin(angle)]);
    }
    for (let i = 1; i <= 2; i++) points.push([wrapped ? (width - turn) * (1 - i / 2) : width, rear]);
    return points;
  };
  // The top slopes down a little towards the back.
  const settle = (y, z) => y - 0.02 * soft((y - 1.1) / 0.1) * soft((-0.07 - z) / 0.15);
  // Near the pocket the rows bend upwards with its lip, so the lip stays a clean line.
  const bend = curve([[0.93, 0], [0.964, 1], [0.981, 1], [1.11, 0]]);
  const ends = half(0.5).length - 1;
  const follow = (y) => {
    const flat = half(y);
    const amount = y > 0.93 && y < 1.11 ? bend(y) : 0;
    if (amount === 0) return flat.map(([x, z]) => [x, y, z]);
    return flat.map(([x, z], i) => {
      const reach = soft((ends - 7 - i) / (ends - 7 - 12));
      const height = y + Math.min(0.064, lipRise(Math.min(x, panelHalf(1.03) + 0.004))) * amount * reach;
      const point = half(height)[i];
      return reach === 0 ? [x, y, z] : [point[0], height, point[1]];
    });
  };
  const positions = [];
  const index = [];
  const count = half(0.5).length;
  const around = count * 2 - 1;
  rows.forEach((y, row) => {
    const points = follow(y);
    // The first row turns in, so the lower edge looks rounded.
    const tuck = row === 0 ? 0.005 : 0;
    for (let i = count - 1; i > 0; i--) positions.push(-points[i][0] + tuck, settle(points[i][1], points[i][2]), points[i][2] - tuck);
    for (let i = 0; i < count; i++) positions.push(points[i][0] - (i ? tuck : 0), settle(points[i][1], points[i][2]), points[i][2] - tuck);
    if (row === 0) return;
    for (let i = 0; i + 1 < around; i++) {
      const [a, b, c, d] = [(row - 1) * around + i, (row - 1) * around + i + 1, row * around + i, row * around + i + 1];
      index.push(a, b, c, b, d, c);
    }
  });
  const last = (rows.length - 1) * around;
  const middle = positions.length / 3;
  positions.push(0, settle(1.208, -0.13), -0.13);
  for (let i = 0; i + 1 < around; i++) index.push(middle, last + i, last + i + 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// --- Helpers this machine needs ------------------------------------------------------------------------

const V = (point) => new THREE.Vector3(...point);
const UP = new THREE.Vector3(0, 1, 0);
/** A point that lies `distance` from `from` in the direction `way`. */
const step = (from, way, distance) => from.map((value, i) => value + way[i] * distance);
const heading = (from, to) => V(to).sub(V(from)).normalize().toArray();

/** Puts a shape made around y at `at`, with its y axis along `way`. `side` says where its x axis goes. */
function along(geometry, at, way, side) {
  const y = V(way).normalize();
  const matrix = new THREE.Matrix4();
  if (side) {
    const z = V(side).cross(y).normalize();
    matrix.makeBasis(y.clone().cross(z), y, z);
  } else matrix.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, y));
  return geometry.applyMatrix4(matrix.setPosition(...at));
}

/**
 * Two tubes that meet at an angle, with the outer corner cut flat where the mirror sits: the joint of an
 * optical arm. Light comes in along `a` and leaves along `b`.
 */
function elbow(at, a, b, radius, { before = 0.03, after = 0.03, cut = 0.45, segments = 24 } = {}) {
  const [inward, outward] = [V(a).normalize(), V(b).normalize()];
  const seam = inward.clone().add(outward).normalize();
  const cap = inward.clone().sub(outward).normalize();
  const positions = [];
  const rim = [];
  const tubeTo = (way, reach, sign) => {
    // `way` runs towards the corner. Each line on the tube stops at the seam or at the flat cut.
    const e1 = cap.clone().addScaledVector(way, -cap.dot(way)).normalize();
    const e2 = way.clone().cross(e1);
    const end = (angle) => {
      const out = e1.clone().multiplyScalar(Math.cos(angle) * radius).addScaledVector(e2, Math.sin(angle) * radius);
      const toSeam = -out.dot(seam) * sign / (way.dot(seam) * sign);
      const toCut = (cut * radius - out.dot(cap)) / way.dot(cap);
      const point = out.clone().addScaledVector(way, Math.min(toSeam, toCut));
      if (toCut < toSeam) rim.push(point);
      return [out.clone().addScaledVector(way, -reach), point];
    };
    for (let i = 0; i < segments; i++) {
      const [p, q] = [end((i / segments) * Math.PI * 2), end(((i + 1) / segments) * Math.PI * 2)];
      for (const point of [p[0], q[0], p[1], q[0], q[1], p[1]]) positions.push(...point.toArray());
    }
  };
  tubeTo(inward, before, 1);
  tubeTo(outward.clone().negate(), after, -1);
  const middle = cap.clone().multiplyScalar(cut * radius);
  const [u, v] = [new THREE.Vector3().crossVectors(cap, seam).normalize(), seam];
  const ring = rim.map((point) => ({ point, angle: Math.atan2(point.dot(v), point.dot(u)) })).sort((p, q) => p.angle - q.angle);
  const flip = new THREE.Vector3().crossVectors(u, v).dot(cap) < 0;
  ring.forEach(({ point }, i) => {
    const next = ring[(i + 1) % ring.length].point;
    for (const corner of flip ? [middle, next, point] : [middle, point, next]) positions.push(...corner.toArray());
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.translate(...at);
  return smooth(geometry, 0.5);
}

/** Letters with real thickness: draws the text, follows its edges and raises them. Centred, `width` wide. */
async function letters(text, font, width, height, depth) {
  const [w, h] = [640, Math.round((640 * height) / width)];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${await fitted(text, font, { x: 4, y: h - 4, width: w - 8, height: h - 8 })}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => (x < 0 || y < 0 || x >= info.width || y >= info.height ? 0 : data[y * info.width + x]);
  // Marching squares: pieces of edge with the ink always on the same side, then joined end to end.
  const next = new Map();
  const key = ([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`;
  for (let y = -1; y < info.height; y++) {
    for (let x = -1; x < info.width; x++) {
      const c = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)];
      const mix = (a, b) => (127.5 - a) / (b - a);
      const edge = [[x + mix(c[0], c[1]), y], [x + 1, y + mix(c[1], c[2])], [x + mix(c[3], c[2]), y + 1], [x, y + mix(c[0], c[3])]];
      const code = c.reduce((sum, value, i) => sum + (value > 127.5 ? 1 << i : 0), 0);
      const pieces = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]], 10: [[0, 1], [2, 3]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]] }[code] ?? [];
      for (const [from, to] of pieces) next.set(key(edge[from]), edge[to]);
    }
  }
  const loops = [];
  while (next.size) {
    const first = next.keys().next().value;
    const loop = [];
    for (let k = first; next.has(k); ) {
      const point = next.get(k);
      next.delete(k);
      loop.push(point);
      k = key(point);
    }
    if (loop.length > 12) loops.push(simplify(loop, 0.45));
  }
  const scale = width / w;
  const toShape = (loop) => loop.map(([x, y]) => new THREE.Vector2((x - w / 2) * scale, (h / 2 - y) * scale));
  const shapes = loops.map(toShape).map((points) => ({ points, area: THREE.ShapeUtils.area(points) }));
  const outerSign = Math.sign(shapes.reduce((best, s) => (Math.abs(s.area) > Math.abs(best.area) ? s : best)).area);
  const outers = shapes.filter((s) => Math.sign(s.area) === outerSign).map((s) => new THREE.Shape(s.points));
  for (const hole of shapes.filter((s) => Math.sign(s.area) !== outerSign)) {
    const owner = outers.find((shape) => inside(hole.points[0], shape.getPoints()));
    owner?.holes.push(new THREE.Path(hole.points));
  }
  return outers.map((shape) => plate(shape, depth, { bevel: 0.0005, steps: 1 }));
}
function inside(point, polygon) {
  let odd = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = [polygon[i], polygon[j]];
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) odd = !odd;
  }
  return odd;
}
function simplify(loop, allowed) {
  const cut = (points) => {
    const [a, b] = [points[0], points.at(-1)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let [far, which] = [0, 0];
    points.forEach((p, i) => {
      const gap = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length;
      if (gap > far) [far, which] = [gap, i];
    });
    return far <= allowed ? [a, b] : [...cut(points.slice(0, which + 1)).slice(0, -1), ...cut(points.slice(which))];
  };
  const half = loop.length >> 1;
  return [...cut(loop.slice(0, half + 1)).slice(0, -1), ...cut([...loop.slice(half), loop[0]]).slice(0, -1)];
}

/**
 * Text that is exactly `width` wide and `height` high in its capitals, its lower left corner at `x`, `y`.
 * The drawing library ignores textLength, so this measures the ink first and then scales it.
 */
async function fitted(text, font, { x, y, width, height }) {
  const size = 200;
  const wide = size * (text.length + 1);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${size * 2}"><rect width="100%" height="100%" fill="#fff"/><text x="${size / 2}" y="${size * 1.4}" font-size="${size}" ${font}>${text}</text></svg>`;
  const { info } = await sharp(Buffer.from(svg)).trim({ background: '#fff', threshold: 40 }).png().toBuffer({ resolveWithObject: true });
  const [left, top] = [-info.trimOffsetLeft, -info.trimOffsetTop];
  const [sx, sy] = [width / info.width, height / info.height];
  return `<g transform="translate(${x - left * sx} ${y - (top + info.height) * sy}) scale(${sx} ${sy})"><text x="${size / 2}" y="${size * 1.4}" font-size="${size}" ${font}>${text}</text></g>`;
}

/** Text around a circle, for the rings of the two front switches. `from` and `to` are degrees from the top. */
const roundText = (text, { from, to, radius, size, below = false, font = 'Arial', middle = 128 }) =>
  [...text]
    .map((letter, i) => {
      const angle = from + ((to - from) * i) / (text.length - 1);
      const turn = (angle * Math.PI) / 180;
      const [x, y] = [middle + Math.sin(turn) * radius, middle - Math.cos(turn) * radius];
      return `<text transform="translate(${x} ${y}) rotate(${below ? angle + 180 : angle})" text-anchor="middle" font-family="${font}" font-weight="700" font-size="${size}">${letter}</text>`;
    })
    .join('');

// --- Pictures ------------------------------------------------------------------------------------------

/** The start page of the touch screen. The fifth mode on the real screen is left off on purpose. */
function startPage() {
  const grid = (n, r) =>
    Array.from({ length: n * n }, (_dot, i) => `<circle cx="${(((i % n) - (n - 1) / 2) * 40) / (n - 1)}" cy="${((Math.floor(i / n) - (n - 1) / 2) * 40) / (n - 1)}" r="${r}"/>`).join('');
  const mesh = [-20, -12, -4, 4, 12, 20].map((v) => `M${v} -21V21M-21 ${v}H21`).join('');
  const modes = [
    ['Impulse Mode', '<path d="M-28 3H-16L-10 -7L-3 17L5 -22L12 12L17 3H28" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>'],
    ['Fractional', `<g fill="#fff" opacity=".75">${grid(9, 1.1)}</g>`],
    ['Ablative', `<path d="${mesh}" stroke="#fff" stroke-width="2.4" fill="none"/><g fill="#fff">${grid(6, 2.5)}</g>`],
    ['Combo', `<g fill="#fff">${grid(6, 3.3)}</g><path d="${mesh}" stroke="#fff" stroke-width="1.2" fill="none"/>`],
  ];
  const icons = modes.map(([name, sign], i) => {
    const x = 512 + (i - 1.5) * 172;
    return `<rect x="${x - 70}" y="180" width="140" height="184" rx="10" fill="#fff" opacity=".22"/>
      <circle cx="${x}" cy="252" r="51" fill="url(#mode)" stroke="#8db8ee" stroke-width="2"/><circle cx="${x}" cy="252" r="45" fill="none" stroke="#cfe2fb" stroke-width="1.5"/>
      <g transform="translate(${x} 252)">${sign}</g>
      <text x="${x}" y="338" text-anchor="middle" font-family="Segoe UI" font-weight="600" font-size="19" fill="#16202c">${name}</text>`;
  });
  const teeth = Array.from({ length: 8 }, (_tooth, i) => `<rect x="-3.6" y="-17" width="7.2" height="8" transform="rotate(${i * 45})"/>`).join('');
  return paint(
    `<defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fbdd2"/><stop offset=".3" stop-color="#c9dbe7"/><stop offset=".62" stop-color="#dfe9ef"/><stop offset="1" stop-color="#eaf0f3"/></linearGradient>
      <radialGradient id="glow" cx=".47" cy=".42" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="mode" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9cdf8"/><stop offset="1" stop-color="#6ea6ee"/></linearGradient>
    </defs>
    <rect width="1024" height="576" fill="url(#sky)"/><rect width="1024" height="576" fill="url(#glow)"/>
    <path d="M0 400C180 350 330 440 520 405S860 330 1024 380V470C830 420 700 480 520 460S160 440 0 490Z" fill="#fff" opacity=".35"/>
    <path d="M0 300C140 330 260 420 430 410M600 400C760 370 880 420 1024 330" stroke="#fff" stroke-width="3" opacity=".5" fill="none"/>
    ${icons.join('')}
    <circle cx="942" cy="478" r="29" fill="#f5f8fa" stroke="#d4dee6" stroke-width="2"/>
    <g transform="translate(942 478)" fill="#8e1a20">${teeth}<circle r="12.5"/><circle r="6" fill="#f5f8fa"/></g>`,
    1024,
    576,
  );
}

const serif = 'font-family="Times New Roman"';
/** The name on the front, reading upwards. The tall first letter hangs below the line under the rest. */
const wordmark = async (colour) =>
  ink(
    `<g transform="translate(0 1024) rotate(-90)" fill="#000">
      ${await fitted('F', serif, { x: 8, y: 240, width: 140, height: 226 })}
      ${await fitted('RACTENZA', serif, { x: 106, y: 198, width: 900, height: 128 })}
      <rect x="158" y="211" width="848" height="8"/>
    </g>`,
    256,
    1024,
    colour,
    { roughness: 0.4 },
  );

/** The pattern of slots and holes in the sides: two lens shapes with staggered slots between them. */
function slots(colour) {
  const columns = 10;
  const parts = [];
  const toY = (v) => ((v - 150) / 1560) * 1024;
  for (let c = 0; c < columns; c++) {
    const out = Math.abs(c - 4.5) / 4.5;
    const x = ((c + 0.5) / columns) * 256;
    const slot = (from, to) => to - from > 4 && parts.push(`<rect x="${x - 5.2}" y="${toY(from)}" width="10.4" height="${toY(to) - toY(from)}" rx="5"/>`);
    const bent = (middle, edge) => middle + (edge - middle) * out ** 1.7;
    for (const [middle, edge] of [[170, 212], [212, 255], [252, 296], [1598, 1566], [1638, 1605], [1680, 1650]]) {
      if ((middle === 170 || middle === 1680) && c % 2 === 0) continue;
      parts.push(`<circle cx="${x}" cy="${toY(bent(middle, edge))}" r="4.6"/>`);
    }
    const bands = [[287, 318, 332, 347], [342, 388, 396, 422], [417, 517, 466, 513], [545, 645, 543, 592], [1190, 1290, 1243, 1295], [1318, 1427, 1322, 1372], [1450, 1503, 1415, 1446], [1528, 1555, 1497, 1512]];
    for (const [a, b, ea, eb] of bands) slot(bent(a, ea), bent(b, eb));
    const [top, bottom] = [bent(678, 628), bent(1158, 1216)];
    for (let y = 478 + (c % 2) * 71; y < bottom; y += 143) slot(Math.max(top, y + 12), Math.min(bottom, y + 131));
  }
  return ink(`<g fill="#000">${parts.join('')}</g>`, 256, 1024, colour, { roughness: 0.9 });
}

// --- The machine ---------------------------------------------------------------------------------------

export async function build() {
  const m = machine('fractenza-co2-laser');
  const { add, group } = m;

  const skin = {
    casing: shell('#4e5151', { roughness: 0.4, coat: 0.5, coatRoughness: 0.24 }),
    panel: shell('#555757', { roughness: 0.48, coat: 0.3, coatRoughness: 0.3 }),
    gap: matte('#08090a', 0.9),
    arm: shell('#4a4b4b', { roughness: 0.4, coat: 0.4, metalness: 0.2 }),
    armDark: matte('#141518', 0.55),
    grip: shell('#5e6060', { roughness: 0.38, coat: 0.5, metalness: 0.2 }),
    silver: shell('#f3f2ee', { roughness: 0.38, coat: 0.25, metalness: 0.15 }),
    bright: metal('#d9dde1', 0.22),
    letters: shell('#c3c7c4', { roughness: 0.34, coat: 0.3, metalness: 0.5 }),
    label: matte('#eef0f1', 0.4),
    glass: shell('#050607', { roughness: 0.12, coat: 0.6, coatRoughness: 0.08 }),
    hose: matte('#d6d8d6', 0.45),
    cable: matte('#17181a', 0.5),
    tyre: matte('#5a5c5f', 0.55),
    hub: matte('#46484c', 0.5),
    hood: matte('#35373a', 0.5),
    yellow: shell('#f2c912', { roughness: 0.4, coat: 0.3 }),
    red: shell('#e0261a', { roughness: 0.3, coat: 0.6 }),
    blue: matte('#2f8fd0', 0.4),
  };

  const body = casing(add, skin);
  await dress(add, body, skin);
  frontBar(add, skin);
  sideHandles(add, skin);
  await switches(add, skin);
  base(add, group, skin);
  await touchScreen(add, group, skin);
  const arm = opticalArm(add, skin);

  return { ...m, spots: { screen: SCREEN.at, arm: arm.spot, handpiece: arm.handpiece, controls: [0, 0.863, 0.166], handle: [0.05, BAR.y, BAR.z] } };
}

function casing(add, skin) {
  const body = add(moulding(), skin.casing, { name: 'casing' });
  // The back half sits a little inside the moulding, so the edge between them shows as a step.
  const STEP = 0.0045;
  const rear = curve([[0.17, -0.176], [0.3, -0.167], [0.42, -0.16], [0.55, -0.155], [0.75, -0.151], [1.06, -0.151]]);
  const sections = [0.17, 0.21, 0.28, 0.35, 0.42, 0.5, 0.6, 0.7, 0.8, 0.88, 0.94, 1, 1.06].map((y) => {
    const [from, to] = [rear(y), 0.072];
    return { y, w: (halfWidth(y) - STEP) * 2, d: to - from, z: (from + to) / 2, rf: 0.004, rb: 0.018 };
  });
  const panel = add(loft(sections, { corner: 4, side: 3 }), skin.panel, { name: 'rear panel' });

  for (const side of [-1, 1]) {
    // The dark line under the edge of the moulding.
    add(strip(Array.from({ length: 34 }, (_row, i) => {
      const y = 0.172 + (i / 33) * 0.81;
      return [side * (halfWidth(y) - STEP + 0.0004), y, mouldingEnd(y)];
    }), [0, 0, -0.0035], side), skin.gap);
    add(strip(Array.from({ length: 34 }, (_row, i) => {
      const y = 0.172 + (i / 33) * 0.81;
      return [side * halfWidth(y), y, mouldingEnd(y)];
    }), [-side * STEP, 0, 0], -side), skin.casing);
    // Where the back cover meets the sides, with its screws.
    add(strip(Array.from({ length: 20 }, (_row, i) => {
      const y = 0.19 + (i / 19) * 0.73;
      return [side * (halfWidth(y) - STEP + 0.0004), y, rear(y) + 0.0215];
    }), [0, 0, -0.0012], side), skin.gap);
    for (const y of [0.24, 0.5, 0.78]) {
      add(cylinder(0.0028, 0.0012, { segments: 10 }), skin.bright, { at: [side * (halfWidth(y) - STEP + 0.0003), y, rear(y) + 0.028], turn: [0, 0, Math.PI / 2] });
    }
  }
  // A flat cover on top carries the arm and the cables.
  add(box(0.25, 0.03, 0.15, 0.008, 3), skin.casing, { at: [0, 1.1975, -0.136] });
  // No photo shows the back: a flat cover, a row of slots and the mains socket, as plain as possible.
  add(plate(roundRect(0.216, 0.6, 0.012), 0.004, { bevel: 0.001, steps: 1, curve: 4 }), skin.panel, { at: [0, 0.6, -0.1565], turn: [0, Math.PI, 0] });
  for (let i = 0; i < 7; i++) add(box(0.11, 0.004, 0.002, 0.001, 1), skin.gap, { at: [0, 0.74 + i * 0.012, -0.1583] });
  add(box(0.056, 0.05, 0.012, 0.003, 1), skin.armDark, { at: [0.06, 0.26, -0.168] });
  add(box(0.03, 0.022, 0.002, 0.002, 1), skin.gap, { at: [0.06, 0.256, -0.1745] });
  return { body, panel };
}

/** A narrow band of surface that follows `points`, as wide as `across`. */
function strip(points, across, side) {
  const positions = [];
  const index = [];
  points.forEach((point, i) => {
    positions.push(...point, ...point.map((value, k) => value + across[k]));
    if (i === 0) return;
    const [a, b, c, d] = [i * 2 - 2, i * 2 - 1, i * 2, i * 2 + 1];
    if (side > 0) index.push(a, b, c, b, d, c);
    else index.push(a, c, b, b, c, d);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** What is printed, cut or lit on the casing. */
async function dress(add, { body, panel }, skin) {
  add(drape(sheet(0.078, 0.304, 8, 24), body, { at: [0.0575, 0.4275, 0.3], lift: 0.0007 }), await wordmark('#d8d0c6'), { name: 'name' });
  const pattern = await slots('#050607');
  for (const side of [-1, 1]) {
    add(drape(sheet(0.084, 0.428, 4, 22), panel, { at: [side * 0.3, 0.427, -0.05], turn: [0, side * (Math.PI / 2), 0], direction: [-side, 0, 0], lift: 0.0006 }), pattern, { name: 'vents' });
  }
  for (const part of await letters('CKBS', 'font-family="Georgia" font-weight="700"', 0.132, 0.0315, 0.0036)) {
    // Turned to lie flat on the floor of the pocket, which leans back a little.
    add(part, skin.letters, { at: [-0.004, 0.9975, 0.1218], turn: [-0.11, 0, 0] });
  }
  // The light in the slot, and the glow it throws on the slot around it.
  const line = (width, lift) => drape(sheet(width, 0.318, 1, 26), body, { at: [0, 0.5065, 0.3], lift });
  add(line(0.0095, 0.0006), light('#3a34d8', 0.4, '#0a0a1c'), { name: 'glow' });
  add(line(0.0052, 0.0013), light('#a3a4ff', 1.6), { name: 'light' });
}

function frontBar(add, skin) {
  const { y, z, half, radius } = BAR;
  add(box(half * 2, radius * 2, 0.02, 0.0015, 1), skin.silver, { at: [0, y, z - 0.01], name: 'handle' });
  for (const side of [-1, 1]) {
    // The end tubes are cut at a slant, so the bar does not end in a sharp corner.
    const geometry = new THREE.CylinderGeometry(radius, radius, 0.04, 36, 1);
    geometry.rotateX(Math.PI / 2);
    geometry.translate(0, 0, -0.02);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      if (position.getZ(i) > -0.001) position.setZ(i, -0.0002 - Math.max(0, side * position.getX(i)) * 0.85);
    }
    add(smooth(geometry, 0.5), skin.silver, { at: [side * half, y, z] });
    add(cylinder(radius * 0.93, 0.07, { segments: 28 }), skin.casing, { at: [side * (half - 0.001), y, z - 0.07], turn: [Math.PI / 2, 0, 0] });
  }
}

function sideHandles(add, skin) {
  // Seen from above: a thick rounded end at the front socket, then a bow back into the casing.
  const bow = (points) => new THREE.SplineCurve(points.map(([x, z]) => new THREE.Vector2(x, -z))).getPoints(20).map(({ x, y }) => [x, y]);
  const outer = bow([[0.187, 0.004], [0.2, 0.0035], [0.2088, -0.003], [0.2122, -0.015], [0.2128, -0.05], [0.2112, -0.09], [0.2062, -0.125], [0.1965, -0.152], [0.182, -0.172], [0.165, -0.18], [0.149, -0.181]]);
  const inner = bow([[0.149, -0.166], [0.165, -0.165], [0.178, -0.157], [0.189, -0.14], [0.1955, -0.115], [0.198, -0.08], [0.1975, -0.045], [0.194, -0.03], [0.187, -0.026]]);
  const shape = outline([...outer, ...inner], 0);
  for (const side of [-1, 1]) {
    const handle = plate(shape, 0.036, { bevel: 0.003, steps: 2 });
    add(place(handle, { turn: [-Math.PI / 2, 0, 0], scale: [1, 1, 1] }), skin.silver, { at: [0, 1.075, 0], scale: [side, 1, 1] });
    add(cylinder(0.0155, 0.04, { segments: 22 }), skin.armDark, { at: [side * 0.17, 1.072, -0.012], turn: [0, 0, Math.PI / 2] });
    add(cylinder(0.0185, 0.008, { segments: 22 }), skin.casing, { at: [side * 0.153, 1.072, -0.012], turn: [0, 0, Math.PI / 2] });
    for (const z of [-0.036, -0.118]) {
      add(cylinder(0.0026, 0.0012, { segments: 10 }), skin.armDark, { at: [side * (z < -0.1 ? 0.2078 : 0.2126), 1.076, z], turn: [0, 0, Math.PI / 2] });
    }
  }
}

async function switches(add, skin) {
  const black = '#15130a';
  const top = 0.863;
  const bottom = 0.786;
  const ring = (y) => frontZ(0, y);
  for (const y of [top, bottom]) {
    const z = ring(y);
    add(cylinder(0.0247, 0.004, { segments: 40 }), skin.armDark, { at: [0, y, z + 0.0005], turn: [Math.PI / 2, 0, 0] });
    add(cylinder(0.0225, 0.0024, { segments: 40 }), skin.yellow, { at: [0, y, z + 0.0026], turn: [Math.PI / 2, 0, 0] });
  }
  const size = 0.045;
  add(sheet(size, size), await ink(roundText('EMERGENCY', { from: -84, to: 84, radius: 90, size: 37, font: 'Times New Roman' }), 256, 256, black), { at: [0, top, ring(top) + 0.0044] });
  add(
    sheet(size, size),
    await ink(roundText('START', { from: -48, to: 48, radius: 87, size: 36 }) + roundText('ON/OFF', { from: 226, to: 134, radius: 112, size: 34, below: true }), 256, 256, black),
    { at: [0, bottom, ring(bottom) + 0.0044] },
  );
  // Emergency stop: a yellow neck and a red mushroom head.
  const front1 = ring(top) + 0.0035;
  add(cylinder(0.0115, 0.014, { segments: 24 }), skin.yellow, { at: [0, top, front1 + 0.006], turn: [Math.PI / 2, 0, 0] });
  add(
    turned([[0, 0], [0.0125, 0], [0.0158, 0.003], [0.0162, 0.008], [0.0148, 0.0125], [0.0095, 0.0152], [0, 0.016]], { segments: 32, crease: 0.9 }),
    skin.red,
    { at: [0, top, front1 + 0.011], turn: [Math.PI / 2, 0, 0], name: 'emergency stop' },
  );
  // Start: a steel ring around a lit button with the power sign.
  const front2 = ring(bottom) + 0.0035;
  add(turned([[0.0092, 0], [0.0125, 0], [0.0125, 0.0025], [0.0105, 0.0036], [0.0092, 0.0024]], { segments: 32 }), skin.bright, { at: [0, bottom, front2], turn: [Math.PI / 2, 0, 0] });
  const power = await paint(
    `<rect width="128" height="128" fill="#9fd0ff"/><circle cx="64" cy="64" r="44" fill="#eaf5ff"/><g stroke="#1f62c8" stroke-width="9" fill="none" stroke-linecap="round"><path d="M46 46a26 26 0 1 0 36 0"/><path d="M64 34v28"/></g>`,
    128,
  );
  add(new THREE.CircleGeometry(0.0094, 28), display(power, 1), { at: [0, bottom, front2 + 0.0016], name: 'start' });
}

/** The star base: a low tray under the casing, four short legs and the castors. */
function base(add, group, skin) {
  add(
    loft(
      [
        { y: 0.104, w: 0.3, d: 0.325, z: 0.002, r: 0.045, bulge: 0.006 },
        { y: 0.108, w: 0.312, d: 0.337, z: 0.002, r: 0.05, bulge: 0.008 },
        { y: 0.155, w: 0.337, d: 0.35, z: 0.004, r: 0.052, bulge: 0.016 },
        { y: 0.166, w: 0.338, d: 0.35, z: 0.004, r: 0.052, bulge: 0.016 },
        { y: 0.1705, w: 0.331, d: 0.343, z: 0.004, r: 0.05, bulge: 0.015 },
      ],
      { corner: 6, side: 8 },
    ),
    skin.casing,
  );
  add(loft([{ y: 0.16, w: 0.325, d: 0.335, r: 0.05, bulge: 0.006 }, { y: 0.18, w: 0.325, d: 0.335, r: 0.05, bulge: 0.006 }], { side: 4 }), skin.gap);

  // Each leg runs out to its castor and slopes down. Its sections are [distance, width, bottom, top].
  const legs = [[0, 0.14, 0.116, 0.166], [0.03, 0.118, 0.108, 0.178], [0.055, 0.088, 0.101, 0.175], [0.08, 0.07, 0.097, 0.167], [0.115, 0.058, 0.0945, 0.153], [0.15, 0.053, 0.0935, 0.1405], [0.158, 0.049, 0.0945, 0.1365], [0.163, 0.04, 0.098, 0.13]];
  const way = heading([0, 0, 0], [1, 0, 1]);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const sections = legs.map(([y, w, low, high]) => ({ y, w, d: high - low, z: (low + high) / 2, r: y < 0.02 ? 0.02 : 0.017 }));
      const out = [sx * way[0], 0, sz * way[2]];
      const start = [sx * (CASTOR.x + 0.0135) - out[0] * 0.163, 0, sz * (CASTOR.z + 0.0135) - out[2] * 0.163];
      const y = V(out);
      const x = y.clone().cross(UP);
      const leg = loft(sections, { corner: 5, side: 3 }).applyMatrix4(new THREE.Matrix4().makeBasis(x, y, UP).setPosition(...start));
      add(leg, skin.casing);
    }
  }
  // The castors stand as they do in the photos: front brakes outwards, rear wheels turned at random.
  twinCastor(add, group, skin, [-CASTOR.x, CASTOR.z], Math.atan2(-0.5, 0.87), true);
  twinCastor(add, group, skin, [CASTOR.x, CASTOR.z], Math.atan2(0.5, 0.87), true);
  twinCastor(add, group, skin, [-CASTOR.x, -CASTOR.z], Math.atan2(-0.9, -0.4), false);
  twinCastor(add, group, skin, [CASTOR.x, -CASTOR.z], Math.atan2(-0.7, 0.7), false);
}

/** Two wheels with closed faces around a hood. `yaw` is the way the wheels and the brake point. */
function twinCastor(add, group, skin, [x, z], yaw, brake) {
  const { radius, top } = CASTOR;
  const parent = group({ at: [x, 0, z], turn: [0, yaw, 0] });
  const axle = 0.021;
  const width = 0.0165;
  for (const side of [-1, 1]) {
    const wheel = turned(
      [[0, -width / 2], [radius * 0.9, -width / 2], [radius, -width * 0.25], [radius, width * 0.2], [radius * 0.93, width * 0.46], [radius * 0.84, width / 2]],
      { segments: 36, crease: 0.7 },
    );
    const at = { at: [side * 0.0185, radius, axle], turn: [0, 0, -side * (Math.PI / 2)], parent };
    add(wheel, skin.tyre, at);
    add(turned([[radius * 0.845, width * 0.5], [radius * 0.825, width * 0.4], [radius * 0.805, width * 0.52], [radius * 0.5, width * 0.58], [0, width * 0.6]], { segments: 36, crease: 0.6 }), skin.hub, at);
  }
  const hood = new THREE.CylinderGeometry(radius * 0.97, radius * 0.97, 0.0205, 24, 1);
  add(hood, skin.hood, { at: [0, radius, axle], turn: [0, 0, Math.PI / 2], parent });
  add(box(0.032, 0.02, 0.034, 0.007, 2), skin.hood, { at: [0, 0.0735, 0.003], parent });
  add(cylinder(0.0135, 0.018, { segments: 18 }), skin.hood, { at: [0, 0.089, 0], parent });
  add(cylinder(0.009, 0.006, { segments: 14 }), skin.bright, { at: [0, top - 0.0035, 0], parent });
  if (!brake) return;
  add(box(0.032, 0.007, 0.034, 0.003, 2), skin.hood, { at: [0, 0.0735, axle + 0.026], turn: [0.42, 0, 0], parent });
  for (let i = 0; i < 4; i++) add(box(0.031, 0.003, 0.0028, 0.001, 1), skin.tyre, { at: [0, 0.0755 - i * 0.0026, axle + 0.0265 + i * 0.0057], turn: [0.42, 0, 0], parent });
}

async function touchScreen(add, group, skin) {
  const parent = group({ at: SCREEN.at, turn: [SCREEN.lean, 0, 0] });
  const [width, height, depth] = SCREEN.body;
  add(plate(roundRect(width, height, 0.011), depth, { bevel: 0.003, steps: 3, curve: 6 }), skin.silver, { at: [0, 0, -depth / 2 - 0.0012], parent });
  add(plate(roundRect(...SCREEN.glass, 0.008), 0.0016, { bevel: 0.0005, steps: 1, curve: 6 }), skin.glass, { at: [0, 0, -0.0008], parent });
  add(sheet(...SCREEN.lit, 8, 8), display(await startPage(), 0.92), { at: [0, 0.001, 0.0005], name: 'screen', parent });
  // The black back of the screen and the joint it tilts on.
  add(box(0.318, 0.168, 0.026, 0.01, 3), skin.casing, { at: [0, -0.004, -depth - 0.012], parent });
  add(box(0.12, 0.09, 0.07, 0.012, 2), skin.armDark, { at: [0, -0.004, -0.07], parent });
  // The silver hook under the screen runs back to the casing.
  add(tube([[-0.004, 1.158, 0.118], [-0.004, 1.137, 0.118], [-0.0035, 1.1265, 0.108], [0, 1.124, 0.092], [0.006, 1.129, 0.076], [0.008, 1.131, 0.05]], 0.0052, { segments: 26, radial: 12 }), skin.silver);
}

// --- The arm -------------------------------------------------------------------------------------------

/**
 * The folded arm: a turret, a square bar with the spring sleeve, the first tube beside it, a turn at the
 * top, the second tube coming down, and the handpiece hanging in its clip.
 */
function opticalArm(add, skin) {
  const turret = [TURRET.x, TURRET.elbow, TURRET.z];
  const barAt = [0.065, 1.491, -0.19]; // a point on the middle of the square bar
  const up = heading(barAt, [0.3235, 1.931, -0.1855]);
  const right = [up[1], -up[0], 0]; // from the bar to the first tube
  const onBar = (s) => step(barAt, up, s);
  const onTube = (s) => step(step(onBar(s), right, 0.03), [0, 0, 1], -0.004);

  // Turret, joint and bearing.
  add(turned([[0.046, 0], [0.046, 0.006], [0.038, 0.012], [0.034, 0.03], [0.034, 0.108], [0.0325, 0.112]], { segments: 36 }), skin.arm, { at: [turret[0], TURRET.deck, turret[2]] });
  add(cylinder(0.0345, 0.011, { segments: 36 }), skin.grip, { at: [turret[0], 1.3265, turret[2]] });
  add(cylinder(0.0335, 0.002, { segments: 36 }), skin.bright, { at: [turret[0], 1.3335, turret[2]] });
  add(turned([[0.0325, 0], [0.0325, 0.011], [0.0285, 0.017], [0.026, 0.018]], { segments: 36 }), skin.arm, { at: [turret[0], 1.3345, turret[2]] });
  const low = onTube(-0.128);
  const across = heading(turret, low);
  add(elbow(turret, [0, 1, 0], across, 0.0248, { before: 0.034, after: 0.03, segments: 32 }), skin.arm);
  const length = V(low).distanceTo(V(turret));
  add(along(turned([[0.0255, 0], [0.0285, 0.002], [0.0285, 0.005]], { segments: 32 }), step(turret, across, 0.026), across), skin.bright);
  add(along(cylinder(0.0278, length - 0.046, { segments: 32 }), step(turret, across, 0.029 + (length - 0.046) / 2), across), skin.arm);

  // The square bar with its white label, and the sleeve around it.
  const long = 0.66;
  const bar = (w, l, d, r) => box(w, l, d, r, 1);
  add(along(bar(0.027, long, 0.034, 0.0015), onBar(long / 2 - 0.135), up, right), skin.arm);
  add(along(bar(0.0262, 0.098, 0.001, 0.0004), step(onBar(0.047), [0, 0, 1], 0.0173), up, right), skin.label);
  add(along(cylinder(0.006, 0.006, { segments: 14 }), step(onBar(0.513), [0, 0, 1], 0.018), [0, 0, 1]), skin.bright);
  const sleeveAt = step(step(onBar(0.1), right, -0.014), [0, 0, 1], 0.014);
  add(along(sleeve(), sleeveAt, up, right), skin.arm, { name: 'sleeve' });

  // First tube, the turn at the top, and the second tube on its way down.
  const topLeft = onTube(0.555);
  const topRight = step(topLeft, [0.041, -0.019, -0.022], 1);
  const wrist = [0.199, 1.507, -0.199];
  const down = heading(topRight, wrist);
  add(elbow(low, [-across[0], -across[1], -across[2]].map((v) => -v), up, 0.0178, { before: 0.02, after: 0.026 }), skin.arm);
  const tubeOn = (from, way, total, profile) => add(along(turned(profile.map(([t, r]) => [r, t * total]), { segments: 26, crease: 0.35 }), from, way), skin.arm);
  tubeOn(onTube(-0.105), up, 0.635, [[0, 0.0178], [0.05, 0.0166], [0.07, 0.0155], [0.86, 0.0155], [0.9, 0.0165], [0.935, 0.0176], [1, 0.0176]]);
  const turnWay = heading(topLeft, topRight);
  add(elbow(topLeft, up, turnWay, 0.0192, { before: 0.028, after: 0.027, cut: 0.5 }), skin.arm);
  add(elbow(topRight, turnWay, down, 0.0192, { before: 0.025, after: 0.03, cut: 0.5 }), skin.arm);
  const run = V(topRight).distanceTo(V(wrist));
  tubeOn(step(topRight, down, 0.028), down, run - 0.05, [[0, 0.0185], [0.05, 0.0185], [0.055, 0.0165], [0.1, 0.0152], [0.2, 0.0165], [0.47, 0.017], [0.475, 0.0162], [0.86, 0.0162], [0.93, 0.0178], [1, 0.0198]]);
  for (const t of [0.047, 0.07]) add(along(cylinder(0.0187, 0.0009, { segments: 26, chamfer: 0.0001 }), step(topLeft, up, -t), up), skin.gap);

  // The wrist: two more joints, the screwed coupling and the handpiece.
  const second = [0.1495, 1.527, -0.198];
  const over = heading(wrist, second);
  const tip = [0.073, 1.313, -0.15];
  const hang = heading(second, tip);
  const onHand = (s) => step(second, hang, s);
  add(elbow(wrist, down, over, 0.0198, { before: 0.024, after: 0.026, cut: 0.5, segments: 28 }), skin.arm);
  add(elbow(second, over, hang, 0.0188, { before: 0.026, after: 0.022, cut: 0.5, segments: 28 }), skin.arm);
  const faceWay = heading([0, 0, 0], [-0.38, -0.25, 0.89]);
  add(along(cylinder(0.0165, 0.004, { segments: 28 }), step(wrist, faceWay, 0.0195), faceWay), skin.grip);
  const coupling = [[0, 0.0178], [0.004, 0.0178], [0.0045, 0.0168], [0.014, 0.0168], [0.0145, 0.0155], [0.036, 0.0155], [0.0365, 0.0172], [0.046, 0.0168], [0.05, 0.013], [0.056, 0.0125], [0.0565, 0.0142], [0.062, 0.0142], [0.066, 0.0105], [0.078, 0.0102], [0.0785, 0.0088], [0.1, 0.0088]];
  add(along(turned(coupling.map(([t, r]) => [r, t]), { segments: 26 }), onHand(0.02), hang), skin.arm);
  add(along(knurl(0.0176, 0.018), onHand(0.045), hang), skin.arm);

  const grip = [[0, 0.012], [0.0005, 0.019], [0.004, 0.0212], [0.022, 0.0208], [0.0225, 0.0202], [0.0235, 0.0208], [0.038, 0.021], [0.058, 0.0238], [0.076, 0.0272], [0.09, 0.0276], [0.102, 0.0258], [0.111, 0.0218], [0.115, 0.017], [0.1155, 0.01]];
  const gripAt = 0.112;
  add(along(turned(grip.map(([t, r]) => [r, t]), { segments: 32, crease: 0.45 }), onHand(gripAt), hang), skin.grip, { name: 'handpiece' });
  add(along(cylinder(0.0142, 0.007, { segments: 26 }), onHand(gripAt + 0.1185), hang), skin.blue);
  add(along(turned([[0.0095, 0], [0.0085, 0.008], [0.005, 0.01], [0.0045, 0.028], [0, 0.028]], { segments: 18 }), onHand(gripAt + 0.121), hang), skin.grip);
  // A button on the side towards the user, and the two screws next to it.
  const user = V([-0.28, 0, 1]).addScaledVector(V(hang), -V([-0.28, 0, 1]).dot(V(hang))).normalize().toArray();
  const aside = V(user).cross(V(hang)).toArray();
  const onGrip = (s, r, sideways = 0) => step(step(onHand(gripAt + s), user, r), aside, sideways);
  add(along(place(plate(roundRect(0.0115, 0.0185, 0.0057), 0.002, { bevel: 0.0006, steps: 1, curve: 5 }), { turn: [-Math.PI / 2, 0, 0] }), onGrip(0.034, 0.0207), user, aside), skin.arm);
  for (const [s, r, sideways] of [[0.014, 0.0165, 0.0125], [0.086, 0.0235, 0.014]]) add(along(cylinder(0.0021, 0.002, { segments: 10 }), onGrip(s, r, sideways), user), skin.gap);

  // The clip that holds the handpiece against the first tube.
  const neck = onHand(0.096);
  const hold = onTube(-0.028);
  const reach = heading(hold, neck);
  const gap = V(hold).distanceTo(V(neck));
  add(along(box(0.03, gap - 0.006, 0.026, 0.003, 2), step(hold, reach, gap / 2 + 0.002), reach, hang), skin.grip);
  add(along(turned([[0.0092, -0.012], [0.0165, -0.012], [0.0165, 0.012], [0.0092, 0.012]], { segments: 20 }), neck, hang), skin.arm);

  weight(add, skin, turret);
  const lines = { onBar, onTube, right, topRight, down, onHand, aside, user, gripAt };
  cables(add, skin, lines);
  return { spot: step(onTube(0.33), [0, 0, 1], 0.0155), handpiece: step(onHand(gripAt + 0.084), user, 0.0276) };
}

/** The hollow sleeve on the square bar. Its upper edge dips towards the front. */
function sleeve() {
  const radius = 0.0455;
  const segments = 40;
  const [half, wall] = [0.031, 0.0035];
  const wave = (angle) => 0.006 * Math.cos(angle * 2) + 0.007 * Math.cos(angle);
  const profile = [[0.033, -half], [radius - 0.003, -half], [radius, -half + 0.004], [radius, 0.016], [radius - 0.0007, 0.0168], [radius, 0.0176], [radius - 0.001, half], [radius - wall, half], [radius - wall, -half + 0.008], [0.033, -half + 0.007], [0.033, -half]];
  const geometry = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    if (y > 0) position.setY(i, y + wave(Math.atan2(z, x)) * (y / half));
    // A little flatter at the back, where it touches the first tube.
    if (z < 0) position.setZ(i, z * 0.86);
  }
  return smooth(geometry, 0.5);
}

/** A grip ring with ribs, centred, along y. */
function knurl(radius, height) {
  const ribs = 18;
  const points = [];
  for (let i = 0; i < ribs; i++) {
    for (const [t, r] of [[0.08, 1], [0.5, 1], [0.6, 0.92], [0.98, 0.92]]) {
      const angle = ((i + t) / ribs) * Math.PI * 2;
      points.push(new THREE.Vector2(Math.cos(angle) * radius * r * 1.04, Math.sin(angle) * radius * r * 1.04));
    }
  }
  return place(plate(new THREE.Shape(points), height, { bevel: 0.0008, steps: 1 }), { turn: [Math.PI / 2, 0, 0] });
}

/** The round counterweight behind the left end of the screen, and the catch on the turret. */
function weight(add, skin, turret) {
  const ring = [-0.158, 1.306, -0.112];
  const way = heading([0, 0, 0], [0.55, 0, 0.83]);
  const at = (distance) => step(ring, way, distance);
  add(along(turned([[0, -0.066], [0.03, -0.066], [0.037, -0.061], [0.0385, -0.05], [0.0385, -0.004]], { segments: 36, crease: 0.6 }), ring, way), skin.arm);
  add(along(turned([[0.0385, -0.006], [0.0405, -0.005], [0.041, 0.003], [0.0385, 0.006], [0.034, 0.005], [0.033, -0.004]], { segments: 36, crease: 0.9 }), ring, way), skin.bright);
  add(along(cylinder(0.0345, 0.006, { segments: 32 }), at(-0.004), way), skin.grip);
  const tab = plate(outline([[-0.011, 0, 0.002], [0.011, 0, 0.002], [0.011, 0.03, 0.005], [-0.011, 0.03, 0.005]]), 0.004, { bevel: 0.0008, steps: 1 });
  add(along(tab, at(-0.094), way, [0, 1, 0]), skin.arm);
  // The arm that carries it, from behind the bearing.
  const from = [turret[0] + 0.022, 1.372, turret[2] - 0.05];
  const to = step(at(-0.036), [0, 1, 0], 0.016);
  add(along(box(0.032, V(from).distanceTo(V(to)), 0.024, 0.004, 2), from.map((value, i) => (value + to[i]) / 2), heading(from, to), [0, 1, 0]), skin.arm);
  const block = [turret[0] - 0.036, 1.3415, turret[2] + 0.022];
  add(along(box(0.02, 0.026, 0.02, 0.003, 2), block, [-0.55, 0, 0.83], [0, 1, 0]), skin.grip);
  add(along(cylinder(0.0062, 0.008, { segments: 16 }), step(block, heading([0, 0, 0], [-0.55, 0, 0.83]), 0.015), [-0.55, 0, 0.83]), skin.bright);
}

/** The white air hose and the black cable, with the clips that hold them to the arm. */
function cables(add, skin, { onBar, onTube, right, topRight, down, onHand, aside, user, gripAt }) {
  const onSecond = (s, sideways, out) => step(step(step(topRight, down, s), right, sideways), [0, 0, 1], out);
  // Out of the handpiece through a ribbed sleeve.
  const root = step(step(onHand(gripAt + 0.004), aside, 0.0125), user, 0.002);
  const ways = [step(root, heading([0, 0, 0], [0.4, 0.9, 0]), 0.012), step(root, heading([0, 0, 0], [0.62, 0.78, 0.02]), 0.028)];
  const end = step(ways[1], [0.85, 0.5, 0.1], 0.01);
  add(tube([root, ...ways, end], 0.0042, { segments: 16, radial: 10 }), skin.armDark);
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const point = new THREE.CatmullRomCurve3([root, ...ways, end].map(V));
    add(along(cylinder(0.0052, 0.0026, { segments: 12, chamfer: 0.0006 }), point.getPointAt(t).toArray(), point.getTangentAt(t).toArray()), skin.armDark);
  }
  const white = [
    ways[1], end, [0.172, 1.4415, -0.172], [0.2, 1.4265, -0.172], [0.233, 1.433, -0.185], [0.263, 1.46, -0.202], [0.2835, 1.502, -0.214], [0.2835, 1.54, -0.221], [0.27, 1.575, -0.2245],
    onSecond(0.33, 0.006, -0.0215), onSecond(0.235, -0.006, -0.021), onSecond(0.13, 0.008, -0.022), onSecond(0.065, 0.022, -0.012), onSecond(0.03, 0.034, 0.012), onSecond(-0.004, 0.032, 0.03),
    [0.397, 1.969, -0.163], [0.36, 1.9735, -0.156], [0.326, 1.967, -0.1565], [0.298, 1.944, -0.166], [0.283, 1.914, -0.185], step(step(onBar(0.44), right, -0.004), [0, 0, 1], -0.0215),
    step(step(onBar(0.36), right, 0.006), [0, 0, 1], -0.0235), step(step(onBar(0.22), right, 0.03), [0, 0, 1], -0.026), step(step(onBar(0.12), right, 0.05), [0, 0, 1], -0.026), step(step(onBar(0.07), right, 0.026), [0, 0, 1], -0.0275),
    step(step(onBar(0.035), right, -0.008), [0, 0, 1], -0.024), [0.036, 1.492, -0.204], [-0.002, 1.47, -0.204], [-0.031, 1.441, -0.2], [-0.042, 1.41, -0.19], [-0.045, 1.36, -0.178], [-0.03, 1.31, -0.168], [0.01, 1.286, -0.158], [0.05, 1.281, -0.144], [0.077, 1.269, -0.128], [0.086, 1.24, -0.122], [0.086, 1.212, -0.122],
  ];
  add(tube(white, 0.0031, { segments: 190, radial: 8 }), skin.hose);
  add(cylinder(0.0115, 0.02, { segments: 20 }), skin.bright, { at: [0.086, 1.219, -0.122] });
  add(cylinder(0.0085, 0.008, { segments: 16 }), skin.silver, { at: [0.086, 1.232, -0.122] });

  const black = [
    [0.113, 1.206, -0.165], [0.114, 1.24, -0.168], [0.126, 1.288, -0.18], [0.155, 1.327, -0.198], [0.2, 1.372, -0.215], [0.236, 1.423, -0.222], [0.256, 1.49, -0.226], [0.27, 1.56, -0.226],
    onSecond(0.315, 0.0235, 0.002), onSecond(0.235, 0.0215, 0.004), onSecond(0.16, 0.0215, 0.002), onSecond(0.1, 0.021, 0), onSecond(0.05, 0.03, 0), onSecond(0.0, 0.034, -0.002), [0.423, 1.98, -0.224], [0.4, 1.998, -0.219], [0.37, 1.999, -0.214], [0.341, 1.985, -0.212],
    step(onTube(0.5), right, -0.016).map((v, i) => v + [0, 0, -0.012][i]), step(step(onTube(0.44), right, -0.004), [0, 0, 1], 0.0185), step(step(onTube(0.37), right, 0.009), [0, 0, 1], 0.0165),
    step(step(onTube(0.27), right, -0.003), [0, 0, 1], 0.0185), step(step(onTube(0.16), right, -0.006), [0, 0, 1], 0.018), step(step(onTube(0.05), right, 0.002), [0, 0, 1], 0.018), step(step(onTube(-0.05), right, -0.004), [0, 0, 1], 0.019), step(onTube(-0.105), [0, 0, 1], 0.012),
  ];
  add(tube(black, 0.0021, { segments: 170, radial: 7 }), skin.cable);
  add(cylinder(0.0065, 0.012, { segments: 14 }), skin.armDark, { at: [0.113, 1.217, -0.165] });

  // Bands around the tubes, each with a small hook for the lines.
  const band = (at, way, radius, hook, size = 0.014) => {
    add(along(cylinder(radius, size, { segments: 26, chamfer: 0.0008 }), at, way), skin.armDark);
    for (const spot of hook) add(along(box(0.009, size * 0.95, 0.009, 0.002, 1), spot, way, right), skin.armDark);
  };
  band(onSecond(0.235, 0, 0), down, 0.0188, [onSecond(0.235, 0.0215, 0.004), onSecond(0.235, -0.006, -0.021)]);
  band(onSecond(0.1, 0, 0), down, 0.0168, [onSecond(0.1, 0.021, 0), onSecond(0.1, 0.004, -0.02)], 0.01);
  band(onTube(0.37), up3(onTube), 0.0168, [step(step(onTube(0.37), right, 0.009), [0, 0, 1], 0.0165)], 0.011);
  band(onTube(0.22), up3(onTube), 0.0168, [step(step(onTube(0.22), right, 0.006), [0, 0, 1], -0.019)], 0.012);
  for (const s of [0.44, 0.06]) add(along(box(0.013, 0.012, 0.009, 0.002, 1), step(step(onBar(s), right, s > 0.1 ? -0.004 : 0.018), [0, 0, 1], -0.0205), up3(onTube), right), skin.armDark);
}
const up3 = (onTube) => heading(onTube(0), onTube(1));
