/**
 * SmoothPro: a hair removal laser. White cabinet on castors, a white arch that carries the screen, and one
 * handpiece that hangs in a fork on the +x side.
 *
 * The sizes were measured by fitting one camera to each of the three photos of the whole machine at the
 * same time. That gives every proportion, to about 2 mm, but not the scale.
 */
// CONFIRM: height 1.21 m. Not printed anywhere. It follows from reading the display as 15.6 inch (345 x 194 mm).
// With that, the power button comes out at 24.5 mm (a usual size is 25), the lamps of the light band stand
// 8.2 mm apart (usual: 8.3) and the castors are 80 mm high, so the three agree with each other.
import { box, clear, cylinder, display, drape, hose, ink, loft, machine, matte, metal, outline, paint, place, plate, roundRect, sheet, shell, smooth, THREE, tube, turned } from './kit.mjs';

const QUARTER = Math.PI / 2;
const { lerp, smoothstep, clamp } = THREE.MathUtils;

/** Main sizes. Widths are given from the middle, so they are half sizes. */
const BASE = { bottom: 0.1097, shoulder: 0.273, top: 0.3175, x: 0.2044, z: 0.247, r: 0.065 };
const BAND = { bottom: 0.3165, top: 0.338, x: 0.1762, z: 0.2245, r: 0.037 };
const CABINET = { bottom: 0.3375, top: 0.8913, x: 0.182, zBottom: 0.224, zTop: 0.232, rBottom: 0.042, rTop: 0.053 };
const BACK_EDGE = 0.045;
const ARCH = { x: 0.2068, top: 1.126, r: 0.0645, front: 0.088, back: -0.0865, foot: 0.5862, footR: 0.042, white: 0.0135, black: 0.0115 };
const SCREEN = { at: [0.0017, 1.088, 0.2182], tilt: -0.3435, w: 0.3953, h: 0.2576, view: [0.3454, 0.1943] };
/** The handle of the handpiece lies in the fork along z. Its head is behind, with the screen on top. */
const DOCK = { x: 0.262, y: 0.952 };
const FORK = { back: 0.139, front: 0.158 };
const PLUG = { y: 0.6095, front: 0.2885 };

export async function build() {
  const m = machine('smoothpro');
  const paints = await createPaints();

  const cabinet = addBody(m, paints);
  await addLights(m, paints, cabinet.band);
  await addLettering(m, paints, cabinet.shell);
  addVents(m, paints);
  addArch(m, paints);
  addHandleBar(m, paints);
  await addButton(m, paints);
  addPlug(m, paints);
  await addScreen(m, paints);
  addFork(m, paints);
  addCup(m, paints);
  await addHandpiece(m, paints);
  await addHose(m);
  await addStrap(m, paints);
  addBack(m, paints);

  addCastor(m, paints, [-0.1465, 0.207], Math.PI - 0.35, true);
  addCastor(m, paints, [0.1455, 0.207], Math.PI + 0.35, true);
  addCastor(m, paints, [-0.1465, -0.207], Math.PI + 0.78, false);
  addCastor(m, paints, [0.1455, -0.207], Math.PI + 0.2, false);

  const tilt = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(1, 0, 0), SCREEN.tilt).add(new THREE.Vector3(...SCREEN.at)).toArray();
  return {
    ...m,
    spots: {
      screen: tilt(-0.06, 0.03, 0.001),
      handpiece: [0.285, 0.975, -0.03],
      connector: [0, PLUG.y + 0.022, PLUG.front],
      light: [0.05, 0.3272, BAND.z + 0.001],
      wheels: [-0.126, 0.04, 0.234],
    },
  };
}

async function createPaints() {
  return {
    casing: shell('#f1f1ef', { roughness: 0.46, coat: 0.35, coatRoughness: 0.3 }),
    /** The plug, the fork and the handpiece: moulded plastic, a little glossier than the casing. */
    moulded: shell('#f3f3f1', { roughness: 0.38, coat: 0.5, coatRoughness: 0.2 }),
    black: shell('#15171b', { roughness: 0.36, coat: 0.25, coatRoughness: 0.2, specularIntensity: 0.6 }),
    /** Inside the arch. The blue lamps of the site would light it up, so it hardly mirrors anything. */
    lining: shell('#15171b', { roughness: 0.62, coat: 0.001, specularIntensity: 0.3 }),
    glass: shell('#07090c', { roughness: 0.18, coat: 0.35, coatRoughness: 0.08 }),
    dark: matte('#26292e', 0.7),
    slot: new THREE.MeshStandardMaterial({ color: '#171b2b', roughness: 0.8, emissive: '#1f35d8', emissiveIntensity: 0.16 }),
    silver: new THREE.MeshStandardMaterial({ color: '#cfd1d3', roughness: 0.5, metalness: 0.3 }),
    plate: new THREE.MeshStandardMaterial({ color: '#7f8388', roughness: 0.5, metalness: 0.6 }),
    steel: metal('#c6cace', 0.3),
    grey: shell('#a3a5a5', { roughness: 0.4, coat: 0.4 }),
    grip: matte('#9da1a8', 0.5),
    tyre: matte('#555a61', 0.66),
    pedal: matte('#4d5862', 0.55),
    hub: matte('#e6e6e3', 0.5),
    clip: matte('#1d1f22', 0.5),
  };
}

// --- Shapes that only this machine needs --------------------------------------------------------------

/** A closed skin over rings with the same number of points. The ends get their own points, so they stay sharp. */
function skin(rings) {
  const count = rings[0].length;
  const positions = rings.flat(2);
  const index = [];
  for (let s = 0; s + 1 < rings.length; s++) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      const [a, b, c, d] = [s * count + i, s * count + j, (s + 1) * count + i, (s + 1) * count + j];
      index.push(a, c, b, b, c, d);
    }
  }
  for (const [ring, last] of [[rings[0], false], [rings.at(-1), true]]) {
    const first = positions.length / 3;
    const middle = ring.reduce((sum, p) => sum.map((v, k) => v + p[k] / count), [0, 0, 0]);
    positions.push(...middle, ...ring.flat());
    for (let i = 0; i < count; i++) {
      const [a, b] = [first + 1 + i, first + 1 + ((i + 1) % count)];
      if (last) index.push(first, b, a);
      else index.push(first, a, b);
    }
  }
  // Rings can run either way round. A negative volume means that the skin is inside out.
  const at = (i) => new THREE.Vector3().fromArray(positions, i * 3);
  let volume = 0;
  for (let i = 0; i < index.length; i += 3) volume += at(index[i]).dot(at(index[i + 1]).cross(at(index[i + 2])));
  if (volume < 0) index.reverse();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The outline of a rounded rectangle as points, `half` the size from the middle. */
function rounded([w, h], r, steps = 3) {
  const points = [];
  for (const [sx, sy, quarter] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let i = 0; i <= steps; i++) {
      const angle = (quarter + i / steps) * QUARTER;
      points.push([sx * (w - r) + Math.cos(angle) * r, sy * (h - r) + Math.sin(angle) * r]);
    }
  }
  return points;
}

/** A flat slot with round ends, for vents. It lies on the casing and reads as a hole. */
function slot(length, width) {
  const r = width / 2;
  const shape = new THREE.Shape();
  shape.absarc(Math.max(length / 2 - r, 0), 0, r, -QUARTER, QUARTER, false);
  shape.absarc(Math.min(r - length / 2, 0), 0, r, QUARTER, QUARTER * 3, false);
  return new THREE.ShapeGeometry(shape, 2);
}

