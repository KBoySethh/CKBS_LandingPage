/**
 * K76 AI Skin Analyzer: a tabletop set of three units that stand side by side on one level. From left to
 * right as you face them: the handheld camera in its cradle, the imaging chamber and the display.
 *
 * Height 0.56 m. Source: "Product size 380 * 348 * 560 mm" in the specification table of the maker's
 * course (version 0525 page 51, version 0828 page 53). By its proportions in the photos that is the chamber on
 * its base, without the other two units. Everything else is measured in the photos against those three
 * numbers, with the perspective taken out.
 *
 * CONFIRM: the diagonal of the display. The same table prints 20.5 inches, which is not a usual size. In all
 * three photos the picture measures 18 to 18.5 inches against the printed size of the chamber, and 18.5 inches
 * is a standard panel. At 20.5 inches the display would stand taller than the chamber, and in the photos it is
 * lower. So the model follows the photos. To change it, change DIAGONAL: the whole display follows.
 */
import {
  box, cylinder, display, ink, light, loft, machine, matte, metal, outline, paint, place, plate, roundRect, sheet, shell, smooth, THREE, tube, turned,
} from './kit.mjs';

const { asin, cos, hypot, PI, sin, sqrt } = Math;
const degrees = PI / 180;

// --- Sizes -------------------------------------------------------------------------------------------

// The chamber: an upright oval, which here means two half circles of radius `r` with `s` above and below the
// middle as the straight part between them. z = 0 is its front face.
const MIDDLE = 0.3295; // height of the middle of the oval
const RIM = { r: 0.19, s: 0.0405 }; // 0.38 wide, top at 0.56
const MOUTH = { r: 0.14, s: 0.0235 }; // the opening, 0.28 wide and 0.327 high
const TUBE = { r: 0.1355, s: 0.0235 };
const FACE_BACK = -0.0195; // the blue-grey front ring is this thick
const SHELL_BACK = -0.155;
const GAP = 0.0019;
const SPLIT = -0.1146; // the lower quarter of the front ring is a part of its own
const PLATE = -0.212; // the camera plate at the bottom of the funnel
const SLOPE = 0.6; // how steeply the four inner panels come forward

// The base: half an ellipse at the front, narrower at the back. 0.348 from front to back.
const BASE = { a: 0.187, b: 0.14, zc: -0.105, zw: -0.155, xb: 0.113, zb: -0.313 };
const PIT = { a: 0.107, b: 0.075, zc: -0.083, zw: -0.2, xb: 0.1, zb: -0.291 };
const STRIP_Y = 0.0262;

const HANDHELD = [-0.269, 0, -0.095];
const DISPLAY = [0.36, 0, -0.022];
const DIAGONAL = 18.5; // inches, see above
const PICTURE = [0.2303, 0.4094]; // an 18.5 inch 16:9 panel, upright

// --- Materials ---------------------------------------------------------------------------------------

async function materials() {
  const windows = await paint(windowArt(), 512);
  return {
    white: shell('#f1f2f2', { roughness: 0.38, coat: 0.45 }),
    stand: shell('#eceef1', { roughness: 0.5, coat: 0.2 }),
    face: shell('#a9b9c6', { roughness: 0.5, coat: 0.18, coatRoughness: 0.45 }),
    neck: shell('#6d7f8f', { roughness: 0.5, coat: 0.18, coatRoughness: 0.45 }),
    tub: matte('#8b959e', 0.6),
    tunnel: matte('#465862', 0.58),
    panel: matte('#737d84', 0.5),
    trim: matte('#566067', 0.5),
    gap: matte('#14181c', 0.8),
    pad: matte('#8c9698', 0.55),
    black: shell('#16191d', { roughness: 0.3, coat: 0.7 }),
    glass: shell('#0b0d11', { roughness: 0.08, coat: 1, coatRoughness: 0.04 }),
    bezel: new THREE.MeshPhysicalMaterial({ color: '#0b0c0f', roughness: 0.2, specularIntensity: 0.35 }),
    lens: shell('#0c1222', { roughness: 0.05, coat: 1, coatRoughness: 0.02, metalness: 0.35 }),
    windows: new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: windows, roughness: 0.16, specularIntensity: 0.45, emissive: '#ffffff', emissiveMap: windows, emissiveIntensity: 0.3 }),
    steel: metal('#aeb6bd', 0.3),
    silver: shell('#d3d8dd', { roughness: 0.42, metalness: 0.2, coat: 0.2 }),
    cone: shell('#93a3ae', { roughness: 0.38, metalness: 0.4, coat: 0.25 }),
    strip: display(await paint(stripArt, 32, 64), 1.5),
    blue: light('#2f6bff', 1.6),
    green: light('#27f06a', 1.6),
    plug: matte('#2f7fd6', 0.45),
    cable: matte('#23272c', 0.55),
    emblem: new THREE.MeshStandardMaterial({ map: await paint(emblemArt, 256), transparent: true, roughness: 0.45 }),
    icons: await ink(iconArt, 256, 128, '#55626c'),
    // Less shine than bare glass: in the pose on the site the lamp would wash out the picture.
    screen: new THREE.MeshPhysicalMaterial({ color: '#05070a', roughness: 0.16, specularIntensity: 0.3, emissive: '#ffffff', emissiveMap: await paint(screenArt(), 576, 1024), emissiveIntensity: 1.05 }),
  };
}

// --- Pictures ----------------------------------------------------------------------------------------

/** Where each kind of light window sits in the picture that they all share: x, y, width, height. */
const ART = {
  short: [4, 4, 240, 60],
  long: [4, 72, 380, 64],
  row: [4, 144, 500, 68],
  upright: [4, 220, 54, 280],
  pair: [70, 220, 64, 76],
  frosted: [146, 224, 56, 60],
  reflector: [220, 220, 56, 120],
  single: [290, 220, 60, 50],
};

/** Circuit boards with gold light chips behind dark glass, and the frosted covers between them. */
function windowArt() {
  const chip = (x, y, size = 13) =>
    `<rect x="${x - size * 0.8}" y="${y - size * 0.8}" width="${size * 1.6}" height="${size * 1.6}" fill="none" stroke="#8d969c" stroke-width="1.6"/>` +
    `<rect x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" fill="#e2a94a"/><rect x="${x - size / 4}" y="${y - size / 4}" width="${size / 2}" height="${size / 2}" fill="#ffe2a0"/>`;
  const part = (x, y) => `<rect x="${x - 4}" y="${y - 8}" width="8" height="16" fill="none" stroke="#7d878d" stroke-width="1.5"/>`;
  const frosted = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#c3cad0"/>`;
  return `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#2b3137"/><stop offset=".45" stop-color="#9aa4ab"/><stop offset=".6" stop-color="#e4e9ec"/><stop offset="1" stop-color="#4a5157"/></linearGradient>
    <linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0e11"/><stop offset=".5" stop-color="#1b2126"/><stop offset="1" stop-color="#0b0e11"/></linearGradient></defs>
    <rect width="512" height="512" fill="#090b0e"/>
    ${chip(34, 34)}${chip(56, 34)}${chip(192, 34)}${chip(214, 34)}
    ${chip(40, 104)}${chip(348, 104)}${part(184, 104)}${part(202, 104)}${part(66, 92)}${part(322, 92)}
    ${frosted(4, 144, 84, 68)}${frosted(420, 144, 84, 68)}<rect x="92" y="144" width="6" height="68" fill="#434b51"/><rect x="410" y="144" width="6" height="68" fill="#434b51"/>
    ${chip(150, 178)}${chip(358, 178)}${part(122, 172)}${part(386, 172)}${part(178, 186)}${part(330, 186)}
    <rect x="4" y="220" width="54" height="280" fill="url(#v)"/>${chip(31, 254, 12)}${chip(31, 466, 12)}
    <rect x="70" y="220" width="64" height="76" fill="#15191d"/>${chip(104, 242, 14)}${chip(104, 272, 14)}${part(82, 256)}
    <rect x="138" y="216" width="72" height="76" fill="#dde2e6"/>
    <rect x="216" y="216" width="64" height="128" fill="url(#g)"/><rect x="216" y="216" width="22" height="128" fill="#0d1013"/>${chip(236, 240, 11)}${chip(236, 280, 11)}${chip(236, 320, 11)}
    ${chip(316, 246, 12)}${part(340, 246)}`;
}

/** The light strip across its height: white in the middle, violet blue at the edges. */
const stripArt = `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2743e6"/><stop offset=".16" stop-color="#7484ff"/>
  <stop offset=".3" stop-color="#eef0ff"/><stop offset=".7" stop-color="#eef0ff"/><stop offset=".84" stop-color="#7484ff"/><stop offset="1" stop-color="#2743e6"/></linearGradient></defs><rect width="32" height="64" fill="url(#s)"/>`;

