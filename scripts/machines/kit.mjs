/**
 * Building blocks for the machines in this folder. Everything is in metres: x to the right, y up from the
 * floor, z to the front. Each machine is modelled by eye from the photos CKBS supplied.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// --- What GLTFExporter expects from a browser --------------------------------------------------------

globalThis.FileReader ??= class {
  async #read(blob, convert) {
    this.result = convert(await blob.arrayBuffer());
    this.onloadend();
  }
  readAsArrayBuffer(blob) {
    void this.#read(blob, (buffer) => buffer);
  }
  readAsDataURL(blob) {
    const type = blob.type || 'application/octet-stream';
    void this.#read(blob, (buffer) => `data:${type};base64,${Buffer.from(buffer).toString('base64')}`);
  }
};
globalThis.ImageData ??= class {
  constructor(data, width, height) {
    Object.assign(this, { data, width, height });
  }
};
globalThis.OffscreenCanvas ??= class {
  constructor(width, height) {
    Object.assign(this, { width, height });
  }
  getContext() {
    return { translate() {}, scale() {}, putImageData: (image) => (this.image = image) };
  }
  async convertToBlob() {
    const { data, width, height } = this.image;
    const png = await sharp(Buffer.from(data), { raw: { width, height, channels: 4 } }).png().toBuffer();
    return new Blob([png], { type: 'image/png' });
  }
};

// --- Materials ---------------------------------------------------------------------------------------

/** Moulded or painted casing. `coat` adds a lacquer shine on top. */
export const shell = (color, { roughness = 0.42, coat = 0.4, coatRoughness = 0.25, metalness = 0, ...rest } = {}) =>
  coat > 0
    ? new THREE.MeshPhysicalMaterial({ color, roughness, metalness, clearcoat: coat, clearcoatRoughness: coatRoughness, ...rest })
    : new THREE.MeshStandardMaterial({ color, roughness, metalness, ...rest });

/** Rubber, dull plastic, painted steel. */
export const matte = (color, roughness = 0.62, rest = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...rest });

/** Bare metal: aluminium, chrome, gold. */
export const metal = (color = '#c9ced4', roughness = 0.28, rest = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.95, ...rest });

/** Something that is lit from inside, such as a light strip. */
export const light = (color, strength = 1, base = '#05070a') =>
  new THREE.MeshStandardMaterial({ color: base, roughness: 0.3, emissive: color, emissiveIntensity: strength });

/** Clear or tinted plastic and glass. Cheap: it does not bend the light. */
export const clear = (color = '#e4f0fb', opacity = 0.28, rest = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.08, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, ...rest });

// --- Pictures ----------------------------------------------------------------------------------------

/**
 * Draws SVG elements into a texture, `width` by `height` pixels, with 0,0 at the top left. Windows fonts
 * such as Arial, Segoe UI, Times New Roman and Bahnschrift work.
 */