/** A round sleeve with upright ridges for grip, along y. The ridges fade out towards both ends. */
function fluted(points, ridges, depth) {
  const rings = points.map(([radius, y, raised]) =>
    Array.from({ length: ridges * 4 }, (_, i) => {
      const angle = -((i + 0.5) / (ridges * 4)) * Math.PI * 2;
      const r = radius - (i % 4 < 2 ? 0 : depth * raised);
      return [Math.cos(angle) * r, y, Math.sin(angle) * r];
    }),
  );
  return skin(rings);
}

/** A tube with its picture coordinates: once around in x, `repeat` times along in y. */
function sleeve(points, radiusAt, { segments, radial, repeat = 1, tension = 0.5 }) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
  const { normals, binormals } = curve.computeFrenetFrames(segments, false);
  const positions = [];
  const uv = [];
  const index = [];
  const centre = new THREE.Vector3();
  const point = new THREE.Vector3();
  for (let s = 0; s <= segments; s++) {
    const t = s / segments;
    curve.getPointAt(t, centre);
    for (let i = 0; i <= radial; i++) {
      const angle = (i / radial) * Math.PI * 2;
      const radius = radiusAt(t, angle);
      point.copy(centre).addScaledVector(normals[s], Math.cos(angle) * radius).addScaledVector(binormals[s], Math.sin(angle) * radius);
      positions.push(point.x, point.y, point.z);
      uv.push(i / radial, t * repeat);
      if (s === segments || i === radial) continue;
      const [a, b] = [s * (radial + 1) + i, (s + 1) * (radial + 1) + i];
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// --- Casing ------------------------------------------------------------------------------------------

function addBody({ add }, { casing, black, dark }) {
  const even = (y, x, z, r) => ({ y, w: x * 2, d: z * 2, r });

  // The base: upright walls, then a slope up to the black band. Its corners are wide.
  const base = (y, inset = 0) => even(y, BASE.x - inset, BASE.z - inset, BASE.r - inset);
  const slope = (t) => even(lerp(BASE.shoulder + 0.0045, BASE.top, t), lerp(BASE.x - 0.0038, 0.1772, t), lerp(BASE.z - 0.003, 0.2255, t), lerp(BASE.r - 0.002, BAND.r, t));
  add(
    loft(
      [
        base(BASE.bottom, 0.006), base(BASE.bottom + 0.0016, 0.0022), base(BASE.bottom + 0.005), base(0.19), base(BASE.shoulder - 0.0035),
        base(BASE.shoulder + 0.0005, 0.0009), slope(0), slope(0.5), slope(0.96), even(BASE.top, 0.1745, 0.2228, 0.035),
      ],
      { corner: 12, side: 1 },
    ),
    casing,
    { name: 'casing' },
  );
  add(box(0.36, 0.012, 0.44, 0.005, 1), dark, { at: [0, BASE.bottom - 0.002, 0] });

  // The black band between base and cabinet, set back a little all round.
  const strip = (y, inset) => even(y, BAND.x - inset, BAND.z - inset, BAND.r - inset);
  const band = add(loft([strip(BAND.bottom - 0.003, 0.002), strip(BAND.bottom, 0), strip(BAND.top - 0.001, 0), strip(BAND.top + 0.001, 0.004)], { corner: 10, side: 1 }), black);

  // The cabinet: its front leans out a little and its corners open up towards the top.
  const cabinet = (y, inset = 0) => {
    const t = (y - CABINET.bottom) / (CABINET.top - CABINET.bottom);
    return even(y, CABINET.x - inset, lerp(CABINET.zBottom, CABINET.zTop, t) - inset, lerp(CABINET.rBottom, CABINET.rTop, t) - inset);
  };
  // Behind the arch the top edge is rounded off: there the back wall bends over to the front.
  const bent = (angle, inset = 0) => {
    const ring = cabinet(CABINET.top - BACK_EDGE * (1 - Math.sin(angle)), inset);
    const cut = BACK_EDGE * (1 - Math.cos(angle));
    return { ...ring, d: ring.d - cut, z: cut / 2 };
  };
  const { bottom, top } = CABINET;
  const body = add(
    loft(
      [
        cabinet(bottom, 0.0045), cabinet(bottom + 0.0012, 0.0016), cabinet(bottom + 0.004), cabinet(0.45), cabinet(0.6), cabinet(0.75),
        ...[0, 0.2, 0.4, 0.6, 0.8, 1, 1.18].map((angle) => bent(angle)), bent(1.38, 0.001), bent(QUARTER, 0.003),
      ],
      { corner: 12, side: 1 },
    ),
    casing,
  );
  const lid = (y, inset) => {
    const front = CABINET.zTop - inset;
    const back = -0.13 + inset;
    return { y, w: (CABINET.x - inset) * 2, d: front - back, z: (front + back) / 2, rf: CABINET.rTop - inset, rb: 0.008 };
  };
  add(loft([lid(top - 0.001, 0.0025), lid(top + 0.0062, 0.0025), lid(top + 0.0076, 0.0034), lid(top + 0.008, 0.005)], { corner: 12, side: 1 }), black);

  return { shell: body, band };
}

/** The blue lamps in the band: one row at the front and a shorter one on each side. */
async function addLights({ add }, { black }, band) {
  const lamps = (count, width) => {
    const step = (width - 60) / count;
    const dots = Array.from({ length: count }, (_, i) => `<circle cx="${30 + step * (i + 0.5)}" cy="29" r="7.5"/>`).join('');
    return `<defs><filter id="b" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="9"/></filter><filter id="s"><feGaussianBlur stdDeviation="1.4"/></filter></defs>
      <rect width="${width}" height="64" fill="#000"/>
      <rect x="18" y="14" width="${width - 36}" height="36" rx="12" fill="#0a22ff" filter="url(#b)"/>
      <rect x="26" y="22" width="${width - 52}" height="20" rx="3" fill="#4f6bff"/>
      <rect x="29" y="25" width="${width - 58}" height="14" rx="2" fill="#c9d4ff"/>
      <g fill="#fff" filter="url(#s)">${dots}</g>`;
  };
  const glow = (map) => new THREE.MeshStandardMaterial({ color: black.color, roughness: 0.34, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 1.25 });
  const height = 0.0188;
  const y = 0.3266;
  const long = glow(await paint(lamps(26, 1024), 1024, 64));
  const short = glow(await paint(lamps(26, 1024), 512, 32));
  add(drape(sheet(0.229, height, 8, 1), band, { at: [0.0004, y, 0.3], lift: 0.0006 }), long, { name: 'lamps' });
  for (const side of [1, -1]) {
    add(drape(sheet(0.227, height, 8, 1), band, { at: [side * 0.3, y, 0.0156], turn: [0, side * QUARTER, 0], direction: [-side, 0, 0], lift: 0.0006 }), short);
  }
}

/** The letters are drawn by hand: no font on this computer has them. In steps of a third of a photo pixel. */
const LETTERS = [
  'M198 96V76H85V118H212Q237 118 237 142V196Q237 220 212 220H68Q44 220 44 196V178L78 169V190H202V143H76Q51 143 51 118V70Q51 45 76 45H210Q235 45 235 70V87Z',
  'M277 219V77H304L374 166 444 77H471V219H439V123L380 199H368L309 123V219Z',
  ...[503, 719, 1774].map((x) => `M${x + 22} 77h141q22 0 22 22v98q0 22 -22 22h-141q-22 0 -22 -22v-98q0 -22 22 -22Z M${x + 34} 103v90h117v-90Z`),
  'M931 79H1104V105H1034V219H1000V105H931Z',
  'M1132 79H1165V134H1276V79H1309V219H1276V160H1165V219H1132Z',
  'M1353 47H1514Q1542 47 1542 75V126Q1542 154 1514 154H1392V219H1353Z M1392 76V126H1494Q1505 126 1505 115V87Q1505 76 1494 76Z',
  'M1575 79H1713Q1739 79 1739 105V139Q1739 165 1713 165H1687L1750 219H1703L1640 165H1608V219H1575Z M1608 105V140H1697Q1707 140 1707 130V115Q1707 105 1697 105Z',
];

async function addLettering({ add }, _paints, body) {
  const unit = 0.302 / 1915;
  const art = `<g transform="scale(${1024 / 1995} ${128 / 250})" fill="#000" fill-rule="evenodd">${LETTERS.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  const letters = await ink(art, 1024, 128, '#2b2729', { roughness: 0.35 });
  const label = sheet(1995 * unit, 250 * unit, 12, 2);
  const at = [0.107 - (219 - 125) * unit, 0.3957 + (997.5 - 45) * unit, 0.3];
  add(drape(label, body, { at, turn: [0, 0, QUARTER], lift: 0.0005 }), letters, { name: 'lettering' });
}

function addVents({ add }, { slot: hole }) {
  const wall = CABINET.x + 0.0003;
  // Three lines of dashes run down beside the leg of the arch and turn with it underneath.
  const { front, back, foot } = ARCH;
  for (const gap of [0.0265, 0.04, 0.053]) {
    const radius = 0.03 + gap;
    const low = foot - gap + 0.0055;
    const path = new THREE.CurvePath();
    const turnFront = front + gap - radius;
    const turnBack = back + 0.034;
    path.add(new THREE.LineCurve(new THREE.Vector2(front + gap, 0.7945), new THREE.Vector2(front + gap, low + radius)));
    path.add(new THREE.EllipseCurve(turnFront, low + radius, radius, radius, 0, -QUARTER, true));
    path.add(new THREE.LineCurve(new THREE.Vector2(turnFront, low), new THREE.Vector2(turnBack, low)));
    path.add(new THREE.EllipseCurve(turnBack, low + radius, radius, radius, -QUARTER, -Math.PI + 0.62, true));
    const count = Math.round(path.getLength() / 0.031);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const p = path.getPointAt(u);
      const t = path.getTangentAt(u);
      for (const side of [1, -1]) {
        add(slot(0.0245, 0.0023), hole, { at: [side * wall, p.y, p.x], turn: [0, side * QUARTER, Math.atan2(t.y, -side * t.x)] });
      }
    }
  }

  // The grille in the base. Rows of dashes alternate with rows that thin out to dots at both ends.
  const dashes = { long: [[0.105, 0.042], [0.06, 0.028], [0.022, 0.034]], middle: [[0.083, 0.044], [0.033, 0.042]], end: [[0.0685, 0.041], [0.022, 0.034]] };
  const dots = {
    wide: [[0.137, 0.0024], [0.126, 0.003], [0.114, 0.005], [0.098, 0.01], [0.079, 0.0125], [0.053, 0.024], [0.0195, 0.03]],
    wider: [[0.134, 0.004], [0.121, 0.0095], [0.102, 0.0125], [0.073, 0.03], [0.0325, 0.036]],
    end: [[0.108, 0.0024], [0.097, 0.003], [0.085, 0.005], [0.07, 0.01], [0.051, 0.0125], [0.0205, 0.03]],
  };
  const rows = [dashes.end, dots.end, dashes.middle, dots.wide, dashes.long, dots.wider, dashes.long, dots.wide, dashes.long, dots.wider, dashes.long, dots.wide, dashes.middle, dots.end, dashes.end];
  rows.forEach((row, i) => {
    for (const [z, length] of row) {
      for (const end of [1, -1]) {
        for (const side of [1, -1]) {
          add(slot(length, 0.0024), hole, { at: [side * (BASE.x + 0.0003), 0.2607 - i * 0.00841, end * z], turn: [0, side * QUARTER, 0] });
        }
      }
    }
  });
}

// --- Arch --------------------------------------------------------------------------------------------

/** A band that climbs one side, crosses over the top and comes down again. `from` and `to` are depths below its outside. */
function archBand(from, to, inset, edge) {
  const { x: half, top, r, front, back, foot, footR } = ARCH;
  const stations = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * QUARTER;
    stations.push({ x: half, y: foot + inset + footR * (1 - Math.cos(a)), nx: 1, ny: 0, cut: footR * (1 - Math.sin(a)) });
  }
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * QUARTER;
    stations.push({ x: half - r + Math.cos(a) * r, y: top - r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a), cut: 0 });
  }
  const path = [...stations, ...stations.map((s) => ({ ...s, x: -s.x, nx: -s.nx })).reverse()];
  const middle = (front + back) / 2;
  const rings = path.map(({ x, y, nx, ny, cut }) =>
    rounded([(to - from) / 2, (front - back) / 2 - inset - cut], edge).map(([n, d]) => {
      const out = -(from + to) / 2 - n;
      return [x + nx * out, y + ny * out, middle + d];
    }),
  );
  return skin(rings);
}

function addArch({ add }, { casing, lining: inside, plate: screws }) {
  const { white, black: lining, front, back, top } = ARCH;
  add(archBand(0, white, 0, 0.003), casing);
  add(archBand(white - 0.0004, white + lining, 0.0012, 0.0016), inside);
  // The lining is thicker under the top, where the screen hangs from it.
  const inner = top - white - lining;
  add(box(0.286, 0.006, front - back - 0.004, 0.002, 1), inside, { at: [0, inner - 0.0005, (front + back) / 2] });
  for (const x of [-0.105, 0.105]) for (const z of [-0.055, 0.055]) add(cylinder(0.0042, 0.002, { segments: 12 }), screws, { at: [x, inner - 0.004, z] });
}

// --- Front -------------------------------------------------------------------------------------------

/** The silver bar: nearly straight, with both ends bent back to the cabinet. */
function addHandleBar({ add }, { silver, dark }) {
  const [y, height, thick] = [0.8152, 0.0173, 0.0082];
  const [straight, bend, front] = [0.151, 0.0355, 0.2645];
  const reach = straight + bend * 1.42;
  const at = (s) => {
    const side = Math.sign(s) || 1;
    const over = Math.max(Math.abs(s) - straight, 0) / bend;
    return { x: side * (Math.min(Math.abs(s), straight) + Math.sin(over) * bend), z: front - (1 - Math.cos(over)) * bend, nx: side * Math.sin(over), nz: Math.cos(over) };
  };
  const ends = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * QUARTER;
    return { back: 0.0135 * (1 - Math.sin(a)), in: 0.0135 * (1 - Math.cos(a)) };
  }).map(({ back, in: inset }) => [reach - back, inset]).reverse();
  const half = [[0, 0], [0.08, 0], [straight, 0], [straight + 0.01, 0], [straight + 0.02, 0], ...ends.sort((a, b) => a[0] - b[0])];
  const stations = [...half.slice(1).map(([s, i]) => [-s, i]).reverse(), ...half];
  const rings = stations.map(([s, inset]) => {
    const p = at(s);
    const thin = thick - Math.max(0, inset - 0.0085) * 0.55;
    return rounded([height - inset, thin], Math.min(0.0062, height - inset - 0.0002, thin - 0.0002), 4).map(([h, n]) => [p.x + p.nx * n, y + h, p.z + p.nz * n]);
  });
  add(skin(rings), silver);
  for (const x of [-0.105, 0.105]) add(cylinder(0.009, 0.04, { segments: 16 }), dark, { at: [x, y, 0.242], turn: [QUARTER, 0, 0] });
}

async function addButton({ add, group }, { steel, dark }) {
  const parent = group({ at: [0.0011, 0.8583, 0.2312], turn: [QUARTER - 0.014, 0, 0] });
  const ring = (points, segments = 36) => turned(points, { segments });
  add(ring([[0, 0], [0.0123, 0], [0.0123, 0.0012], [0.0112, 0.0024], [0.0098, 0.0026], [0.0094, 0.0014], [0, 0.0014]]), steel, { parent });
  add(ring([[0.0068, 0.0014], [0.0094, 0.0014], [0.0091, 0.0022], [0.0071, 0.0022], [0.0068, 0.0014]]), new THREE.MeshStandardMaterial({ color: '#0b1a66', roughness: 0.3, emissive: '#2b55ff', emissiveIntensity: 1.3 }), { parent });
  // The middle is brushed in circles, which shows as bright and dark wedges.
  const wedges = Array.from({ length: 60 }, (_, i) => {
    const [a, b] = [i, i + 1.3].map((n) => (n / 60) * Math.PI * 2);
    const tone = Math.round(150 + 88 * Math.cos(a * 2 + 0.6) * Math.cos(a * 2 + 0.6) - 60 * Math.cos(a * 3) ** 4);
    return `<path d="M64 64L${64 + 92 * Math.cos(a)} ${64 + 92 * Math.sin(a)}L${64 + 92 * Math.cos(b)} ${64 + 92 * Math.sin(b)}Z" fill="rgb(${tone} ${tone} ${tone + 3})"/>`;
  }).join('');
  const brushed = new THREE.MeshStandardMaterial({ map: await paint(wedges, 128), roughness: 0.4, metalness: 0.25 });
  add(new THREE.CircleGeometry(0.0069, 28), brushed, { parent, at: [0, 0.0025, 0], turn: [-QUARTER, 0, 0] });
  add(ring([[0, 0.0005], [0.0128, 0.0005], [0.0128, 0.0008], [0, 0.0008]], 28), dark, { parent });
}

/** The square plug with its twist lock. The hose starts under it. */
function addPlug({ add, group }, { casing, moulded, dark, grip }) {
  const wall = 0.2282;
  const middle = [0.001, 0.6122];
  // A dark opening with a soft white lip, so the plug seems to go into the cabinet.
  const lip = roundRect(0.0735, 0.0965, 0.008);
  lip.holes.push(roundRect(0.0645, 0.0875, 0.0035, THREE.Path));
  add(plate(lip, 0.0052, { bevel: 0.002, steps: 3, curve: 5 }), casing, { at: [...middle, wall - 0.0008] });
  add(plate(roundRect(0.066, 0.089, 0.003), 0.002, { curve: 2 }), dark, { at: [...middle, wall - 0.0001] });

  // Turned so that the loft grows out of the cabinet: its y is the way out, its z points down.
  const parent = group({ at: [0, PLUG.y, 0], turn: [QUARTER, 0, 0] });
  const block = (y, w, h, r, down = 0) => ({ y, w, d: h, r, z: down });
  add(loft([block(wall - 0.002, 0.0565, 0.0755, 0.006), block(0.2585, 0.0565, 0.0755, 0.006), block(0.2605, 0.0555, 0.0745, 0.006)], { corner: 4, side: 1 }), moulded, { parent });
  const head = PLUG.front;
  add(
    loft(
      [
        block(0.2545, 0.0545, 0.074, 0.007), block(0.2555, 0.0565, 0.078, 0.0085, 0.0006), block(0.2585, 0.0575, 0.0795, 0.0095, 0.0008), block(head - 0.006, 0.0567, 0.0785, 0.0095, 0.0006),
        block(head - 0.0022, 0.0548, 0.0765, 0.009, 0.0005), block(head - 0.0004, 0.0512, 0.073, 0.0078, 0.0004), block(head, 0.048, 0.07, 0.0068, 0.0004),
      ],
      { corner: 6, side: 1 },
    ),
    moulded,
    { parent },
  );
  // The mould seam down the middle of the plug.
  add(sheet(0.0004, 0.025), grip, { at: [0, PLUG.y + 0.0225, head + 0.0002] });

  // The twist lock: a flat ring, a hollow and a bar across it.
  const lock = group({ at: [0, 0.5965, head], turn: [QUARTER, 0, 0] });
  add(turned([[0.0212, 0], [0.0212, 0.0006], [0.0206, 0.0018], [0.0168, 0.0019], [0.0158, 0.0012], [0.0138, -0.0006], [0, -0.0012]].reverse().map(([r, y]) => [r, y]), { segments: 40 }), moulded, { parent: lock });
  add(turned([[0.0209, 0.0002], [0.0216, 0.0002], [0.0216, 0.0003], [0.0209, 0.0003]], { segments: 40 }), grip, { parent: lock });
  const bar = loft([{ y: -0.0015, w: 0.0108, d: 0.0362, r: 0.002 }, { y: 0.0062, w: 0.0096, d: 0.0352, r: 0.002 }, { y: 0.0085, w: 0.0076, d: 0.033, r: 0.0018 }], { corner: 3, side: 1 });
  add(bar, moulded, { parent: lock, turn: [0, -0.72, 0] });

  // The nut that holds the hose, tilted a little to the front.
  const nut = group({ at: [0.0002, 0.5705, 0.2728], turn: [-0.17, 0, 0] });
  add(turned([[0.0165, 0.006], [0.0178, 0], [0.0182, -0.006], [0.0196, -0.0125], [0.0204, -0.0145], [0.017, -0.0147]].reverse(), { segments: 32 }), moulded, { parent: nut });
  add(fluted([[0.0165, -0.0392, 0], [0.0184, -0.0385, 0], [0.0188, -0.035, 0.2], [0.0196, -0.027, 1], [0.0208, -0.0165, 1], [0.0206, -0.0142, 0.3], [0.0195, -0.0138, 0]], 20, 0.0013), moulded, { parent: nut });
  add(turned([[0, -0.0398], [0.0155, -0.0398], [0.0162, -0.0385], [0, -0.0385]], { segments: 24 }), dark, { parent: nut });
}

// --- Screen ------------------------------------------------------------------------------------------

async function addScreen({ add, group }, { casing, glass, lining, dark, plate: screws, clip }) {
  const { w, h, view, at, tilt } = SCREEN;
  const parent = group({ at, turn: [tilt, 0, 0] });
  // Lofts grow along y, so they are laid down to face the front.
  const flat = { parent, turn: [QUARTER, 0, 0] };
  const pane = (y, inset, r = 0.0085) => ({ y, w: w - inset * 2, d: h - inset * 2, r: Math.max(r - inset * 0.5, 0.003) });
  add(loft([pane(-0.0165, 0.006), pane(-0.0155, 0.0025), pane(-0.0125, 0.0006), pane(-0.0035, 0), pane(-0.001, 0.0006), pane(-0.0002, 0.0018), pane(-0.0002, 0.0028)], { corner: 6, side: 1 }), casing, flat);
  add(loft([pane(-0.002, 0.003), pane(-0.0001, 0.003), pane(0.0003, 0.0036)], { corner: 6, side: 1 }), glass, flat);
  add(sheet(view[0], view[1], 8, 8), display(await paint(mainScreen(), 1024, 576), 0.92), { parent, at: [0, 0, 0.0007], name: 'screen' });

  // Behind it: a shallow black housing and the joint that holds it. Only its lower edge shows in the photos.
  const housing = (y, inset) => ({ y, w: 0.25 - inset * 2, d: 0.155 - inset * 2, r: 0.014 });
  add(loft([housing(-0.045, 0.012), housing(-0.042, 0.006), housing(-0.016, 0)], { corner: 4, side: 1 }), lining, flat);
  add(box(0.075, 0.07, 0.014, 0.005, 1), dark, { parent, at: [0, -0.002, -0.05] });

  // The mount under the top of the arch, with a steel plate at the front.
  const post = (y, inset) => ({ y, w: 0.0855 - inset * 2, d: 0.054 - inset * 2, r: 0.011 - inset * 0.5, z: 0.0605 });
  add(loft([post(0.9765, 0.008), post(0.9782, 0.0035), post(0.982, 0.001), post(0.987, 0), post(ARCH.top - 0.03, 0)], { corner: 6, side: 1 }), lining);
  add(plate(roundRect(0.0725, 0.088, 0.005), 0.005, { bevel: 0.0012, steps: 1, curve: 3 }), screws, { at: [0.0015, 1.0275, 0.0895] });
  for (const x of [-0.0245, 0.0275]) {
    add(cylinder(0.0042, 0.0022, { segments: 14 }), dark, { at: [x, 0.9927, 0.0922], turn: [QUARTER, 0, 0] });
    add(cylinder(0.0029, 0.0024, { segments: 12 }), screws, { at: [x, 0.9927, 0.0927], turn: [QUARTER, 0, 0] });
  }
  // The arm from the plate to the joint behind the screen.
  add(box(0.056, 0.03, 0.082, 0.006, 1), dark, { at: [0.001, 1.045, 0.128], turn: [-0.12, 0, 0] });

  // A braided sleeve with the cables of the screen, a little flattened. It goes down through the lid.
  const braid = ribbedCable([[0.002, 0.893, 0.131], [0.002, 0.93, 0.13], [0.0015, 0.985, 0.1295], [0.001, 1.03, 0.138], [0.001, 1.06, 0.165]]);
  add(braid, clip);
}

/** The flat braided cable: three strands side by side read better than one smooth tube. */
function ribbedCable(points) {
  const strands = [-1, 0, 1].map((i) => hose(points.map(([x, y, z]) => [x + i * 0.0049, y, z - Math.abs(i) * 0.0012]), 0.0043, { ribs: 26, depth: 0.0006, radial: 7 }));
  const rings = [];
  let offset = 0;
  const index = [];
  for (const strand of strands) {
    rings.push(...strand.attributes.position.array);
    index.push(...[...strand.index.array].map((i) => i + offset));
    offset += strand.attributes.position.count;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(rings, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The menu the photos show: two slanted panels and the words, without the people in them. */
function mainScreen() {
  const X = (x) => ((x - 84) / 834) * 1024;
  const Y = (y) => ((y - 97) / 430) * 576;
  const shape = (...points) => points.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
  const specks = Array.from({ length: 70 }, (_, i) => {
    const a = (i * 2.399) % (Math.PI * 2);
    const d = Math.sqrt(i / 70);
    return `<circle cx="${(X(395) + Math.cos(a) * d * 74).toFixed(1)}" cy="${(Y(270) + Math.sin(a) * d * 128).toFixed(1)}" r="${(1.5 + ((i * 7) % 5) * 0.9).toFixed(1)}" opacity="${(0.55 - d * 0.35).toFixed(2)}"/>`;
  }).join('');
  const gear = Array.from({ length: 8 }, (_, i) => `<rect x="-2.6" y="-13" width="5.2" height="6" rx="1" transform="rotate(${i * 45})"/>`).join('');
  const font = 'font-family="Arial" fill="#eef3fb"';
  return `<defs>
      <linearGradient id="back" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#232b34"/><stop offset=".55" stop-color="#39454f"/><stop offset="1" stop-color="#2c363f"/></linearGradient>
      <linearGradient id="mid" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#3b4c5d"/><stop offset=".5" stop-color="#4b6077"/><stop offset="1" stop-color="#33414f"/></linearGradient>
      <linearGradient id="blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f68c4"/><stop offset="1" stop-color="#4a77d8"/></linearGradient>
      <radialGradient id="soft"><stop offset="0" stop-color="#a9c0da" stop-opacity=".55"/><stop offset="1" stop-color="#a9c0da" stop-opacity="0"/></radialGradient>
      <clipPath id="cut"><polygon points="${shape([403, 97], [687, 97], [590, 527], [304, 527])}"/></clipPath>
    </defs>
    <rect width="1024" height="576" fill="url(#back)"/>
    <g clip-path="url(#cut)"><rect width="1024" height="576" fill="url(#mid)"/>
      <ellipse cx="610" cy="120" rx="150" ry="120" fill="url(#soft)"/><ellipse cx="430" cy="500" rx="170" ry="120" fill="url(#soft)"/><ellipse cx="600" cy="370" rx="110" ry="90" fill="url(#soft)" opacity=".7"/>
      <g fill="#c4d6ea">${specks}</g></g>
    <polygon points="${shape([165, 193], [381, 193], [325, 434], [163, 434])}" fill="url(#blue)"/>
    <polygon points="${shape([676, 193], [836, 193], [838, 434], [621, 434])}" fill="url(#blue)"/>
    <text x="${X(244)}" y="${Y(417)}" text-anchor="middle" font-size="19" letter-spacing=".6" ${font}>SMART MODE</text>
    <text x="${X(754)}" y="${Y(237)}" text-anchor="middle" font-size="19" letter-spacing="1.2" ${font}>EXPERT MODE</text>
    <text x="${X(482)}" y="${Y(386)}" text-anchor="middle" font-size="41" font-style="italic" letter-spacing="4.5" ${font}>MODE</text>
    <text x="${X(482)}" y="${Y(426)}" text-anchor="middle" font-size="41" font-style="italic" letter-spacing="4.5" ${font}>SELECTION</text>
    <g transform="translate(${X(876)} ${Y(122)})" fill="#9fb0c0">${gear}<circle r="8.5" fill="none" stroke="#9fb0c0" stroke-width="2.4"/><circle r="3.4" fill="none" stroke="#9fb0c0" stroke-width="1.8"/></g>`;
}

// --- Handpiece and what holds it ----------------------------------------------------------------------

/** The white bracket: an arm from the side of the cabinet, an upright and a fork for the handle. */
function addFork({ add }, { moulded, steel, dark }) {
  const wall = CABINET.x - 0.002;
  const [low, high] = [0.8205, 0.8382];
  const middle = 0.26375;
  const inner = 0.02125;
  const rest = DOCK.y + 0.0045;
  const shape = new THREE.Shape();
  shape.moveTo(wall, low).lineTo(0.2343, low).absarc(0.2343, low + 0.018, 0.018, -QUARTER, 0, false);
  shape.lineTo(0.2523, 0.9).quadraticCurveTo(0.2523, 0.905, 0.257, 0.905);
  shape.lineTo(0.276, 0.905).absarc(0.276, 0.923, 0.018, -QUARTER, 0, false);
  shape.lineTo(0.2942, 0.9655).absarc(0.2906, 0.9655, 0.0036, 0, QUARTER, false).lineTo(0.2888, 0.9691).absarc(0.2886, 0.9655, 0.0036, QUARTER, Math.PI, false);
  shape.lineTo(middle + inner, rest).absarc(middle, rest, inner, 0, -Math.PI, true);
  shape.lineTo(0.2425, 0.9655).absarc(0.2389, 0.9655, 0.0036, 0, QUARTER, false).lineTo(0.2361, 0.9691).absarc(0.2361, 0.9655, 0.0036, QUARTER, Math.PI, false);
  shape.lineTo(0.2325, high + 0.01).quadraticCurveTo(0.2325, high, 0.2225, high).lineTo(wall, high).closePath();
  add(plate(shape, FORK.front - FORK.back, { bevel: 0.0026, steps: 3, curve: 10 }), moulded, { at: [0, 0, (FORK.front + FORK.back) / 2] });
  // Its foot runs forwards along the wall, where one screw holds it.
  add(box(0.0095, high - low, 0.0445, 0.003, 2), moulded, { at: [wall + 0.0048, (high + low) / 2, 0.1698] });
  add(cylinder(0.0034, 0.002, { segments: 16 }), steel, { at: [wall + 0.0098, 0.8303, 0.1765], turn: [0, 0, QUARTER] });
  for (const turn of [0, QUARTER]) add(box(0.0004, 0.0034, 0.0008, 0.0001, 1), dark, { at: [wall + 0.0109, 0.8303, 0.1765], turn: [turn + 0.4, 0, 0] });
}

/** The cup on the side of the arch. The tip of the handpiece hangs in it, and it is open below. */
function addCup({ add, group }, { moulded, grey }) {
  const at = group({ at: [0.2492, 0, -0.056], turn: [0, -0.05, 0] });
  const ring = (y, w, d, r, z = 0) => ({ y, w, d, r, z });
  add(
    loft(
      [
        ring(0.8755, 0.0655, 0.083, 0.02, -0.0005), ring(0.8752, 0.0675, 0.085, 0.021, -0.0005), ring(0.876, 0.069, 0.0865, 0.0215, -0.0005), ring(0.9, 0.073, 0.0925, 0.0225), ring(0.925, 0.0775, 0.0985, 0.024),
        ring(0.925, 0.07, 0.091, 0.021), ring(0.895, 0.067, 0.086, 0.02), ring(0.8755, 0.0655, 0.083, 0.02, -0.0005),
      ],
      { corner: 7, side: 1, open: true },
    ),
    moulded,
    { parent: at },
  );
  add(
    loft(
      [ring(0.9245, 0.078, 0.099, 0.0242), ring(0.925, 0.0795, 0.1005, 0.025), ring(0.9305, 0.08, 0.101, 0.0252), ring(0.9315, 0.0785, 0.0995, 0.0245), ring(0.9315, 0.071, 0.092, 0.021), ring(0.9245, 0.07, 0.091, 0.0205)],
      { corner: 7, side: 1, open: true },
    ),
    grey,
    { parent: at },
  );
  // The plate that screws the cup to the arch.
  add(box(0.006, 0.055, 0.094, 0.002, 1), moulded, { at: [ARCH.x + 0.0026, 0.897, -0.05] });
}

async function addHandpiece({ add, group }, { moulded, grey, grip, dark, steel, silver }) {
  // The head stands upright: screen on top, tip below. Its back hangs a little lower than its front.
  const pivot = group({ at: [0.2535, 0.96, -0.033], turn: [0, 0.03, -0.02] });
  const head = group({ at: [0, -0.96, 0], parent: pivot });
  const part = { parent: head };
  const body = (y, w, d, r, z = 0) => ({ y, w, d, r, z });
  add(
    loft(
      [
        body(0.899, 0.043, 0.062, 0.016, -0.018), body(0.9, 0.05, 0.07, 0.019, -0.0175), body(0.905, 0.057, 0.081, 0.022, -0.0165), body(0.914, 0.062, 0.091, 0.024, -0.014), body(0.93, 0.0655, 0.0985, 0.0245, -0.01),
        body(0.95, 0.0662, 0.0985, 0.0235, -0.0065), body(0.975, 0.0652, 0.0955, 0.0215, -0.003), body(0.995, 0.0637, 0.092, 0.0195, -0.0005), body(1.0008, 0.063, 0.0912, 0.019), body(1.0012, 0.0615, 0.0897, 0.018),
      ],
      { corner: 8, side: 2 },
    ),
    moulded,
    part,
  );
  // The grey frame around the small screen, with a raised edge and a sunk field.
  add(
    loft(
      [
        body(1.0006, 0.0615, 0.0897, 0.018), body(1.001, 0.0637, 0.0918, 0.0192), body(1.0095, 0.0628, 0.0908, 0.0188), body(1.0117, 0.0608, 0.0888, 0.018), body(1.0124, 0.0578, 0.0858, 0.0168), body(1.0116, 0.0548, 0.0828, 0.0155),
        body(1.0098, 0.0532, 0.0812, 0.0148),
      ],
      { corner: 8, side: 1 },
    ),
    grey,
    part,
  );
  add(box(0.042, 0.0016, 0.055, 0.0007, 1), dark, { ...part, at: [0, 1.0096, -0.0037] });
  const welcome = `<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16306e"/><stop offset=".5" stop-color="#4470c4"/><stop offset="1" stop-color="#1b3a85"/></linearGradient></defs>
    <rect width="192" height="256" fill="url(#a)"/><text x="96" y="206" text-anchor="middle" font-family="Arial" font-weight="700" font-size="34" textLength="166" lengthAdjust="spacingAndGlyphs" fill="#fff">WELCOME</text>`;
  add(sheet(0.0375, 0.05), display(await paint(welcome, 192, 256), 0.95), { ...part, at: [0, 1.0106, -0.0037], turn: [-QUARTER, 0, 0] });
  // Countersunk screws on both sides of the head.
  for (const side of [-1, 1]) for (const z of [-0.028, 0.029]) add(new THREE.CircleGeometry(0.0021, 12), grey, { ...part, at: [side * 0.03275, 0.987, z * 0.9 - 0.002], turn: [0, side * QUARTER, 0] });

  // The silver nose with its window, inside the cup.
  add(loft([body(0.889, 0.03, 0.046, 0.009, -0.018), body(0.8895, 0.033, 0.049, 0.0105, -0.018), body(0.9, 0.0465, 0.0655, 0.0165, -0.018)], { corner: 5, side: 1 }), silver, part);
  add(box(0.0165, 0.0016, 0.026, 0.0005, 1), steel, { ...part, at: [0, 0.8888, -0.018] });
  add(sheet(0.0135, 0.0225), clear('#7fa8a0', 0.9), { ...part, at: [0, 0.8878, -0.018], turn: [QUARTER, 0, 0] });

  // The handle: flared where it leaves the head, then nearly round. Lofts grow along y, so it is laid down to run to the front.
  const handle = group({ at: [DOCK.x, DOCK.y, 0], turn: [QUARTER, 0, 0] });
  const round = (y, x, down, shift = 0) => ({ y, w: x * 2, d: down * 2, r: Math.min(x, down) * 0.96, x: shift });
  add(
    loft(
      [
        round(-0.02, 0.029, 0.034, -0.008), round(0.004, 0.0265, 0.029, -0.0065), round(0.0125, 0.0225, 0.0232, -0.0045), round(0.022, 0.0197, 0.02, -0.003), round(0.034, 0.0184, 0.0186, -0.0015), round(0.05, 0.0178, 0.018, -0.0005),
        round(0.0745, 0.0179, 0.018), round(0.0752, 0.0172, 0.0173),
      ],
      { corner: 7, side: 2 },
    ),
    moulded,
    { parent: handle },
  );
  add(fluted([[0.0165, 0.0745, 0], [0.018, 0.0752, 0], [0.0185, 0.0765, 0.4], [0.0186, 0.08, 1], [0.0183, 0.0985, 1], [0.0178, 0.1035, 0], [0.0174, 0.111, 0], [0.0162, 0.1118, 0]], 22, 0.0012), grip, { parent: handle });
  // The firing button, on the side of the tip.
  add(turned([[0, 0.0148], [0.0092, 0.0148], [0.0092, 0.0205], [0.0078, 0.022], [0.0068, 0.022], [0, 0.022]], { segments: 24 }), dark, { at: [DOCK.x - 0.0015, DOCK.y, 0.04], turn: [Math.PI, 0, 0] });
  add(turned([[0.0066, 0.0215], [0.006, 0.0238], [0, 0.0245]].reverse().reverse(), { segments: 20 }), matte('#16803a', 0.35), { at: [DOCK.x - 0.0015, DOCK.y, 0.04], turn: [Math.PI, 0, 0] });

  addBoot({ add }, await bootPaint());
}

/** Where the soft sleeve between handle and hose runs: out of the nut and over the fork, then down. */
const BOOT = [[0.262, 0.952, 0.106], [0.262, 0.9525, 0.128], [0.262, 0.9515, 0.15], [0.2625, 0.9455, 0.1745], [0.2632, 0.931, 0.1985], [0.2646, 0.9046, 0.2199]];

/** Grey rubber with lens-shaped openings, turned a quarter from one row to the next. The hose shows through. */
async function bootPaint() {
  const rows = 11;
  const marks = Array.from({ length: rows }, (_, i) => {
    const y = 62 + i * 35;
    return [0, 128, 256].map((x) => {
      const cx = x + (i % 2) * 64;
      const lens = (dy) => `M${cx - 46} ${y + dy}Q${cx} ${y - 20 + dy} ${cx + 46} ${y + dy}Q${cx} ${y + 20 + dy} ${cx - 46} ${y + dy}Z`;
      return `<path d="${lens(0)}" fill="#6f7376"/><path d="${lens(3)}" fill="#cfd3d2" transform="translate(${cx * 0.06} ${y * 0.03}) scale(.94 .97)"/>`;
    }).join('');
  }).join('');
  // v runs up the picture, so the nut is at the bottom of it.
  const map = await paint(`<rect width="256" height="512" fill="#a9adad"/>${marks}<rect y="478" width="256" height="3" fill="#7d8183"/>`, 256, 512);
  map.wrapS = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.46 });
}

function addBoot({ add }, rubber) {
  const radius = (t) => {
    const collar = smoothstep(t, 0.845, 0.86);
    return lerp(0.0159, 0.0139, t) + collar * 0.0006 - smoothstep(t, 0.985, 1) * 0.0012;
  };
  const geometry = sleeve(BOOT, (t, angle) => {
    const row = (1 - t) * 512;
    const i = Math.round((row - 62) / 35);
    if (i < 0 || i > 10) return radius(t);
    const near = 1 - clamp(Math.abs(row - (62 + i * 35)) / 9, 0, 1);
    const side = Math.abs(Math.cos(angle + (i % 2 ? QUARTER : 0)));
    return radius(t) - 0.0011 * near * smoothstep(side, 0.45, 0.8);
  }, { segments: 74, radial: 24 });
  add(geometry, rubber);
  // The open end of the boot, where the hose comes out.
  const [from, to] = [BOOT.at(-2), BOOT.at(-1)].map((p) => new THREE.Vector3(...p));
  const way = to.clone().sub(from).normalize();
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way));
  add(new THREE.RingGeometry(0.011, 0.0128, 24).rotateX(-QUARTER), rubber, { at: to.toArray(), turn: [turn.x, turn.y, turn.z] });
}

/** The thick hose, measured in the three photos: down from the plug, almost to the floor and up to the handpiece. */
async function addHose({ add }) {
  const points = [
    [0.0002, 0.536, 0.2786], [-0.0035, 0.505, 0.2868], [-0.018, 0.41, 0.316], [-0.026, 0.295, 0.327], [0.001, 0.188, 0.327], [0.067, 0.11, 0.311], [0.162, 0.076, 0.294], [0.256, 0.103, 0.281], [0.324, 0.173, 0.275],
    [0.351, 0.281, 0.283], [0.347, 0.406, 0.289], [0.326, 0.537, 0.296], [0.302, 0.666, 0.292], [0.28, 0.79, 0.269], [0.2665, 0.8775, 0.2345], [0.2636, 0.917, 0.2115],
  ];
  // The ribs are 4 mm apart. Modelled, they would flicker from a distance, so they are drawn.
  const map = await paint('<rect width="16" height="32" fill="#e0e4e2"/><rect width="16" height="9" fill="#d2d7d5"/><rect y="2.5" width="16" height="3.5" fill="#c3c9c7"/><rect y="17" width="16" height="6" fill="#e9eceb"/>', 16, 32);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const length = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))).getLength();
  add(sleeve(points, () => 0.0125, { segments: 130, radial: 18, repeat: Math.round(length / 0.0042) }), shell('#ffffff', { map, roughness: 0.34, coat: 0.7, coatRoughness: 0.16 }), { name: 'hose' });
}

/** The red wrist strap: a cord from the handle, a black clip and a loop of ribbon that twists on its way down. */
async function addStrap({ add, group }, { clip, steel }) {
  add(tube([[0.2605, 0.9345, 0.077], [0.2592, 0.925, 0.079], [0.2572, 0.91, 0.084], [0.2558, 0.8925, 0.0895]], 0.0008, { segments: 14, radial: 6 }), clip);
  add(tube([[0.2622, 0.9345, 0.0785], [0.2602, 0.922, 0.0815], [0.2578, 0.91, 0.0865], [0.2562, 0.8925, 0.0905]], 0.0008, { segments: 14, radial: 6 }), clip);
  const buckle = group({ at: [0.2562, 0.8795, 0.0922], turn: [-0.14, 0.7, 0.04] });
  add(box(0.0135, 0.019, 0.0068, 0.0016, 2), clip, { at: [0, 0.0035, 0], parent: buckle });
  add(box(0.0165, 0.0032, 0.0078, 0.0008, 1), clip, { at: [0, -0.0072, 0], parent: buckle });
  add(box(0.0155, 0.0055, 0.0062, 0.0012, 1), clip, { at: [0, -0.0118, 0], parent: buckle });

  // Each step: where the middle of the ribbon is, and the direction of its width, in degrees around y.
  const steps = [
    [0.2572, 0.868, 0.0958, -40], [0.2572, 0.845, 0.0985, -38], [0.2548, 0.822, 0.099, -20], [0.249, 0.79, 0.0985, 8], [0.2415, 0.752, 0.0975, 34], [0.237, 0.72, 0.0965, 50], [0.2375, 0.7, 0.0955, 62], [0.2435, 0.6855, 0.0938, 76], [0.2535, 0.6795, 0.0918, 90],
    [0.264, 0.6825, 0.0898, 104], [0.2725, 0.695, 0.0882, 116], [0.2765, 0.714, 0.0874, 123], [0.2755, 0.745, 0.0885, 128], [0.2695, 0.785, 0.0925, 132], [0.2625, 0.822, 0.0965, 136], [0.2588, 0.845, 0.0995, 142], [0.258, 0.868, 0.0968, 140],
  ];
  const curve = new THREE.CatmullRomCurve3(steps.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const ribbon = sheet(1, 1, 90, 1);
  const { position, uv } = ribbon.attributes;
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const t = uv.getX(i) * (steps.length - 1);
    const k = Math.min(Math.floor(t), steps.length - 2);
    const angle = THREE.MathUtils.degToRad(lerp(steps[k][3], steps[k + 1][3], smoothstep(t - k, 0, 1) * 0.5 + (t - k) * 0.5));
    curve.getPoint(uv.getX(i), point);
    const across = (uv.getY(i) - 0.5) * 0.0132;
    position.setXYZ(i, point.x + Math.cos(angle) * across, point.y, point.z + Math.sin(angle) * across);
  }
  ribbon.computeVertexNormals();
  const words = 'text-anchor="middle" font-family="Segoe UI" font-weight="700" font-size="17" textLength="128" lengthAdjust="spacing" fill="#fff"';
  const map = await paint(
    `<rect width="1024" height="32" fill="#d92a20"/><rect width="1024" height="2" fill="#b5211a"/><rect y="30" width="1024" height="2" fill="#b5211a"/>
     <text transform="translate(232 22)" ${words}>SY-1064/808/755</text><text transform="translate(792 10) rotate(180)" ${words}>SY-1064/808/755</text>`,
    1024,
    32,
  );
  add(ribbon, new THREE.MeshStandardMaterial({ map, roughness: 0.6, side: THREE.DoubleSide }), { name: 'strap' });
  const rivet = group({ at: [0.2582, 0.8545, 0.0992], turn: [QUARTER - 0.1, 0, 0.7] });
  add(turned([[0.0034, -0.003], [0.0034, 0.0016], [0.0022, 0.0022], [0, 0.0016]].reverse().reverse(), { segments: 16 }), steel, { parent: rivet });
}

// --- Back --------------------------------------------------------------------------------------------

/** No photo shows the back: a plain door with vents, and the mains socket in the base. */
function addBack({ add }, { casing, dark, slot: hole, steel }) {
  const wall = -0.2285;
  const facing = [0.0145, Math.PI, 0];
  add(plate(roundRect(0.276, 0.436, 0.014), 0.002, { curve: 3 }), dark, { at: [0, 0.61, wall - 0.0002], turn: facing });
  add(plate(roundRect(0.272, 0.432, 0.0125), 0.005, { bevel: 0.0012, steps: 1, curve: 3 }), casing, { at: [0, 0.61, wall - 0.0008], turn: facing });
  for (let row = 0; row < 8; row++) for (const x of [-0.055, 0, 0.055]) add(slot(0.045, 0.0032), hole, { at: [x, 0.46 + row * 0.0115, wall - 0.0016 - (0.61 - 0.46 - row * 0.0115) * -0.0145 - 0.0024], turn: facing });
  for (const x of [-0.122, 0.122]) for (const y of [0.408, 0.812]) add(cylinder(0.0036, 0.002, { segments: 12 }), steel, { at: [x, y, wall - 0.0038 - (y - 0.61) * 0.0145], turn: [QUARTER, 0, 0] });
  add(box(0.062, 0.05, 0.006, 0.0025, 1), dark, { at: [0.09, 0.175, -BASE.z] });
  add(box(0.03, 0.022, 0.004, 0.0015, 1), steel, { at: [0.09, 0.168, -BASE.z - 0.002] });
  for (let row = 0; row < 7; row++) add(slot(0.13, 0.0032), hole, { at: [-0.06, 0.14 + row * 0.0115, -BASE.z - 0.0003], turn: [0, Math.PI, 0] });
}

// --- Castors -----------------------------------------------------------------------------------------

/** A twin-wheel castor with a white hood between the tyres. `turn` is where it trails to: 0 is the back. */
function addCastor({ add, group }, { tyre, hub, pedal }, [x, z], turn, brake) {
  const parent = group({ at: [x, 0, z], turn: [0, turn, 0] });
  const [radius, trail, half] = [0.0402, -0.019, 0.0302];
  const wheel = [[0.0312, 0.0078], [0.0318, 0.0092], [0.0345, 0.0092], [0.0382, 0.0072], [radius, 0.0032], [radius, -0.004], [0.039, -0.0068], [0.0345, -0.0078], [0.012, -0.0078]];
  for (const side of [1, -1]) {
    const lie = { at: [side * (half - 0.0092), radius, trail], turn: [0, 0, -side * QUARTER], parent };
    add(turned(wheel.map(([r, h]) => [r, h]).reverse(), { segments: 32, crease: 0.9 }), tyre, lie);
    add(turned([[0.0316, 0.0072], [0.0312, 0.0084], [0.024, 0.0092], [0, 0.0098]], { segments: 28, crease: 0.9 }), hub, lie);
  }
  // The hood: it follows the wheels on the trailing side and rises into the collar of the stem.
  const hood = (y, w, d, r, back) => ({ y, w, d, r, z: back });
  add(
    loft(
      [
        hood(0.018, 0.0235, 0.03, 0.006, trail - 0.012), hood(0.034, 0.0245, 0.05, 0.007, trail - 0.006), hood(0.052, 0.0245, 0.052, 0.008, trail - 0.001), hood(0.066, 0.0245, 0.046, 0.0095, trail + 0.004), hood(0.0765, 0.027, 0.0375, 0.012, -0.008),
        hood(0.0835, 0.033, 0.0335, 0.0155, -0.0012), hood(0.087, 0.035, 0.035, 0.017, 0), hood(0.1035, 0.035, 0.035, 0.017, 0),
      ],
      { corner: 5, side: 1 },
    ),
    hub,
    { parent },
  );
  add(cylinder(0.0165, 0.01, { segments: 20 }), tyre, { at: [0, 0.1065, 0], parent });
  if (!brake) return;
  // The brake: a ribbed pedal that sticks out between the wheels, on a dark lever.
  const plateShape = outline([[-0.0185, -0.009, 0.004], [0.0185, -0.009, 0.004], [0.0165, 0.009, 0.003], [-0.0165, 0.009, 0.003]]);
  add(plate(plateShape, 0.0062, { bevel: 0.0018, steps: 2, curve: 3 }), pedal, { at: [0, 0.046, -0.0665], turn: [-2.2, 0, 0], parent });
  for (let i = 0; i < 3; i++) add(box(0.025, 0.0012, 0.0012, 0.0004, 1), tyre, { at: [0, 0.0517 - i * 0.0036, -0.0651 - i * 0.005], turn: [0.9, 0, 0], parent });
  add(box(0.0135, 0.034, 0.012, 0.002, 1), pedal, { at: [0, 0.031, -0.0535], turn: [0.45, 0, 0], parent });
}