/** The mark on the side: a K of four wedges with three dots, for the three cameras, and the model number. */
const emblemArt = `<g fill="#27c3ee"><path d="M34 30 L84 30 L92 106 L46 106 Z"/><path d="M34 226 L84 226 L92 150 L46 150 Z"/><path d="M128 30 L196 30 L140 108 L106 108 Z"/><path d="M128 226 L196 226 L140 148 L106 148 Z"/></g>
  <g fill="#e6edf2"><circle cx="52" cy="128" r="12"/><circle cx="88" cy="128" r="14"/><circle cx="126" cy="128" r="16"/></g>
  <text transform="translate(232 226) rotate(-90)" font-family="Arial" font-weight="bold" font-size="40" fill="#e6edf2">76</text>`;

/** The two buttons of the handheld unit: take a picture, and change the light. */
const iconArt = `<g fill="none" stroke="#000" stroke-width="7"><circle cx="64" cy="64" r="36"/><circle cx="64" cy="64" r="13"/><circle cx="192" cy="64" r="24"/>
  ${[30, 60, 90, 120, 150, 180, 210].map((a) => `<path d="M${192 + 34 * cos(a * degrees)} ${64 + 34 * sin(a * degrees)} L${192 + 46 * cos(a * degrees)} ${64 + 46 * sin(a * degrees)}"/>`).join('')}</g>`;