export async function paint(svg, width, height = width) {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${svg}</svg>`;
  return toTexture(sharp(Buffer.from(source), { unlimited: true }), width, height);
}

/** A picture file as a texture, or the part of it in `crop` ({ left, top, width, height } in its pixels). */
export async function picture(file, width, height, crop) {
  const image = sharp(file);
  return toTexture(crop ? image.extract(crop) : image, width, height);
}

async function toTexture(image, width, height) {
  // glTF and three.js count picture rows from opposite ends.
  const data = await image.resize(width, height, { fit: 'fill' }).ensureAlpha().flip().raw().toBuffer();
  const texture = new THREE.DataTexture(new Uint8Array(data), width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** A lit display. Put it on a flat shape and call that part "screen", so the front is recognised. */
export const display = (texture, strength = 1) =>
  new THREE.MeshStandardMaterial({
    color: '#05070a',
    roughness: 0.16,
    emissive: '#ffffff',
    emissiveMap: texture,
    emissiveIntensity: strength,
  });

/** One flat ink colour in the shape of the drawing: lettering, logos, fine lines. Lay it on with `drape`. */
export async function ink(svg, width, height, color, rest = {}) {
  const map = await paint(svg, width, height);
  // Only the transparency counts. White everywhere keeps the edges clean when the picture is scaled.
  for (let i = 0; i < map.image.data.length; i++) if (i % 4 !== 3) map.image.data[i] = 255;
  return new THREE.MeshStandardMaterial({ color, map, transparent: true, roughness: 0.5, ...rest });
}

// --- Shapes ------------------------------------------------------------------------------------------

/** A box with round edges, centred. 972 triangles at 4 steps, 108 at 1. */
export const box = (width, height, depth, radius = 0.005, steps = 2) =>
  new RoundedBoxGeometry(width, height, depth, steps, Math.min(radius, width / 2, height / 2, depth / 2));

/** A flat rectangle facing +z, centred, with the whole picture on it. More steps let `drape` bend it. */
export const sheet = (width, height, stepsX = 1, stepsY = 1) => new THREE.PlaneGeometry(width, height, stepsX, stepsY);

/** A rounded rectangle as a flat shape, centred. For `plate`, and as a hole in one. */
export function roundRect(width, height, radius, Type = THREE.Shape) {
  const [x, y, r] = [width / 2, height / 2, Math.min(radius, width / 2 - 1e-5, height / 2 - 1e-5)];
  const shape = new Type();
  shape.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

/** An outline from points [x, y], with each corner rounded by `radius` or by a third number in the point. */
export function outline(points, radius = 0, Type = THREE.Shape) {
  const shape = new Type();
  const at = (i) => points[(i + points.length) % points.length];
  points.forEach((corner, i) => {
    const r = corner[2] ?? radius;
    const point = new THREE.Vector2(corner[0], corner[1]);
    const towards = (other) => {
      const way = new THREE.Vector2(other[0], other[1]).sub(point);
      const length = way.length();
      return point.clone().addScaledVector(way.divideScalar(length), Math.min(r, length / 2));
    };
    const [from, to] = [towards(at(i - 1)), towards(at(i + 1))];
    if (i === 0) shape.moveTo(from.x, from.y);
    else shape.lineTo(from.x, from.y);
    if (r > 0) shape.quadraticCurveTo(point.x, point.y, to.x, to.y);
  });
  shape.closePath();
  return shape;
}

/**
 * A shape given thickness along z, with its middle at z = 0 and rounded edges. `bevel` stays inside the
 * outline. Use it for panels, brackets and, turned a quarter, for bodies drawn from the side.
 */
export function plate(shape, depth, { bevel = 0, steps = 2, curve = 8 } = {}) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: steps,
    curveSegments: curve,
  });
  geometry.translate(0, 0, -depth / 2 + bevel);
  return smooth(geometry, 0.6);
}

/** Recomputes normals: edges sharper than `angle` radians stay hard, the rest looks round. */
export const smooth = (geometry, angle = 0.6) => toCreasedNormals(geometry, angle);

/**
 * The main tool for casings: a skin over rounded rectangles stacked upwards. Each section is
 * { y, w, d, r, x, z, bulge, hard }: full width and depth, corner radius, the offset of its middle, how
 * far the front and back swell out in the middle, and `hard` for a sharp edge there. `rf` and `rb` set
 * the front and back corners apart. The ends are closed unless `open` is set.
 */
export function loft(sections, { corner = 6, side = 6, open = false } = {}) {
  const ring = ({ y, w, d, r = 0.02, rf = r, rb = r, x = 0, z = 0, bulge = 0 }) => {
    const points = [];
    const corners = [
      [1, 1, rf, 0],
      [-1, 1, rf, 1],
      [-1, -1, rb, 2],
      [1, -1, rb, 3],
    ];
    corners.forEach(([sx, sz, radius, quarter], c) => {
      const limit = Math.min(radius, w / 2, d / 2);
      const centre = [sx * (w / 2 - limit), sz * (d / 2 - limit)];
      for (let i = 0; i <= corner; i++) {
        const angle = (quarter + i / corner) * (Math.PI / 2);
        points.push([centre[0] + Math.cos(angle) * limit, centre[1] + Math.sin(angle) * limit]);
      }
      const [nx, nz, nr] = corners[(c + 1) % 4];
      const next = Math.min(nr, w / 2, d / 2);
      const nextAngle = ((quarter + 1) % 4) * (Math.PI / 2);
      const start = points.at(-1);
      const end = [nx * (w / 2 - next) + Math.cos(nextAngle) * next, nz * (d / 2 - next) + Math.sin(nextAngle) * next];
      for (let i = 1; i < side; i++) {
        points.push([start[0] + ((end[0] - start[0]) * i) / side, start[1] + ((end[1] - start[1]) * i) / side]);
      }
    });
    return points.map(([px, pz]) => {
      const swell = bulge * Math.max(0, 1 - ((2 * px) / w) ** 2) * Math.sign(pz) * Math.min(1, Math.abs(pz) / (d / 4));
      return [px + x, y, pz + z + swell];
    });
  };

  const positions = [];
  const index = [];
  const rows = [];
  for (const section of sections) {
    const points = ring(section);
    const add = () => {
      const first = positions.length / 3;
      for (const point of points) positions.push(...point);
      return first;
    };
    const below = add();
    rows.push({ below, above: section.hard ? add() : below, points, section });
  }
  const around = rows[0].points.length;
  for (let s = 0; s + 1 < rows.length; s++) {
    for (let i = 0; i < around; i++) {
      const j = (i + 1) % around;
      const [a, b, c, d] = [rows[s].above + i, rows[s].above + j, rows[s + 1].below + i, rows[s + 1].below + j];
      index.push(a, c, b, b, c, d);
    }
  }
  if (!open) {
    for (const [row, up] of [[rows[0], false], [rows.at(-1), true]]) {
      const middle = positions.length / 3;
      const { x = 0, y, z = 0 } = row.section;
      positions.push(x, y, z);
      const first = middle + 1;
      for (const point of row.points) positions.push(...point);
      for (let i = 0; i < around; i++) {
        const j = (i + 1) % around;
        if (up) index.push(middle, first + j, first + i);
        else index.push(middle, first + i, first + j);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Turned on a lathe around y, from points [radius, y] listed upwards. Bends over `crease` radians stay sharp. */
export function turned(points, { segments = 24, crease = 0.5 } = {}) {
  const geometry = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-5), y)), segments);
  return smooth(geometry, crease);
}

/** A cylinder along y, centred, with a small chamfer so its edges catch the light. */
export function cylinder(radius, height, { segments = 24, chamfer = Math.min(radius, height) * 0.08, top = radius } = {}) {
  const h = height / 2;
  return turned(
    [[0, -h], [radius - chamfer, -h], [radius, -h + chamfer], [top, h - chamfer], [top - chamfer, h], [0, h]],
    { segments },
  );
}

const vectors = (points) => points.map((point) => new THREE.Vector3(...point));

/** A round bar, cable or hose through the points. `tension` 0.5 is a normal bend. */
export function tube(points, radius, { segments = points.length * 8, radial = 10, tension = 0.5 } = {}) {
  return ribbed(points, () => radius, { segments, radial, tension });
}

/** A corrugated hose through the points, with `ribs` rings. */
export function hose(points, radius, { ribs = 60, depth = radius * 0.12, radial = 10, tension = 0.5 } = {}) {
  return ribbed(points, (t) => radius - depth * (0.5 + 0.5 * Math.cos(t * ribs * Math.PI * 2)), {
    segments: ribs * 3,
    radial,
    tension,
  });
}

/** A tube whose radius changes along its length: `radiusAt` gets 0 at the start and 1 at the end. */
export function ribbed(points, radiusAt, { segments = 60, radial = 10, tension = 0.5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(vectors(points), false, 'catmullrom', tension);
  const { normals, binormals } = curve.computeFrenetFrames(segments, false);
  const positions = [];
  const index = [];
  const centre = new THREE.Vector3();
  const point = new THREE.Vector3();
  for (let s = 0; s <= segments; s++) {
    curve.getPointAt(s / segments, centre);
    const radius = radiusAt(s / segments);
    for (let i = 0; i < radial; i++) {
      const angle = (i / radial) * Math.PI * 2;
      point.copy(centre).addScaledVector(normals[s], Math.cos(angle) * radius).addScaledVector(binormals[s], Math.sin(angle) * radius);
      positions.push(point.x, point.y, point.z);
      if (s === segments) continue;
      const [a, b] = [s * radial + i, s * radial + ((i + 1) % radial)];
      index.push(a, b, a + radial, b, b + radial, a + radial);
    }
  }
  for (const [s, flip] of [[0, true], [segments, false]]) {
    const middle = positions.length / 3;
    curve.getPointAt(s / segments, centre);
    positions.push(centre.x, centre.y, centre.z);
    for (let i = 0; i < radial; i++) {
      const [a, b] = [s * radial + i, s * radial + ((i + 1) % radial)];
      index.push(middle, flip ? b : a, flip ? a : b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Lays a flat shape onto the surface of `target` like a sticker: every point travels along `direction`
 * until it meets the surface and stops `lift` above it. Place the shape in front of the surface first,
 * with `at` and `turn`, and give it enough steps to follow the curve. Points that miss the surface keep
 * the distance of the nearest one that hit.
 */
export function drape(geometry, target, { direction = [0, 0, -1], lift = 0.0008, at = [0, 0, 0], turn = [0, 0, 0] } = {}) {
  const shape = place(geometry.clone(), { at, turn });
  const mesh = target.isMesh ? target : new THREE.Mesh(target, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  mesh.updateWorldMatrix(true, false);
  const way = new THREE.Vector3(...direction).normalize();
  const ray = new THREE.Raycaster();
  const position = shape.attributes.position;
  const point = new THREE.Vector3();
  const travelled = [];
  for (let i = 0; i < position.count; i++) {
    ray.set(point.fromBufferAttribute(position, i), way);
    travelled.push(ray.intersectObject(mesh, false)[0]?.distance ?? null);
  }
  const hits = travelled.map((distance, i) => ({ distance, i })).filter(({ distance }) => distance !== null);
  if (hits.length === 0) throw new Error('drape: the shape never meets the surface. Check `at` and `direction`.');
  travelled.forEach((distance, i) => {
    point.fromBufferAttribute(position, i);
    if (distance === null) {
      const near = hits.reduce((best, hit) => {
        const gap = point.distanceToSquared(new THREE.Vector3().fromBufferAttribute(shape.attributes.position, hit.i));
        return gap < best.gap ? { gap, distance: hit.distance } : best;
      }, { gap: Infinity, distance: 0 });
      distance = near.distance;
    }
    travelled[i] = distance;
  });
  travelled.forEach((distance, i) => {
    point.fromBufferAttribute(position, i).addScaledVector(way, distance - lift);
    position.setXYZ(i, point.x, point.y, point.z);
  });
  shape.computeVertexNormals();
  return shape;
}

/** Moves a geometry: first scaled, then turned (radians, XYZ), then put at `at`. */
export function place(geometry, { at = [0, 0, 0], turn = [0, 0, 0], scale = 1 } = {}) {
  const size = typeof scale === 'number' ? [scale, scale, scale] : scale;
  geometry.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(...size),
    ),
  );
  // A mirrored shape would be inside out.
  if (size[0] * size[1] * size[2] < 0) flip(geometry);
  return geometry;
}

function flip(geometry) {
  const { index, attributes } = geometry;
  const order = index ? index.array : Uint32Array.from({ length: attributes.position.count }, (_, i) => i);
  for (let i = 0; i < order.length; i += 3) [order[i], order[i + 1]] = [order[i + 1], order[i]];
  if (index) index.needsUpdate = true;
  else geometry.setIndex([...order]);
}

// --- Putting a machine together ----------------------------------------------------------------------

/** Collects the parts of a machine. `add` returns the mesh, so later parts can be draped on it. */
export function machine(name) {
  const root = new THREE.Group();
  root.name = name;
  const add = (geometry, material, { at, turn, scale = 1, name: part = '', parent = root } = {}) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = part;
    if (at) mesh.position.set(...at);
    if (turn) mesh.rotation.set(...turn);
    if (typeof scale === 'number') mesh.scale.setScalar(scale);
    else mesh.scale.set(...scale);
    parent.add(mesh);
    mesh.updateWorldMatrix(true, false);
    return mesh;
  };
  /** A place to put parts together before the whole is moved or turned. */
  const group = ({ at, turn, parent = root } = {}) => {
    const holder = new THREE.Group();
    if (at) holder.position.set(...at);
    if (turn) holder.rotation.set(...turn);
    parent.add(holder);
    holder.updateWorldMatrix(true, false);
    return holder;
  };
  return { root, add, group };
}

/**
 * A swivel castor with two wheels, its stem at x = 0, z = 0 and its wheels on the floor. `yaw` is the
 * way it rolls: 0 trails to the back. About 1,400 triangles.
 */
export function castor(add, group, { at, yaw = 0, radius = 0.045, top = radius * 2.5, materials, brake = true }) {
  const { tyre, hub, hood } = materials;
  const parent = group({ at: [at[0], 0, at[1]], turn: [0, yaw, 0] });
  const trail = -radius * 0.55;
  const width = radius * 0.42;
  for (const sideways of [-1, 1]) {
    const wheel = turned(
      [[0, -width / 2], [radius * 0.82, -width / 2], [radius, -width * 0.28], [radius, width * 0.28], [radius * 0.82, width / 2], [0, width / 2]],
      { segments: 28 },
    );
    const placeWheel = { at: [sideways * radius * 0.46, radius, trail], turn: [0, 0, -sideways * (Math.PI / 2)], parent };
    add(wheel, tyre, placeWheel);
    add(turned([[0, width * 0.62], [radius * 0.5, width * 0.6], [radius * 0.7, width * 0.48]].reverse(), { segments: 24 }), hub, placeWheel);
  }
  const cover = new THREE.CylinderGeometry(radius * 1.06, radius * 1.06, radius * 0.4, 20, 1, false, 0, Math.PI);
  add(cover, hood, { at: [0, radius, trail], turn: [0, 0, Math.PI / 2], parent });
  add(box(radius * 0.5, radius * 0.9, radius * 0.9, radius * 0.15, 2), hood, { at: [0, radius * 1.75, trail * 0.35], parent });
  add(cylinder(radius * 0.22, top - radius * 1.9, { segments: 14 }), hub, { at: [0, (top + radius * 1.9) / 2, 0], parent });
  if (brake) add(box(radius * 0.62, radius * 0.16, radius * 0.7, radius * 0.07, 2), hood, { at: [0, radius * 1.25, trail - radius * 1.15], turn: [-0.35, 0, 0], parent });
  return parent;
}

// --- Saving ------------------------------------------------------------------------------------------

/**
 * Stands the machine on the floor, centres it the way the site does, joins what shares a material and
 * writes the raw GLB. `spots` are named points in the coordinates it was built in. They come back where
 * they are in the file, ready for the `hotspots` in src/content/equipment.ts.
 */
export async function exportMachine({ root }, file, spots = {}) {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root, true);
  const size = bounds.getSize(new THREE.Vector3());
  const middle = bounds.getCenter(new THREE.Vector3());
  const shift = new THREE.Vector3(-middle.x, -bounds.min.y, -middle.z);

  const sets = new Map();
  root.traverse((object) => {
    if (!object.isMesh) return;
    const { material } = object;
    const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld);
    if (object.matrixWorld.determinant() < 0) flip(geometry);
    geometry.translate(shift.x, shift.y, shift.z);
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const painted = material.map || material.emissiveMap;
    for (const attribute of Object.keys(geometry.attributes)) {
      if (attribute !== 'position' && attribute !== 'normal' && !(painted && attribute === 'uv')) geometry.deleteAttribute(attribute);
    }
    if (painted && !geometry.attributes.uv) throw new Error(`"${object.name}" has a picture but no place for it. Use sheet() for it.`);
    geometry.clearGroups();
    if (!geometry.index) geometry.setIndex([...Array(geometry.attributes.position.count).keys()]);
    const set = sets.get(material) ?? { name: '', parts: [] };
    set.name ||= object.name;
    set.parts.push(geometry);
    sets.set(material, set);
  });

  const scene = new THREE.Group();
  scene.name = root.name;
  let triangles = 0;
  for (const [material, { name, parts }] of sets) {
    const merged = mergeGeometries(parts);
    triangles += merged.index.count / 3;
    const mesh = new THREE.Mesh(merged, material);
    mesh.name = name || material.name || 'body';
    scene.add(mesh);
  }

  const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, Buffer.from(glb));

  const round = (value) => Number(value.toFixed(3));
  const places = Object.fromEntries(
    Object.entries(spots).map(([name, at]) => [name, new THREE.Vector3(...at).add(shift).toArray().map(round)]),
  );
  return { width: round(size.x), height: round(size.y), depth: round(size.z), triangles, materials: sets.size, spots: places };
}

export { THREE };