/** The "Data center" page, redrawn from the photos. Axis numbers and dates are left as plain dashes. */
function screenArt() {
  const card = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="url(#c)" stroke="#1d4a80" stroke-width="1"/>`;
  const head = (x, y, text) =>
    `<circle cx="${x + 9}" cy="${y}" r="9" fill="#3f9cf5"/><path d="M${x + 4} ${y + 3} l4 -5 3 3 4 -5" stroke="#fff" stroke-width="1.8" fill="none"/>` +
    `<text x="${x + 24}" y="${y + 6}" font-size="17" font-weight="600" fill="#fff">${text}</text>` +
    `<rect x="${x}" y="${y + 20}" width="46" height="17" rx="8.5" fill="#4aa8f8"/><rect x="${x + 53}" y="${y + 20.5}" width="42" height="16" rx="8" fill="none" stroke="#dbe8f5"/>` +
    `<rect x="${x + 11}" y="${y + 27}" width="24" height="3" rx="1.5" fill="#fff"/><rect x="${x + 63}" y="${y + 27}" width="22" height="3" rx="1.5" fill="#dbe8f5"/>`;
  const lines = (x, y, w, step, n, dash = '') =>
    Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * step} h${w}" stroke="#5b7fa8" stroke-opacity=".55" stroke-width="1" ${dash}/><rect x="${x - 20}" y="${y + i * step - 1.5}" width="12" height="3" rx="1.5" fill="#a9c3de"/>`).join('');
  const labels = (x, y, step, n) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * step - 11}" y="${y}" width="22" height="3" rx="1.5" fill="#a9c3de"/>`).join('');
  const dots = Array.from({ length: 12 }, (_, i) => [76 + i * 39.4, i === 8 ? 288 : 293]);
  const curve = (color, d) => `<path d="${d} V862 H74 Z" fill="${color}" fill-opacity=".1"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2.4"/>`;
  const lower = (color, d) => `<path d="${d}" fill="${color}" fill-opacity=".1" stroke="${color}" stroke-width="2.4"/>`;
  const tab = (x, shape, lit) => `<g transform="translate(${x} 981)" fill="${lit ? '#4aa8f8' : '#8ea6c0'}">${shape}<rect x="-20" y="17" width="40" height="3.4" rx="1.7" fill="${lit ? '#fff' : '#b9cadb'}"/></g>`;
  return `<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04122b"/><stop offset=".5" stop-color="#051a3a"/><stop offset="1" stop-color="#04112a"/></linearGradient>
    <linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d2f5a"/><stop offset="1" stop-color="#082042"/></linearGradient>
    <radialGradient id="k"><stop offset=".6" stop-color="#3b97ff"/><stop offset=".72" stop-color="#2a6df0" stop-opacity=".55"/><stop offset="1" stop-color="#2a6df0" stop-opacity="0"/></radialGradient></defs>
    <g font-family="Segoe UI"><rect width="576" height="1024" fill="url(#b)"/>
    <text x="288" y="36" font-size="23" font-weight="600" text-anchor="middle" fill="#fff">Data center</text>
    <rect x="508" y="16" width="50" height="23" rx="11.5" fill="#4aa8f8"/><circle cx="523" cy="27.5" r="5" fill="#fff"/><rect x="532" y="26" width="18" height="3.4" rx="1.7" fill="#fff"/>
    ${card(18, 62, 540, 262)}${head(36, 86, 'Statistics')}${lines(58, 146, 482, 29.4, 6)}
    <path d="M${dots.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="#56b0ff" stroke-width="2.6"/>${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4" fill="#fff"/><circle cx="${x}" cy="${y}" r="2.2" fill="#2b7fd8"/>`).join('')}${labels(76, 308, 39.4, 12)}
    ${card(18, 336, 264, 302)}${head(36, 360, 'Gender ratio')}<circle cx="150" cy="500" r="68" fill="none" stroke="#5db4fb" stroke-width="15"/>
    <rect x="84" y="610" width="10" height="10" fill="#4aa8f8"/><rect x="100" y="613" width="26" height="3.4" rx="1.7" fill="#dbe8f5"/><rect x="190" y="610" width="10" height="10" fill="#e9505a"/><rect x="206" y="613" width="30" height="3.4" rx="1.7" fill="#dbe8f5"/>
    ${card(292, 336, 266, 302)}${head(310, 360, 'Age distribution')}${lines(336, 418, 204, 31.5, 6, 'stroke-dasharray="7 5"')}<rect x="346" y="571" width="13" height="4.5" fill="#5db4fb"/>${labels(356, 588, 40, 5)}
    <rect x="360" y="610" width="10" height="10" fill="#4aa8f8"/><rect x="376" y="613" width="26" height="3.4" rx="1.7" fill="#dbe8f5"/><rect x="460" y="610" width="10" height="10" fill="#e9505a"/><rect x="476" y="613" width="30" height="3.4" rx="1.7" fill="#dbe8f5"/>
    ${card(18, 650, 540, 330)}${head(36, 674, 'Percentage of Skin Problems')}
    ${['#e9505a', '#f0a04b', '#f1e85a', '#4aa8f8', '#a8d94c'].map((c, i) => `<rect x="${400 + i * 31}" y="669" width="9" height="9" fill="${c}"/><rect x="${413 + i * 31}" y="672" width="8" height="3" rx="1.5" fill="#dbe8f5"/>`).join('')}
    ${lines(58, 716, 482, 29.2, 6)}
    ${curve('#f0a04b', 'M78 740 C108 740 112 862 148 862 C176 862 190 818 216 814 C246 810 258 789 290 789')}
    ${curve('#f1e85a', 'M78 862 C112 862 112 741 148 741 C186 741 190 764 220 768 C250 772 256 862 290 862 H450 C484 862 488 768 522 768')}
    ${curve('#e9505a', 'M78 862 H216 C250 862 254 789 290 789 C326 789 328 862 362 862 H522')}
    ${curve('#4aa8f8', 'M78 838 H148 C180 838 184 862 216 862 H290 C330 862 326 717 362 717 H442 C482 717 484 815 522 815')}
    ${labels(78, 874, 74, 7)}${lines(58, 908, 482, 29.2, 3)}
    ${lower('#f0a04b', 'M78 932 C96 932 96 966 100 980')}${lower('#f1e85a', 'M106 980 C112 950 124 966 138 944 C150 920 158 900 168 912 C180 926 184 966 188 980')}
    ${lower('#f0a04b', 'M192 980 C198 930 202 908 214 908 C232 908 232 970 250 980')}${lower('#f1e85a', 'M366 980 C370 920 376 910 392 910 H424 C446 910 444 976 470 980')}
    <path d="M0 974 H226 C254 974 250 1008 288 1008 C326 1008 322 974 350 974 H576 V1024 H0 Z" fill="#082345"/><path d="M0 974 H226 C254 974 250 1008 288 1008 C326 1008 322 974 350 974 H576" fill="none" stroke="#1d4a80"/>
    <circle cx="288" cy="970" r="44" fill="url(#k)"/><circle cx="288" cy="970" r="27" fill="#3b97ff"/><rect x="275" y="962" width="26" height="18" rx="4" fill="#fff"/><rect x="282" y="957" width="12" height="7" rx="2" fill="#fff"/><circle cx="288" cy="971" r="5.5" fill="#3b97ff"/>
    ${tab(78, '<path d="M-10 9 V-2 L0 -10 L10 -2 V9 Z"/>')}${tab(182, '<rect x="-10" y="-9" width="20" height="18" rx="3"/>')}${tab(400, '<rect x="-10" y="-9" width="20" height="18" rx="2"/><path d="M-6 4 l4 -6 4 4 5 -7" stroke="#fff" stroke-width="1.8" fill="none"/>', true)}${tab(504, '<circle r="10"/><circle r="4" fill="#082345"/>')}</g>`;
}

// --- Shapes this machine needs -------------------------------------------------------------------------

/** As `smooth`, but first drops triangles without any area, which have no normal. */
function tidy(geometry, angle) {
  const { index, attributes } = geometry.index ? geometry : { index: null, attributes: geometry.attributes };
  const order = index ? [...index.array] : Array.from({ length: attributes.position.count }, (_, i) => i);
  const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
  const kept = [];
  for (let i = 0; i < order.length; i += 3) {
    [a, b, c].forEach((corner, k) => corner.fromBufferAttribute(attributes.position, order[i + k]));
    if (b.sub(a).cross(c.sub(a)).length() > 1e-11) kept.push(order[i], order[i + 1], order[i + 2]);
  }
  geometry.setIndex(kept);
  return smooth(geometry, angle);
}

/** A skin over rows of points [x, y, z]. Every row has the same number of points and may be a closed loop. */
function skin(rows, { closed = true, floor = false, roof = false, crease = 0.5 } = {}) {
  const around = rows[0].length;
  const index = [];
  for (let row = 0; row + 1 < rows.length; row++) {
    for (let i = 0; i < (closed ? around : around - 1); i++) {
      const j = (i + 1) % around;
      const [a, b, c, d] = [row * around + i, row * around + j, (row + 1) * around + i, (row + 1) * around + j];
      index.push(a, b, c, b, d, c);
    }
  }
  const points = rows.flat();
  for (const [wanted, row, turnedOver] of [[floor, 0, true], [roof, rows.length - 1, false]]) {
    if (!wanted) continue;
    const middle = points.length;
    points.push([0, 1, 2].map((axis) => rows[row].reduce((sum, point) => sum + point[axis], 0) / around));
    for (let i = 0; i < around; i++) {
      const [a, b] = [row * around + i, row * around + ((i + 1) % around)];
      index.push(middle, turnedOver ? b : a, turnedOver ? a : b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  geometry.setIndex(index);
  return tidy(geometry, crease);
}

/** One loop around an upright oval at depth `z`, against the clock as seen from the front. */
function ovalLoop({ r, s, z }, steps = 44) {
  const half = (from, middle) => Array.from({ length: steps }, (_, i) => {
    const angle = from + (i / (steps - 1)) * PI;
    return [cos(angle) * r, MIDDLE + middle + sin(angle) * r, z];
  });
  return [...half(0, s), ...half(PI, -s)];
}

/** An upright oval as a flat shape, its middle at 0,0. */
const oval = (r, s, Type) => roundRect(r * 2, (r + s) * 2, r, Type);

/** A flat ring between two outlines. */
function ring(outer, inner) {
  outer.holes.push(inner);
  return outer;
}

const mixed = (a, b, t) => a + (b - a) * t;

/** A flat shape as a surface that shows the part `art` of the picture with the light windows. */
function pane(shape, art) {
  const geometry = new THREE.ShapeGeometry(shape, 6);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const [left, top, width, height] = ART[art];
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [u, v] = [(position.getX(i) - min.x) / (max.x - min.x), (position.getY(i) - min.y) / (max.y - min.y)];
    uv.setXY(i, (left + u * width) / 512, 1 - (top + (1 - v) * height) / 512);
  }
  return geometry;
}

/**
 * Lays something drawn flat, x and y as seen from the front, onto the plane z = at + gx * x + gy * y. What
 * was its z becomes its height above that plane.
 */
function onPlane(geometry, { at, gx = 0, gy = 0 }, x = 0, y = 0, lift = 0) {
  const normal = new THREE.Vector3(-gx, -gy, 1).normalize();
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [px, py, h] = [position.getX(i) + x, position.getY(i) + y, position.getZ(i) + lift];
    position.setXYZ(i, px + normal.x * h, py + normal.y * h, at + gx * px + gy * py + normal.z * h);
  }
  return tidy(geometry, 0.6);
}

/** A shallow round dimple. It lies almost flat on the part, and its shading makes it look hollow. */
function dimple(radius) {
  const geometry = new THREE.RingGeometry(0, radius, 20, 4);
  const { position, normal } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y] = [position.getX(i) / radius, position.getY(i) / radius];
    const steep = 0.85;
    const n = new THREE.Vector3(-x * steep, -y * steep, 1).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return geometry;
}

// --- The chamber ---------------------------------------------------------------------------------------

/** From the outer edge (0) to the edge of the opening (1) across the front ring, with its depth there. */
const FACE_PROFILE = [
  [0, FACE_BACK], [0, -0.0024], [0.012, -0.0008], [0.04, 0], [0.25, 0.0012], [0.5, 0.0016], [0.75, 0.0012], [0.96, 0.0002], [1, -0.0006],
];

/** The blue-grey front ring, in two parts with a fine gap between them. */
function frontRing({ add }, mat) {
  const across = FACE_PROFILE.map(([t, z]) => ({ r: mixed(RIM.r, MOUTH.r, t), s: mixed(RIM.s, MOUTH.s, t), z }));
  across.push({ ...TUBE, z: -0.0152 });

  const upper = across.map(({ r, s, z }) => {
    const start = asin((SPLIT + GAP / 2 + s) / r);
    const row = [];
    for (let i = 0; i < 6; i++) row.push([cos(start * (1 - i / 6)) * r, sin(start * (1 - i / 6)) * r - s]);
    for (let i = 0; i <= 64; i++) row.push([cos((i / 64) * PI) * r, sin((i / 64) * PI) * r + s]);
    for (let i = 1; i <= 6; i++) row.push([-cos((start * i) / 6) * r, sin((start * i) / 6) * r - s]);
    return row.map(([x, y]) => [x, MIDDLE + y, z]);
  });

  // The lower part rolls back where it meets the upper one. That makes the lip you open it by.
  const roll = 0.0115;
  const lower = across.map(({ r, s, z }) => {
    const half = [];
    for (let i = 0; i <= 7; i++) {
      const angle = (PI / 2) * (1 - i / 7);
      half.push({ y: SPLIT - GAP / 2 - roll + roll * sin(angle), back: 0.62 * (1 - cos(angle)) });
    }
    const first = asin((half.at(-1).y + s) / r);
    const angles = half.map(({ y, back }) => ({ angle: asin((y + s) / r), back }));
    for (let i = 1; i < 24; i++) angles.push({ angle: mixed(first, -PI / 2, i / 24), back: 0 });
    const point = ({ angle, back }, side) => [side * cos(angle) * r, MIDDLE - s + sin(angle) * r, mixed(z, FACE_BACK, back)];
    return [...angles.map((a) => point(a, -1)), point({ angle: -PI / 2, back: 0 }, 1), ...angles.toReversed().map((a) => point(a, 1))];
  });

  add(skin(upper, { closed: false, crease: 0.42 }), mat.face, { name: 'front ring' });
  // The top of the roll lies in the shadow of the upper part. The site's light has no such fine shadows.
  add(skin(lower.map((row) => row.slice(2, -2)), { closed: false, crease: 0.42 }), mat.face);
  for (const [from, to, tone] of [[0, 1, mat.gap], [1, 2, mat.neck]]) {
    add(skin(lower.map((row) => row.slice(from, to + 1)), { closed: false }), tone);
    add(skin(lower.map((row) => row.slice(row.length - 1 - to, row.length - from)), { closed: false }), tone);
  }

  // The cut ends, and a dark floor behind the gap.
  for (const [rows, up] of [[upper, false], [lower, true]]) {
    for (const end of [0, -1]) {
      const edge = rows.map((row) => row.at(end));
      const cut = new THREE.Shape(edge.map(([x, , z]) => new THREE.Vector2(x, up ? -z : z)));
      add(new THREE.ShapeGeometry(cut), up ? mat.trim : mat.gap, { turn: [up ? -PI / 2 : PI / 2, 0, 0], at: [0, edge[0][1], 0] });
    }
  }
  add(skin([ovalLoop({ r: 0.1888, s: RIM.s, z: -0.0203 }), ovalLoop({ r: TUBE.r + 0.0014, s: TUBE.s, z: -0.0203 })]), mat.gap);

  // The small arrow that shows where the front opens, and the status light at the bottom.
  const arrow = new THREE.Shape([new THREE.Vector2(-0.003, -0.0021), new THREE.Vector2(0.003, -0.0021), new THREE.Vector2(0, 0.0026)]);
  add(new THREE.ShapeGeometry(arrow), mat.white, { at: [0, 0.5485, 0.0014] });
  add(plate(roundRect(0.0196, 0.0054, 0.0027), 0.0022, { bevel: 0.0005, steps: 1, curve: 5 }), mat.black, { at: [0, 0.1115, 0.0006] });
  add(new THREE.CircleGeometry(0.0013, 12), mat.green, { at: [0.0012, 0.1115, 0.0019] });
}

/** The white outer shell, and its grey back with the column. */
function shellAndBack({ add }, mat) {
  const inset = (d, z) => ({ r: RIM.r - d, s: RIM.s, z });
  add(skin([inset(0.0095, SHELL_BACK), inset(0.0062, SHELL_BACK), inset(0.0025, -0.1538), inset(0.0006, -0.1505), inset(0, -0.1455), inset(0, -0.09), inset(0, -0.0215), inset(0.0008, -0.0206)].map((row) => ovalLoop(row, 60))), mat.white, { name: 'shell' });
  // Seen from behind: a tub with sloping walls, and in it the back of the funnel, which swells out to the column.
  const back = [
    { r: 0.07, s: 0.03, z: -0.222 },
    { r: 0.095, s: 0.034, z: -0.212 },
    { r: 0.138, s: 0.0385, z: -0.1755 },
    { r: 0.159, s: RIM.s, z: -0.144 },
    { r: 0.1625, s: RIM.s, z: -0.1415 },
    { r: 0.167, s: RIM.s, z: -0.1425 },
    { r: RIM.r - 0.0095, s: RIM.s, z: SHELL_BACK },
  ];
  add(skin(back.map((row) => ovalLoop(row, 36)), { floor: true, crease: 0.4 }), mat.tub);
}

/** The column that carries the chamber, round at the top, with the oval light pad on its back. */
function column({ add }, mat) {
  const [width, back, top] = [0.185, -0.262, 0.386];
  const round = width / 2;
  // Inside the chamber it has to stay behind the funnel, so its front moves back on the way up.
  const sections = [{ y: 0.0402, w: width, front: -0.178 }, { y: 0.15, w: width, front: -0.178 }, { y: 0.262, w: width, front: -0.218 }];
  for (let i = 0; i <= 9; i++) sections.push({ y: top - round + sin((i / 9) * 84 * degrees) * round, w: 2 * round * cos((i / 9) * 84 * degrees), front: -0.218 });
  sections.push({ y: top, w: 0.006, front: -0.218 });
  add(tidy(loft(sections.map(({ y, w, front }) => ({ y, w, d: front - back, z: (front + back) / 2, rf: 0.015, rb: 0.005 })), { corner: 5, side: 2 }), 0.6), mat.neck, { name: 'column' });
  // A fine dark line where it stands in the base.
  add(loft([0.0396, 0.0411].map((y) => ({ y, w: width + 0.001, d: 0.085, z: -0.22, rf: 0.0155, rb: 0.0055 })), { corner: 5, side: 1 }), mat.gap);

  const middle = 0.243;
  add(plate(oval(0.0785, 0.0485), 0.006, { bevel: 0.0015, steps: 1, curve: 18 }), mat.blue, { at: [0, middle, back - 0.002] });
  add(plate(oval(0.0765, 0.0485), 0.012, { bevel: 0.003, curve: 18 }), mat.white, { at: [0, middle, back - 0.004] });
  for (const r of [0.066, 0.056, 0.046]) {
    add(new THREE.ShapeGeometry(ring(oval(r, 0.0485), oval(r - 0.0007, 0.0485, THREE.Path)), 16), mat.silver, { at: [0, middle, back - 0.0103], turn: [0, PI, 0] });
  }
  add(plate(oval(0.026, 0.0245), 0.0016, { bevel: 0.0005, steps: 1, curve: 10 }), mat.silver, { at: [0, middle, back - 0.0105], turn: [0, PI, 0] });
  add(sheet(0.03, 0.03), mat.emblem, { at: [0.0015, middle + 0.017, back - 0.0116], turn: [0, PI, 0] });
}

/** The blue-grey band with the mark. Only the side of the handheld unit has it. */
function sideBand({ add, group }, mat) {
  // x runs to the front here, y up, z away from the shell.
  const side = group({ at: [-RIM.r, MIDDLE, 0], turn: [0, -PI / 2, 0] });
  const [round, end] = [0.0435, -0.1455];
  const band = new THREE.Shape();
  band.moveTo(FACE_BACK, -round).lineTo(FACE_BACK, round).lineTo(end + round, round).absarc(end + round, 0, round, PI / 2, PI * 1.5, false);
  add(plate(band, 0.004, { bevel: 0.0007, curve: 24 }), mat.neck, { at: [0, 0, -0.0009], parent: side });
  const middle = end + round + 0.001;
  const dish = turned([[0.0295, 0.0006], [0.0325, 0.0008], [0.0385, 0.0022], [0.0405, 0.0024], [0.0412, 0.001]].reverse(), { segments: 48, crease: 0.9 });
  add(dish, mat.neck, { at: [middle, 0, 0.0004], turn: [PI / 2, 0, 0], parent: side });
  add(turned([[0.0294, 0], [0.0294, 0.0016], [0.0286, 0.0026], [0.02, 0.0037], [0.01, 0.0042], [0, 0.0043]], { segments: 48, crease: 0.7 }), mat.neck, { at: [middle, 0, 0.0008], turn: [PI / 2, 0, 0], parent: side });
  add(new THREE.RingGeometry(0.0293, 0.0301, 48), mat.gap, { at: [middle, 0, 0.0014], parent: side });
  add(sheet(0.034, 0.034), mat.emblem, { at: [middle + 0.001, 0, 0.0054], parent: side });
}

/** Everything you see when you look into the opening. */
function inside(m, mat) {
  const { add, group } = m;
  const room = group({ at: [0, MIDDLE, 0] });

  // It starts a little wider than the rim, so that the edge of the rim stays clean.
  const wider = { r: TUBE.r + 0.0008, s: TUBE.s };
  const tunnel = [{ ...wider, z: -0.0148 }, { ...wider, z: -0.08 }, { ...wider, z: -0.17 }].map((row) => ovalLoop(row, 40));
  add(skin(tunnel), mat.tunnel);

  // Four panels lean out from the camera plate to the wall, with a flat corner between each two.
  const plane = {
    plate: { at: PLATE },
    side: { at: PLATE - SLOPE * 0.049, gx: SLOPE },
    top: { at: PLATE - SLOPE * 0.049, gy: SLOPE },
  };
  const within = (x, y) => hypot(x, Math.max(0, Math.abs(y) - TUBE.s)) <= TUBE.r + 0.0008;
  const toWall = ([x, y], [dx, dy]) => {
    let [near, far] = [0, 0.3];
    for (let i = 0; i < 40; i++) {
      const t = (near + far) / 2;
      if (within(x + dx * t, y + dy * t)) near = t;
      else far = t;
    }
    return [x + dx * near, y + dy * near];
  };
  const [p, q] = [[0.039, 0.049], [0.049, 0.0415]]; // the two ends of a cut corner of the plate
  const [pWall, qWall] = [toWall(p, [0.056, 0.0725]), toWall(q, [0.0735, 0.0525])];
  const angleOf = ([x, y]) => Math.atan2(y - TUBE.s, x);
  const arc = (from, to, steps) => Array.from({ length: steps + 1 }, (_, i) => {
    const angle = mixed(from, to, i / steps);
    return [cos(angle) * (TUBE.r + 0.0008), TUBE.s + sin(angle) * (TUBE.r + 0.0008)];
  });
  const shapeOf = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

  const top = shapeOf([[-p[0], p[1]], p, ...arc(angleOf(pWall), PI - angleOf(pWall), 16)]);
  const rightArc = arc(0, angleOf(qWall), 7);
  const right = shapeOf([[q[0], -q[1]], ...rightArc.toReversed().map(([x, y]) => [x, -y]), ...rightArc, q]);
  const height = (pln, [x, y]) => pln.at + (pln.gx ?? 0) * x + (pln.gy ?? 0) * y;
  const cornerArc = arc(angleOf(qWall), angleOf(pWall), 5);
  const [zq, zp] = [height(plane.side, cornerArc[0]), height(plane.top, cornerArc.at(-1))];
  const corner = skin([
    Array.from({ length: 6 }, (_, i) => [mixed(q[0], p[0], i / 5), mixed(q[1], p[1], i / 5), PLATE]).toReversed(),
    cornerArc.map(([x, y], i) => [x, y, mixed(zq, zp, i / 5)]).toReversed(),
  ], { closed: false });

  const mirror = (x, y) => {
    const holder = group({ parent: room });
    holder.scale.set(x, y, 1);
    holder.updateWorldMatrix(true, false);
    return holder;
  };
  for (const sx of [1, -1]) for (const sy of [1, -1]) add(corner, mat.panel, { parent: mirror(sx, sy) });

  const pill = (w, h, Type) => roundRect(w, h, Math.min(w, h) / 2, Type);
  /** A light window: a raised rim with a step in it, and the glass. */
  const lightWindow = (parent, pln, x, y, w, h, art, { rim = 0.0042, mirrorArt = false } = {}) => {
    const rimShape = ring(pill(w + rim * 2, h + rim * 2), pill(w, h, THREE.Path));
    add(onPlane(plate(rimShape, 0.0024, { bevel: 0.0007, steps: 1, curve: 9 }), pln, x, y, 0.0008), mat.trim, { parent });
    const glass = pane(pill(w, h), art);
    if (mirrorArt) glass.attributes.uv.array.forEach((_, i, uv) => { if (i % 2 === 1) uv[i] = 1 - (2 * ART[art][1] + ART[art][3]) / 512 + (1 - uv[i]); });
    add(onPlane(glass, pln, x, y, 0.0005), mat.windows, { parent });
  };

  for (const sy of [1, -1]) {
    const holder = mirror(1, sy);
    add(onPlane(new THREE.ShapeGeometry(top), plane.top), mat.panel, { parent: holder });
    lightWindow(holder, plane.top, 0, 0.0637, 0.072, 0.0166, 'short');
    lightWindow(holder, plane.top, 0, 0.0882, 0.109, 0.0182, 'long');
    lightWindow(holder, plane.top, 0, 0.1118, 0.1455, 0.0192, 'row', { rim: 0.003 });
    // The half moon drawn in the panel beyond the windows.
    const moon = (d, Type) => outline([[-0.071 + d, 0.1265 + d, 0.004], [0.071 - d, 0.1265 + d, 0.004], [0.066 - d, 0.1375 - d, 0.01], [0.032, 0.1545 - d, 0.03], [-0.032, 0.1545 - d, 0.03], [-0.066 + d, 0.1375 - d, 0.01]], 0, Type);
    add(onPlane(new THREE.ShapeGeometry(ring(moon(0), moon(0.0011, THREE.Path)), 8), plane.top, 0, 0, 0.0003), mat.trim, { parent: holder });
  }

  for (const sx of [1, -1]) {
    const holder = mirror(sx, 1);
    add(onPlane(new THREE.ShapeGeometry(right), plane.side), mat.panel, { parent: holder });
    lightWindow(holder, plane.side, 0.0712, 0, 0.0152, 0.0775, 'upright');
    // A double rib along both slanting edges.
    for (const sy of [1, -1]) {
      const way = new THREE.Vector2(qWall[0] - q[0], qWall[1] - q[1]).normalize();
      for (const d of [0.0022, 0.0052]) {
        const line = [[0.004, d], [0.088, d], [0.088, d + 0.0014], [0.004, d + 0.0014]].map(([t, n]) => [q[0] + way.x * t + way.y * n, sy * (q[1] + way.y * t - way.x * n)]);
        const rib = plate(shapeOf(sy > 0 ? line.toReversed() : line), 0.0016, { bevel: 0.0004, steps: 1 });
        add(onPlane(rib, plane.side, 0, 0, 0.0002), mat.trim, { parent: holder });
      }
    }

    // The block with the side camera stands out from the panel, next to the wall.
    const block = outline([[0.0895, -0.0235, 0.016], [0.1365, -0.068, 0.002], [0.1365, 0.068, 0.002], [0.0895, 0.0235, 0.016]]);
    const slope = { at: -0.1352 - 0.4 * 0.1365, gx: 0.4 };
    const body = plate(block, 0.03, { bevel: 0.0022, steps: 2, curve: 10 });
    const { position } = body.attributes;
    for (let i = 0; i < position.count; i++) position.setZ(i, height(slope, [position.getX(i), 0]) - 0.015 + position.getZ(i));
    add(smooth(body, 0.5), mat.panel, { parent: holder });
    const cover = (d, Type) => outline([[0.0935 + d, -0.0225, 0.013], [0.1185 - d, -0.0465 + d * 1.6, 0.001], [0.1185 - d, 0.0465 - d * 1.6, 0.001], [0.0935 + d, 0.0225, 0.013]], 0, Type);
    add(onPlane(new THREE.ShapeGeometry(ring(cover(0), cover(0.0008, THREE.Path)), 8), slope, 0, 0, 0.0003), mat.gap, { parent: holder });
    add(onPlane(new THREE.CircleGeometry(0.0095, 28), slope, 0.1065, 0, 0.0004), mat.glass, { parent: holder });
    add(onPlane(new THREE.RingGeometry(0.0028, 0.0052, 24), slope, 0.1065, 0, 0.0006), mat.trim, { parent: holder });
    add(onPlane(new THREE.CircleGeometry(0.0028, 20), slope, 0.1065, 0, 0.0007), mat.lens, { parent: holder });
    [2, 1, 0, -1, -2].forEach((place5, i) => {
      const art = i === 3 ? 'frosted' : 'pair';
      const size = [0.0125, 0.0168];
      add(onPlane(pane(roundRect(...size, 0.0016), art), slope, 0.1272, place5 * 0.0217, 0.0004), mat.windows, { parent: holder });
      const edge = ring(roundRect(size[0] + 0.0016, size[1] + 0.0016, 0.0022), roundRect(...size, 0.0016, THREE.Path));
      add(onPlane(new THREE.ShapeGeometry(edge, 4), slope, 0.1272, place5 * 0.0217, 0.0004), mat.trim, { parent: holder });
    });

    lightBar(m, mat, holder);
  }

  mainCamera(m, mat, room);
  rests(m, mat, room);
}

/** One of the two light bars on the wall, just behind the rim. Its face leans towards the opening. */
function lightBar({ add, group }, mat, parent) {
  const bar = group({ at: [TUBE.r + 0.0035, 0, -0.0555], turn: [0, -76 * degrees, 0], parent });
  // z is away from the wall, x runs to the front.
  add(plate(roundRect(0.066, 0.106, 0.012), 0.03, { bevel: 0.0032, steps: 3, curve: 8 }), mat.trim, { parent: bar });
  for (const [x, column5] of [[0.0135, 'front'], [-0.0145, 'back']]) {
    for (const [y, h] of [[0.0385, 0.0168], [0, 0.049], [-0.0385, 0.0168]]) {
      const art = column5 === 'back' ? (y === 0 ? 'frosted' : 'single') : 'reflector';
      const shape = roundRect(0.0225, h, 0.0028);
      add(pane(shape, art), mat.windows, { at: [x, y, 0.0153], parent: bar });
    }
  }
}

/** The camera plate with the main lens. */
function mainCamera({ add }, mat, parent) {
  const cut = [[0.0475, -0.04], [0.0475, 0.04], [0.038, 0.0475], [-0.038, 0.0475], [-0.0475, 0.04], [-0.0475, -0.04], [-0.038, -0.0475], [0.038, -0.0475]];
  add(new THREE.PlaneGeometry(0.099, 0.099), mat.trim, { at: [0, 0, PLATE], parent });
  add(plate(outline(cut), 0.003, { bevel: 0.0008, steps: 1 }), mat.trim, { at: [0, 0, PLATE], parent });
  const turn = [PI / 2, 0, 0];
  add(new THREE.RingGeometry(0.0395, 0.0403, 64), mat.gap, { at: [0, 0, PLATE + 0.0017], parent });
  add(turned([[0.0335, 0], [0.0325, 0.0022], [0.027, 0.0042], [0.0265, 0.006]], { segments: 48 }), mat.trim, { at: [0, 0, PLATE + 0.0012], turn, parent });

  // The focus ring has a milled edge.
  const teeth = 72;
  const edge = (radius, y) => Array.from({ length: teeth * 2 }, (_, i) => {
    const angle = (i / (teeth * 2)) * PI * 2;
    const r = i % 2 ? radius : radius - 0.0008;
    return [cos(angle) * r, sin(angle) * r, y];
  });
  add(skin([edge(0.0252, PLATE + 0.004), edge(0.0252, PLATE + 0.0195)], { crease: 0.2 }), mat.black, { parent });
  const front = PLATE + 0.0195;
  add(turned([[0.0252, -0.0005], [0.0244, 0.0012], [0.0185, 0.0018], [0.0172, 0.0016]], { segments: 64 }), mat.black, { at: [0, 0, front], turn, parent });
  add(turned([[0.0174, 0.001], [0.0174, 0.0026], [0.0168, 0.003], [0.0152, 0.0026], [0.0142, -0.001]], { segments: 56 }), mat.steel, { at: [0, 0, front], turn, parent });
  add(turned([[0.0144, 0], [0.0128, -0.0012], [0.0126, -0.0035], [0.0108, -0.0042], [0.0106, -0.006]], { segments: 48 }), mat.black, { at: [0, 0, front], turn, parent });
  // Two curved glasses behind each other give the lens its depth.
  add(turned([[0.0127, -0.003], [0.01, -0.0012], [0.0065, 0], [0.003, 0.0006], [0, 0.0007]], { segments: 40, crease: 2 }), mat.lens, { at: [0, 0, front - 0.0012], turn, parent });
  add(new THREE.RingGeometry(0.0058, 0.0066, 40), mat.trim, { at: [0, 0, front - 0.0008], parent });
}

/** What the head rests against: the pad at the forehead on its strap, and the chin rest on its post. */
function rests({ add }, mat, parent) {
  // The pad bends a little around the forehead.
  const pad = plate(roundRect(0.063, 0.0215, 0.0105), 0.013, { bevel: 0.0035, steps: 3, curve: 10 });
  const fore = [0, 0.0985, -0.0495];
  add(pad, mat.pad, { at: fore, turn: [-0.1, 0, 0], parent });
  const profile = outline([[-0.0555, 0.0925], [-0.0605, 0.0935], [-0.0625, 0.112, 0.006], [-0.1035, 0.1665], [-0.1095, 0.1625], [-0.0675, 0.1095, 0.006], [-0.0665, 0.0925]].map(([z, y, r]) => [z, y, r ?? 0]));
  add(plate(profile, 0.0255, { bevel: 0.001, steps: 1 }), mat.black, { turn: [0, -PI / 2, 0], parent });

  const floor = -(TUBE.r + TUBE.s);
  const chin = [[0.0156, floor - 0.001], [0.0156, floor + 0.0385], [0.0172, floor + 0.0425], [0.0212, floor + 0.0465], [0.0238, floor + 0.0485], [0.0238, floor + 0.0512]];
  const oblong = { scale: [1, 1, 0.82], at: [0, 0, -0.0435], parent };
  add(turned(chin, { segments: 36 }), mat.pad, oblong);
  add(turned([[0.0228, floor + 0.0512], [0.0234, floor + 0.0522], [0.0217, floor + 0.0685], [0.0205, floor + 0.0702], [0.012, floor + 0.0696], [0, floor + 0.0692]], { segments: 36, crease: 0.7 }), mat.pad, oblong);
}

// --- The base ------------------------------------------------------------------------------------------

/** The outline of the base, or of the pit in it, `d` further in and at height `y`. */
function baseLoop({ a, b, zc, zw, xb, zb }, d, y) {
  const points = [];
  for (let i = 0; i <= 48; i++) {
    const angle = PI - (i / 48) * PI;
    points.push([cos(angle) * (a - d), zc + sin(angle) * (b - d)]);
  }
  const [wide, back] = [[a - d, zw], [xb - d * 0.8, zb + d]];
  const bend = (from, over, to, steps = 6) => {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      points.push([0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * over[k] + t ** 2 * to[k]));
    }
  };
  const along = (from, to, length) => {
    const whole = hypot(to[0] - from[0], to[1] - from[1]);
    return [0, 1].map((k) => from[k] + ((to[k] - from[k]) * length) / whole);
  };
  const flipped = ([x, z]) => [-x, z];
  bend([wide[0], zw + 0.03], wide, along(wide, back, 0.04));
  bend(along(back, wide, 0.014), back, [back[0] - 0.014, back[1]]);
  bend([-back[0] + 0.014, back[1]], flipped(back), flipped(along(back, wide, 0.014)));
  bend(flipped(along(wide, back, 0.04)), flipped(wide), [-wide[0], zw + 0.03]);
  return points.map(([x, z]) => [x, y, z]);
}

/** Bends something drawn flat around the front wall of the base: x goes along the wall, z away from it. */
function aroundFront(geometry) {
  const { a, b, zc } = BASE;
  const steps = 600;
  const table = [[0, 0]];
  for (let i = 1; i <= steps; i++) {
    const [before, now] = [i - 1, i].map((k) => (k / steps) * (PI / 2));
    table.push([now, table[i - 1][1] + hypot(a * (sin(now) - sin(before)), b * (cos(now) - cos(before)))]);
  }
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const way = Math.abs(position.getX(i));
    const next = Math.max(1, table.findIndex(([, length]) => length >= way));
    const [[a0, l0], [a1, l1]] = [table[next - 1], table[next]];
    const angle = mixed(a0, a1, (way - l0) / (l1 - l0));
    const normal = new THREE.Vector2(sin(angle) / a, cos(angle) / b).normalize();
    const side = Math.sign(position.getX(i)) || 1;
    const off = position.getZ(i);
    position.setXYZ(i, side * (sin(angle) * a + normal.x * off), position.getY(i), zc + cos(angle) * b + normal.y * off);
  }
  return tidy(geometry, 0.6);
}

/** A long pill, raised by `lift` with a soft edge, with enough steps along it to bend. Shows its picture across its height. */
function longPill(half, radius, lift, edge = 0.0009) {
  const columns = [];
  for (let i = 0; i <= 7; i++) columns.push([-half + radius - cos((i / 7) * (PI / 2)) * radius, sin((i / 7) * (PI / 2))]);
  for (let i = 1; i < 40; i++) columns.push([mixed(-half + radius, half - radius, i / 40), 1]);
  for (let i = 7; i >= 0; i--) columns.push([half - radius + cos((i / 7) * (PI / 2)) * radius, sin((i / 7) * (PI / 2))]);
  const rows = [[-1, 0], [-1 + edge / radius, lift], [-0.35, lift], [0.35, lift], [1 - edge / radius, lift], [1, 0]];
  const [positions, uvs, index] = [[], [], []];
  columns.forEach(([x, open], c) => rows.forEach(([v, z], r) => {
    positions.push(x, v * open * radius, z * Math.min(1, open * 3));
    uvs.push(0.5, 0.5 + (v * open) / 2);
    if (c === 0 || r === 0) return;
    const at = (cc, rr) => cc * rows.length + rr;
    index.push(at(c - 1, r - 1), at(c, r - 1), at(c, r), at(c - 1, r - 1), at(c, r), at(c - 1, r));
  }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

function base({ add }, mat) {
  const foot = [[0.021, 0], [0.012, 0.003], [0.0045, 0.0078], [0.0022, 0.0108]].map(([d, y]) => baseLoop(BASE, d, y));
  add(skin(foot, { floor: true }), mat.white);
  add(skin([baseLoop(BASE, 0.0035, 0.0104), baseLoop(BASE, 0.0035, 0.0125)]), mat.gap);

  const rim = baseLoop(BASE, 0.0048, 0.0462);
  const ridge = baseLoop(PIT, -0.006, 0.0552);
  const between = (t, up) => rim.map((point, i) => point.map((value, k) => mixed(value, ridge[i][k], t) + (k === 1 ? up : 0)));
  add(skin([
    baseLoop(BASE, 0.0016, 0.0112), baseLoop(BASE, 0, 0.0118), baseLoop(BASE, 0, 0.0405), baseLoop(BASE, 0.0006, 0.043), baseLoop(BASE, 0.0022, 0.0451),
    rim, between(0.35, 0.0011), between(0.7, 0.0011), ridge, baseLoop(PIT, -0.0016, 0.0555), baseLoop(PIT, 0.0005, 0.0541), baseLoop(PIT, 0.0042, 0.0465), baseLoop(PIT, 0.0078, 0.0418), baseLoop(PIT, 0.0125, 0.0402),
  ], { roof: true, crease: 0.7 }), mat.white, { name: 'base' });

  // The light strip lies in a silver frame around the front.
  add(place(aroundFront(longPill(0.1755, 0.0124, 0.0011)), { at: [0, STRIP_Y, 0] }), mat.silver);
  const strip = add(place(aroundFront(place(longPill(0.17, 0.0056, 0.0008), { at: [0, 0, 0.0009] })), { at: [0, STRIP_Y, 0] }), mat.strip, { name: 'light strip' });

  // The sockets at the back, as drawn in the course: network, three USB, HDMI, and the power switch and inlet.
  const back = BASE.zb;
  const turn = [0, PI, 0];
  add(box(0.017, 0.014, 0.003, 0.001, 1), mat.silver, { at: [0.084, 0.0265, back], turn });
  add(box(0.012, 0.009, 0.001, 0.0004, 1), mat.gap, { at: [0.084, 0.0265, back - 0.0013], turn });
  for (const x of [0.063, 0.0465, 0.03]) {
    add(box(0.008, 0.0165, 0.003, 0.0008, 1), mat.silver, { at: [x, 0.0265, back], turn });
    add(box(0.0042, 0.0125, 0.001, 0.0004, 1), mat.plug, { at: [x, 0.0265, back - 0.0013], turn });
  }
  add(box(0.0165, 0.007, 0.003, 0.0012, 1), mat.silver, { at: [0.008, 0.0265, back], turn });
  add(box(0.0135, 0.0045, 0.001, 0.0004, 1), mat.gap, { at: [0.008, 0.0265, back - 0.0013], turn });
  add(box(0.05, 0.025, 0.004, 0.0014, 2), mat.black, { at: [-0.068, 0.0262, back], turn });
  add(box(0.0135, 0.018, 0.0036, 0.0012, 1), mat.trim, { at: [-0.0555, 0.0262, back - 0.0012], turn: [0.09, PI, 0] });
  add(box(0.024, 0.0175, 0.0012, 0.0005, 1), mat.gap, { at: [-0.0785, 0.0262, back - 0.0018], turn });
  for (const [x, y] of [[-0.0785, 0.0305], [-0.0725, 0.0225], [-0.0845, 0.0225]]) add(box(0.0018, 0.0052, 0.004, 0.0003, 1), mat.steel, { at: [x, y, back - 0.0026] });
  return strip;
}

// --- The handheld unit ---------------------------------------------------------------------------------

const TILT = 34 * degrees; // the nose points down by this much, and the grip leans by as much

function handheld({ add, group }, mat) {
  const unit = group({ at: HANDHELD });

  add(turned([[0, 0], [0.0505, 0], [0.052, 0.0012], [0.0525, 0.0035], [0.0525, 0.0094], [0.0515, 0.0104]], { segments: 56 }), mat.stand, { parent: unit });
  add(cylinder(0.0496, 0.004, { segments: 40, chamfer: 0.0002 }), mat.neck, { at: [0, 0.0115, 0], parent: unit });
  add(turned([[0.0515, 0.0124], [0.0525, 0.0134], [0.0525, 0.0188], [0.0508, 0.0208], [0.0215, 0.0362], [0.0205, 0.0372], [0, 0.0374]], { segments: 56 }), mat.stand, { parent: unit });

  // The cradle, drawn from the side: x is the way the nose points. Its back edge runs just in front of the button panel.
  const side = { turn: [0, -PI / 2, 0], parent: unit };
  const arm = outline([[0.0055, 0.0372], [0.0055, 0.0685], [0.0505, 0.135], [0.0505, 0.163], [0.043, 0.176], [-0.0055, 0.104], [-0.0055, 0.0372]], 0.006);
  add(plate(arm, 0.0362, { bevel: 0.0022, steps: 3, curve: 6 }), mat.stand, side);
  add(plate(roundRect(0.0408, 0.0185, 0.007), 0.005, { bevel: 0.0014, steps: 2, curve: 5 }), mat.stand, { at: [0, 0.0377, 0], turn: [PI / 2, 0, 0], parent: unit });
  const along = new THREE.Vector2(0.0505 - 0.0055, 0.135 - 0.0685);
  const lean = Math.atan2(along.x, along.y);
  for (const t of [0.17, 0.77]) for (const x of [-0.0096, 0.0096]) {
    add(dimple(0.0044), mat.stand, { at: [x, 0.0685 + along.y * t - sin(lean) * 0.0004, 0.0055 + along.x * t + cos(lean) * 0.0004], turn: [lean, 0, 0], parent: unit });
  }

  // The handpiece. Here z is the way the nose points and the grip goes straight down.
  const piece = group({ at: [0, 0.215, 0.0165], turn: [TILT, 0, 0], parent: unit });
  const forward = { turn: [PI / 2, 0, 0], parent: piece };
  const barrel = loft([
    { y: 0, w: 0.045, d: 0.048, r: 0.018 }, { y: 0.0012, w: 0.0485, d: 0.0515, r: 0.0195 }, { y: 0.0045, w: 0.0512, d: 0.0542, r: 0.0205 }, { y: 0.01, w: 0.052, d: 0.055, r: 0.021 },
    { y: 0.046, w: 0.052, d: 0.055, r: 0.021 }, { y: 0.056, w: 0.0506, d: 0.0526, r: 0.0215 }, { y: 0.0655, w: 0.0512, d: 0.0526, r: 0.0225 }, { y: 0.067, w: 0.0502, d: 0.0514, r: 0.0225, hard: true }, { y: 0.067, w: 0.046, d: 0.047, r: 0.0215 },
  ], { corner: 8, side: 3 });
  add(barrel, mat.white, { ...forward, name: 'handheld' });
  add(loft([{ y: 0.034, w: 0.0523, d: 0.0553, r: 0.0211 }, { y: 0.0344, w: 0.0523, d: 0.0553, r: 0.0211 }], { corner: 8, side: 2, open: true }), mat.silver, forward);

  add(turned([[0.024, 0.063], [0.024, 0.0762], [0.0232, 0.0776], [0.0136, 0.0938], [0.0136, 0.0946], [0.0122, 0.0949], [0.0126, 0.0956], [0.0126, 0.0978], [0.0118, 0.0988], [0.0098, 0.0988], [0.0092, 0.0978]], { segments: 48 }), mat.cone, forward);
  add(turned([[0.0092, 0.0978], [0.0088, 0.087]], { segments: 32 }), mat.gap, forward);
  add(new THREE.CircleGeometry(0.0092, 24), mat.glass, { at: [0, 0, 0.0885], parent: piece });
  add(new THREE.RingGeometry(0.0042, 0.0052, 24), mat.trim, { at: [0, 0, 0.0887], parent: piece });

  // At the other end a cap with two metal pins.
  add(loft([{ y: -0.0058, w: 0.036, d: 0.038, r: 0.0165 }, { y: -0.0042, w: 0.0405, d: 0.0425, r: 0.018 }, { y: 0.001, w: 0.0425, d: 0.0445, r: 0.018 }], { corner: 7, side: 2 }), mat.cone, forward);
  add(loft([{ y: -0.0165, w: 0.03, d: 0.0125, r: 0.0062 }, { y: -0.0155, w: 0.0325, d: 0.015, r: 0.0074 }, { y: -0.005, w: 0.0335, d: 0.016, r: 0.0079 }], { corner: 7, side: 2 }), mat.cone, forward);
  for (const x of [-0.0095, 0.0095]) add(turned([[0, -0.0205], [0.0014, -0.02], [0.002, -0.0188], [0.002, -0.0155]], { segments: 14 }), mat.steel, { ...forward, at: [x, 0, 0] });

  // The plain badge on the barrel, on the side of the chamber.
  const badge = add(plate(roundRect(0.037, 0.0145, 0.0072), 0.004, { bevel: 0.0012, steps: 2 }), mat.cone, { at: [0.0262, 0, 0.0335], turn: [0, PI / 2, 0], parent: piece });

  const grip = group({ at: [0, 0, 0.035], parent: piece });
  add(loft([{ y: -0.1335, w: 0.031, d: 0.034, r: 0.0145 }, { y: -0.132, w: 0.032, d: 0.035, r: 0.015 }, { y: -0.08, w: 0.031, d: 0.0338, r: 0.0147 }, { y: -0.03, w: 0.0302, d: 0.0325, r: 0.0143 }, { y: -0.015, w: 0.0302, d: 0.0325, r: 0.0143 }], { corner: 7, side: 2 }), mat.white, { parent: grip });
  add(loft([{ y: -0.1565, w: 0.021, d: 0.0235, r: 0.01 }, { y: -0.1545, w: 0.0275, d: 0.0305, r: 0.013 }, { y: -0.1505, w: 0.0312, d: 0.0342, r: 0.0146 }, { y: -0.1332, w: 0.0318, d: 0.0348, r: 0.0149 }], { corner: 7, side: 2 }), mat.cone, { parent: grip });
  add(turned([[0, -0.1685], [0.008, -0.1685], [0.0088, -0.1675], [0.0088, -0.1555]], { segments: 24 }), mat.cone, { parent: grip });
  add(turned([[0, -0.181], [0.0032, -0.181], [0.0046, -0.1795], [0.005, -0.1675]], { segments: 18 }), mat.stand, { parent: grip });
  add(box(0.0003, 0.1, 0.0005, 0.0001, 1), mat.silver, { at: [0.0158, -0.082, 0], parent: grip });

  // The button panel: take a picture, change the light, and a small blue light.
  const panel = group({ at: [0.0152, -0.0735, 0], turn: [0, PI / 2, 0], parent: grip });
  add(plate(roundRect(0.0178, 0.066, 0.0089), 0.0038, { bevel: 0.001, steps: 2 }), mat.cone, { parent: panel });
  for (const [y, r, icon] of [[0.0228, 0.0072, 0], [0.0052, 0.0064, 1]]) {
    add(turned([[0, 0.0032], [r - 0.0008, 0.0032], [r, 0.0026], [r, 0]].reverse(), { segments: 28 }), mat.white, { at: [0, y, 0], turn: [PI / 2, 0, 0], parent: panel });
    const face = sheet(r * 1.75, r * 1.75);
    face.attributes.uv.array.forEach((value, i, uv) => { if (i % 2 === 0) uv[i] = (value + icon) / 2; });
    add(face, mat.icons, { at: [0, y, 0.0034], parent: panel });
  }
  add(turned([[0, 0.0032], [0.0013, 0.0028], [0.0019, 0.0019]].reverse(), { segments: 14 }), mat.blue, { at: [0, -0.0205, 0], turn: [PI / 2, 0, 0], parent: panel });

  // The slide switch on the back of the grip.
  add(box(0.0075, 0.0185, 0.0016, 0.0007, 2), mat.trim, { at: [0, -0.0585, -0.0163], parent: grip });
  add(box(0.0058, 0.0085, 0.0045, 0.0018, 2), mat.plug, { at: [0, -0.0555, -0.0172], parent: grip });

  return { badge, cable: grip.localToWorld(new THREE.Vector3(0, -0.1805, 0)) };
}

// --- The display ---------------------------------------------------------------------------------------

function displayUnit({ add, group }, mat) {
  const unit = group({ at: DISPLAY, turn: [0, -7 * degrees, 0] });
  unit.scale.setScalar(DIAGONAL / 18.5);
  unit.updateWorldMatrix(true, false);

  // The foot: a flat slab that rises to a level top around the pillar.
  const foot = [
    { y: 0, w: 0.287, d: 0.209, r: 0.012 }, { y: 0.0018, w: 0.291, d: 0.213, r: 0.014 }, { y: 0.0142, w: 0.291, d: 0.213, r: 0.014 }, { y: 0.0162, w: 0.2895, d: 0.2115, r: 0.0135 }, { y: 0.0172, w: 0.286, d: 0.208, r: 0.012, hard: true },
    { y: 0.0312, w: 0.168, d: 0.076, r: 0.006, z: -0.042 }, { y: 0.0318, w: 0.16, d: 0.07, r: 0.005, z: -0.043 },
  ];
  add(loft(foot.map((row) => ({ ...row, z: -0.0215 + (row.z ?? 0) })), { corner: 5, side: 4 }), mat.stand, { parent: unit });

  // The pillar has bevelled sides. It rises behind the panel to the plate that holds it.
  const pillar = outline([[-0.029, 0.017], [0.029, 0.017], [0.043, 0.0045], [0.043, -0.0045], [0.029, -0.017], [-0.029, -0.017], [-0.043, -0.0045], [-0.043, 0.0045]], 0.0012);
  const [low, high, pillarZ] = [0.031, 0.357, -0.0365];
  add(plate(pillar, high - low, { bevel: 0.003, steps: 2, curve: 2 }), mat.stand, { at: [0, (low + high) / 2, pillarZ], turn: [-PI / 2, 0, 0], parent: unit });
  add(box(0.0885, 0.0016, 0.0365, 0.0006, 1), mat.stand, { at: [0, 0.0318, pillarZ], parent: unit });

  // The panel leans back a little. y is measured from its middle.
  const head = group({ at: [0, 0.2955, 0.0315], turn: [-2.5 * degrees, 0, 0], parent: unit });
  const casing = [
    { y: 0, w: 0.266, d: 0.46, r: 0.019 }, { y: 0.0008, w: 0.27, d: 0.464, r: 0.021 }, { y: 0.0022, w: 0.272, d: 0.466, r: 0.022 }, { y: 0.0125, w: 0.272, d: 0.466, r: 0.022 },
    { y: 0.0155, w: 0.2705, d: 0.4635, r: 0.022, z: -0.0005 }, { y: 0.0275, w: 0.254, d: 0.432, r: 0.02, z: -0.008 }, { y: 0.0295, w: 0.248, d: 0.425, r: 0.018, z: -0.008 },
  ];
  add(loft(casing, { corner: 7, side: 4 }), mat.white, { at: [0, 0, -0.004], turn: [-PI / 2, 0, 0], parent: head, name: 'display' });
  add(box(0.126, 0.126, 0.014, 0.004, 2), mat.stand, { at: [0, -0.008, -0.0385], parent: head });

  const middle = 0.008; // the glass stops short of the white edge at the bottom
  add(plate(roundRect(0.2728, 0.4508, 0.0205), 0.0024, { bevel: 0.0008, steps: 1, curve: 10 }), mat.steel, { at: [0, middle, -0.0024], parent: head });
  add(plate(roundRect(0.2716, 0.4496, 0.02), 0.006, { bevel: 0.0012, steps: 2, curve: 10 }), mat.bezel, { at: [0, middle, 0], parent: head });
  const screen = add(sheet(...PICTURE, 8, 8), mat.screen, { at: [0, middle + 0.0005, 0.0032], parent: head, name: 'screen' });
  add(new THREE.CircleGeometry(0.0019, 16), mat.lens, { at: [0, middle + 0.2148, 0.0032], parent: head });

  // At the back: the recess for the plugs, and a speaker with a screw on either side.
  const back = -0.0336;
  const recess = (d, Type) => outline([[-0.078 + d, -0.2145 + d], [0.078 - d, -0.2145 + d], [0.07 - d, -0.146 - d], [-0.07 + d, -0.146 - d]], 0.003, Type);
  add(new THREE.ShapeGeometry(recess(0.0006)), mat.silver, { at: [0, 0, back], turn: [0, PI, 0], parent: head });
  add(plate(ring(recess(0), recess(0.0022, THREE.Path)), 0.002, { bevel: 0.0005, steps: 1 }), mat.stand, { at: [0, 0, back], turn: [0, PI, 0], parent: head });
  for (const sx of [1, -1]) {
    for (let row = 0; row < 6; row++) for (let slot = 0; slot < 4; slot++) {
      const x = sx * (0.1005 + (slot - 1.5) * 0.0042);
      add(sheet(0.0015, 0.0042), mat.gap, { at: [x, -0.1795 + (2.5 - row) * 0.0062 + (slot % 2) * 0.0024, back - 0.0001], turn: [0, PI, 0], parent: head });
    }
    add(new THREE.CircleGeometry(0.0028, 14), mat.gap, { at: [sx * 0.0845, -0.182, back - 0.0001], turn: [0, PI, 0], parent: head });
  }
  add(cylinder(0.0052, 0.016, { segments: 16 }), mat.cable, { at: [0.0585, -0.192, back - 0.004], turn: [PI / 2, 0, 0], parent: head });
  return { screen, cable: head.localToWorld(new THREE.Vector3(0.0585, -0.192, back - 0.011)) };
}

/** Two short cables behind the units: the handheld one goes to a USB socket, the display one to HDMI. */
function cables({ add }, mat, fromHand, fromDisplay) {
  const back = BASE.zb;
  const hand = fromHand.toArray();
  add(box(0.0085, 0.0155, 0.021, 0.002, 2), mat.stand, { at: [0.03, 0.0265, back - 0.0115] });
  add(tube([
    hand, [hand[0] + 0.0003, hand[1] - 0.0165, hand[2] - 0.0115], [hand[0] + 0.004, 0.0055, hand[2] - 0.036], [-0.243, 0.0028, -0.245], [-0.19, 0.0028, -0.315], [-0.11, 0.0028, -0.345],
    [-0.03, 0.0028, -0.349], [0.014, 0.0065, -0.3505], [0.0285, 0.0195, -0.3475], [0.03, 0.0262, -0.3405], [0.03, 0.0265, back - 0.02],
  ], 0.0025, { segments: 72, radial: 8 }), mat.stand);

  add(box(0.0155, 0.0075, 0.022, 0.0018, 2), mat.cable, { at: [0.008, 0.0265, back - 0.012] });
  const end = fromDisplay.toArray();
  add(tube([
    [0.008, 0.0265, back - 0.021], [0.011, 0.0262, -0.3475], [0.035, 0.019, -0.368], [0.085, 0.0045, -0.366], [0.17, 0.0032, -0.322], [0.262, 0.0032, -0.238], [0.338, 0.0035, -0.2],
    [0.398, 0.018, -0.187], [end[0] + 0.008, 0.062, end[2] - 0.052], [end[0] + 0.004, end[1] - 0.006, end[2] - 0.022], end,
  ], 0.0029, { segments: 84, radial: 8 }), mat.cable);
}

// --- All together --------------------------------------------------------------------------------------

export async function build() {
  const m = machine('k76-ai-skin-analyzer');
  const mat = await materials();

  frontRing(m, mat);
  shellAndBack(m, mat);
  column(m, mat);
  sideBand(m, mat);
  inside(m, mat);
  base(m, mat);
  const { badge, cable: handCable } = handheld(m, mat);
  const { screen, cable: displayCable } = displayUnit(m, mat);
  cables(m, mat, handCable, displayCable);

  const onRim = 45 * degrees;
  return {
    ...m,
    spots: {
      // The display hides the right half of the chamber in the pose on the site, so this one is on the left.
      chamber: [-cos(onRim) * (MOUTH.r + 0.012), MIDDLE + MOUTH.s + sin(onRim) * (MOUTH.r + 0.012), 0.0012],
      camera: [0, MIDDLE, PLATE + 0.0195 - 0.0005],
      screen: screen.localToWorld(new THREE.Vector3(0, 0.06, 0)).toArray(),
      handheld: badge.localToWorld(new THREE.Vector3(0, 0, 0.002)).toArray(),
      light: [0, STRIP_Y, BASE.zc + BASE.b + 0.0017],
    },
  };
}
