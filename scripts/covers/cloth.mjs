/**
 * A small cloth simulator (XPBD). A sheet falls over a hidden volume at a coarse resolution, is
 * refined twice and settles again each time, so the big folds form fast and the fine ones follow.
 */

const GRAVITY = 9.81;
const DENSITY = 0.3; // kg per square metre, a heavy satin
const BENDING = 1.2e-4; // N m. Higher means wider, rounder folds
const GAP = 0.006; // distance kept from the volume and the floor
const LAYER = 0.8; // distance kept between layers, as a share of the triangle size, so they do not cross

const passes = [
  { rings: 28, seconds: 3, step: 1 / 1200, drag: 1.6 },
  { rings: 56, seconds: 1.5, step: 1 / 2000, drag: 4 },
  { rings: 112, seconds: 0.5, step: 1 / 3200, drag: 7 },
];

/** Same numbers on every run. */
function randomFrom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Six sectors of triangles around a centre point: ring k has 6k points, so every triangle in the
 * sheet has nearly the same size and folds have no preferred direction.
 */
export function createMesh(rings) {
  const first = (k) => (k === 0 ? 0 : 1 + 3 * k * (k - 1));
  const at = (k, s, j) => (k === 0 ? 0 : first(k) + ((((s * k + j) % (6 * k)) + 6 * k) % (6 * k)));
  const count = first(rings + 1);
  const triangles = [];
  const lines = []; // three points in a row, for bending
  for (let k = 1; k <= rings; k++) {
    for (let s = 0; s < 6; s++) {
      for (let j = 0; j < k; j++) {
        triangles.push(at(k - 1, s, j), at(k, s, j + 1), at(k, s, j));
        if (j < k - 1) triangles.push(at(k - 1, s, j), at(k - 1, s, j + 1), at(k, s, j + 1));
        lines.push(at(k, s, j - 1), at(k, s, j), at(k, s, j + 1));
        if (k === rings) continue;
        lines.push(at(k - 1, s, j), at(k, s, j), at(k + 1, s, j));
        if (j > 0) lines.push(at(k - 1, s, j - 1), at(k, s, j), at(k + 1, s, j + 1));
      }
    }
  }
  for (let s = 0; s < 3; s++) lines.push(at(1, s, 0), 0, at(1, s + 3, 0));

  const edges = [];
  const opposite = []; // the points across each edge, -1 on the rim
  const seen = new Map();
  for (let t = 0; t < triangles.length; t += 3) {
    for (let i = 0; i < 3; i++) {
      const a = triangles[t + i];
      const b = triangles[t + ((i + 1) % 3)];
      const c = triangles[t + ((i + 2) % 3)];
      const key = Math.min(a, b) * count + Math.max(a, b);
      const known = seen.get(key);
      if (known === undefined) {
        seen.set(key, edges.length / 2);
        edges.push(a, b);
        opposite.push(c, -1);
      } else {
        opposite[known * 2 + 1] = c;
      }
    }
  }
  return {
    rings,
    count,
    rim: first(rings),
    at,
    triangles: new Uint32Array(triangles),
    lines: new Uint32Array(lines),
    edges: new Uint32Array(edges),
    opposite: new Int32Array(opposite),
  };
}

/**
 * The sheet before it falls: a flat cap with a skirt that widens by `flare` (1 is a flat sheet, less
 * is a sewn cover). These positions are also the shape it wants to keep.
 */
function layOut(mesh, { cap, flare, reach, corner, turn }) {
  const positions = new Float32Array(mesh.count * 3);
  const fall = Math.sqrt(1 - flare * flare);
  for (let k = 1; k <= mesh.rings; k++) {
    for (let i = 0; i < 6 * k; i++) {
      const angle = (i / (6 * k)) * Math.PI * 2;
      const c = Math.abs(Math.cos(angle));
      const s = Math.abs(Math.sin(angle));
      const outline = 1 / ((c / reach[0]) ** corner + (s / reach[1]) ** corner) ** (1 / corner);
      const along = (k / mesh.rings) * outline;
      const out = Math.min(along, cap) + Math.max(along - cap, 0) * flare;
      const v = (mesh.at(k, 0, 0) + i) * 3;
      positions[v] = Math.cos(angle + turn) * out;
      positions[v + 1] = -Math.max(along - cap, 0) * fall;
      positions[v + 2] = Math.sin(angle + turn) * out;
    }
  }
  return positions;
}

/**
 * Where the fall starts: above the volume, pushed together from side to side into loose waves, so
 * folds run over the top and down the front instead of leaving a flat panel there.
 */
function gather(rest, { gathered, wave }, height, random) {
  const x = rest.slice();
  const swell = (wave / Math.PI) * Math.sqrt(gathered);
  const [p, q, s] = [random() * 6.3, random() * 6.3, random() * 6.3];
  for (let i = 0; i < x.length; i += 3) {
    const phase = (x[i] / wave) * Math.PI * 2 + 1.1 * Math.sin(x[i] * 4.3 + p) + 0.9 * Math.sin(x[i + 2] * 2.6 + q);
    x[i] = x[i] * (1 - gathered) + (random() - 0.5) * 0.006;
    x[i + 1] += height + swell * (0.7 + 0.3 * Math.sin(x[i] * 5.7 + s)) * Math.sin(phase);
    x[i + 2] += (random() - 0.5) * 0.006;
  }
  return x;
}

/** Loop subdivision: twice the rings, and folds that stay round. */
function refine(mesh, positions, finer) {
  const sums = new Float32Array(mesh.count * 4);
  const rimSums = new Float32Array(mesh.count * 3);
  const out = new Float32Array(finer.count * 3);
  for (let e = 0; e < mesh.edges.length; e += 2) {
    const a = mesh.edges[e];
    const b = mesh.edges[e + 1];
    for (let i = 0; i < 3; i++) {
      sums[a * 4 + i] += positions[b * 3 + i];
      sums[b * 4 + i] += positions[a * 3 + i];
      if (mesh.opposite[e + 1] >= 0) continue;
      rimSums[a * 3 + i] += positions[b * 3 + i];
      rimSums[b * 3 + i] += positions[a * 3 + i];
    }
    sums[a * 4 + 3]++;
    sums[b * 4 + 3]++;
  }
  // Which coarse point sits at a fine point.
  const place = (k, i) => finer.at(k * 2, 0, i * 2);
  const ringOf = new Uint32Array(mesh.count);
  const stepOf = new Uint32Array(mesh.count);
  for (let k = 1; k <= mesh.rings; k++) {
    for (let i = 0; i < 6 * k; i++) {
      ringOf[mesh.at(k, 0, i)] = k;
      stepOf[mesh.at(k, 0, i)] = i;
    }
  }
  const fineIndex = (v) => (v === 0 ? 0 : place(ringOf[v], stepOf[v]));
  for (let v = 0; v < mesh.count; v++) {
    const to = fineIndex(v) * 3;
    for (let i = 0; i < 3; i++) {
      const p = positions[v * 3 + i];
      out[to + i] = v >= mesh.rim
        ? p * 0.75 + rimSums[v * 3 + i] * 0.125
        : p * 0.625 + (sums[v * 4 + i] / sums[v * 4 + 3]) * 0.375;
    }
  }
  for (let e = 0; e < mesh.edges.length; e += 2) {
    const a = mesh.edges[e];
    const b = mesh.edges[e + 1];
    const to = middleOf(finer, ringOf[a], stepOf[a], ringOf[b], stepOf[b]) * 3;
    const c = mesh.opposite[e] * 3;
    const d = mesh.opposite[e + 1] * 3;
    for (let i = 0; i < 3; i++) {
      const sum = positions[a * 3 + i] + positions[b * 3 + i];
      out[to + i] = d < 0 ? sum / 2 : sum * 0.375 + (positions[c + i] + positions[d + i]) * 0.125;
    }
  }
  return out;
}

/** The fine point halfway between two neighbouring coarse points. */
function middleOf(finer, k1, i1, k2, i2) {
  const k = k1 + k2;
  if (k1 === k2) {
    const size = 6 * k1;
    // Neighbours on a ring, the last of which touches the first.
    const start = (i1 + 1) % size === i2 ? i1 : i2;
    return finer.at(k, 0, start * 2 + 1);
  }
  const [inner, i, outer, o] = k1 < k2 ? [k1, i1, k2, i2] : [k2, i2, k1, i1];
  if (inner === 0) return finer.at(1, 0, o);
  // Work inside the sector the outer point belongs to, or the one before it on a border.
  for (const sector of [Math.floor(o / outer), Math.floor(o / outer) - 1]) {
    const jo = o - sector * outer;
    const ji = (((i - sector * inner) % (6 * inner)) + 6 * inner) % (6 * inner);
    if (jo >= 0 && jo <= outer && ji <= inner && (jo === ji || jo === ji + 1)) {
      return finer.at(k, 0, sector * k + ji + jo);
    }
  }
  throw new Error('Points are not neighbours');
}

/** The hidden volume as a grid of distances, so 38,000 points can ask for it thousands of times. */
function bakeVolume(parts) {
  const cell = 0.0125;
  const low = [-0.75, -0.05, -0.75];
  const size = [120, 132, 120];
  const values = new Float32Array(size[0] * size[1] * size[2]);
  let n = 0;
  for (let z = 0; z < size[2]; z++) {
    for (let y = 0; y < size[1]; y++) {
      for (let x = 0; x < size[0]; x++, n++) {
        let d = 1;
        for (const part of parts) {
          const e = part(low[0] + x * cell, low[1] + y * cell, low[2] + z * cell);
          // A soft join between parts, so the cloth is not caught in a sharp corner.
          const h = Math.max(0.05 - Math.abs(d - e), 0) / 0.05;
          d = Math.min(d, e) - h * h * 0.0125;
        }
        values[n] = d;
      }
    }
  }
  const sample = (px, py, pz, normal) => {
    const gx = (px - low[0]) / cell;
    const gy = (py - low[1]) / cell;
    const gz = (pz - low[2]) / cell;
    const x = Math.floor(gx);
    const y = Math.floor(gy);
    const z = Math.floor(gz);
    if (x < 0 || y < 0 || z < 0 || x >= size[0] - 1 || y >= size[1] - 1 || z >= size[2] - 1) return 1;
    const i = x + size[0] * (y + size[1] * z);
    const row = size[0];
    const layer = size[0] * size[1];
    const a = values[i];
    if (a > 0.1) return a;
    const fx = gx - x;
    const fy = gy - y;
    const fz = gz - z;
    const b = values[i + 1];
    const c = values[i + row];
    const d = values[i + row + 1];
    const e = values[i + layer];
    const f = values[i + layer + 1];
    const g = values[i + layer + row];
    const h = values[i + layer + row + 1];
    const ab = a + (b - a) * fx;
    const cd = c + (d - c) * fx;
    const ef = e + (f - e) * fx;
    const gh = g + (h - g) * fx;
    const near = ab + (cd - ab) * fy;
    const far = ef + (gh - ef) * fy;
    normal[0] = ((b - a) * (1 - fy) + (d - c) * fy) * (1 - fz) + ((f - e) * (1 - fy) + (h - g) * fy) * fz;
    normal[1] = (cd - ab) * (1 - fz) + (gh - ef) * fz;
    normal[2] = far - near;
    const steep = Math.hypot(normal[0], normal[1], normal[2]) || 1;
    normal[0] /= steep;
    normal[1] /= steep;
    normal[2] /= steep;
    return near + (far - near) * fz;
  };
  return sample;
}

/** Pairs of points that are close in space but not in the sheet: layers that must not cross. */
function findPairs(x, rest, count, reach, apart, pairs) {
  const buckets = 1 << 16;
  const heads = new Int32Array(buckets).fill(-1);
  const next = new Int32Array(count);
  const cellOf = (v) => Math.floor(v / reach);
  const hash = (a, b, c) => ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & (buckets - 1);
  let found = 0;
  const near = reach * reach;
  const own = apart * apart;
  for (let i = 0; i < count; i++) {
    const px = x[i * 3];
    const py = x[i * 3 + 1];
    const pz = x[i * 3 + 2];
    const cx = cellOf(px);
    const cy = cellOf(py);
    const cz = cellOf(pz);
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        for (let c = -1; c <= 1; c++) {
          for (let j = heads[hash(cx + a, cy + b, cz + c)]; j >= 0; j = next[j]) {
            const dx = px - x[j * 3];
            const dy = py - x[j * 3 + 1];
            const dz = pz - x[j * 3 + 2];
            if (dx * dx + dy * dy + dz * dz > near) continue;
            const rx = rest[i * 3] - rest[j * 3];
            const ry = rest[i * 3 + 1] - rest[j * 3 + 1];
            const rz = rest[i * 3 + 2] - rest[j * 3 + 2];
            if (rx * rx + ry * ry + rz * rz < own) continue;
            if (found + 2 > pairs.length) return found;
            pairs[found++] = i;
            pairs[found++] = j;
          }
        }
      }
    }
    const h = hash(cx, cy, cz);
    next[i] = heads[h];
    heads[h] = i;
  }
  return found;
}

function settle(mesh, rest, x, volume, pass) {
  const { count, edges, lines } = mesh;
  const { step, drag } = pass;
  const spacing = Math.hypot(rest[3] - rest[0], rest[4] - rest[1], rest[5] - rest[2]);
  const thickness = spacing * LAYER;
  const mass = DENSITY * spacing * spacing * 0.866;
  const v = new Float32Array(count * 3);
  const before = new Float32Array(count * 3);
  const normal = new Float64Array(3);
  const pairs = new Uint32Array(count * 24);
  const edgeCount = edges.length / 2;
  const lineCount = lines.length / 3;

  const lengths = new Float32Array(edgeCount);
  for (let e = 0; e < edgeCount; e++) {
    const a = edges[e * 2] * 3;
    const b = edges[e * 2 + 1] * 3;
    lengths[e] = Math.hypot(rest[a] - rest[b], rest[a + 1] - rest[b + 1], rest[a + 2] - rest[b + 2]);
  }
  const bows = new Float32Array(lineCount);
  for (let l = 0; l < lineCount; l++) {
    const a = lines[l * 3] * 3;
    const m = lines[l * 3 + 1] * 3;
    const b = lines[l * 3 + 2] * 3;
    bows[l] = Math.hypot(
      (rest[a] + rest[b]) / 2 - rest[m],
      (rest[a + 1] + rest[b + 1]) / 2 - rest[m + 1],
      (rest[a + 2] + rest[b + 2]) / 2 - rest[m + 2],
    );
  }

  // Bending energy per line is 2 B (bow / spacing)^2 / 1.5, which gives this compliance.
  const softBend = ((spacing * spacing) / (2.67 * BENDING)) * (mass / (step * step));
  const hem = mesh.at(Math.round(mesh.rings * 0.97), 0, 0) * 3; // folded double, so stiffer
  const steps = Math.round(pass.seconds / step);
  const keep = Math.exp(-drag * step);
  const fastest = (thickness * 0.35) / step;
  const reach = thickness * 1.7;
  const apart = spacing * 1.75;
  const thick2 = thickness * thickness;
  let pairCount = 0;

  for (let n = 0; n < steps; n++) {
    for (let i = 0; i < count * 3; i += 3) {
      v[i + 1] -= GRAVITY * step;
      const speed = Math.hypot(v[i], v[i + 1], v[i + 2]);
      const scale = speed > fastest ? (fastest / speed) * keep : keep;
      for (let c = i; c < i + 3; c++) {
        v[c] *= scale;
        before[c] = x[c];
        x[c] += v[c] * step;
      }
    }
    if (n % 5 === 0) pairCount = findPairs(x, rest, count, reach, apart, pairs);

    // Forwards, then backwards, so the order of the points leaves no trace.
    const forward = n % 2 === 0;
    for (let q = 0; q < lineCount; q++) {
      const l = forward ? q : lineCount - 1 - q;
      const a = lines[l * 3] * 3;
      const m = lines[l * 3 + 1] * 3;
      const b = lines[l * 3 + 2] * 3;
      const dx = (x[a] + x[b]) / 2 - x[m];
      const dy = (x[a + 1] + x[b + 1]) / 2 - x[m + 1];
      const dz = (x[a + 2] + x[b + 2]) / 2 - x[m + 2];
      const bow = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (bow <= bows[l]) continue;
      const push = (bow - bows[l]) / (bow * (1.5 + (m < hem ? softBend : softBend / 8)));
      x[m] += dx * push;
      x[m + 1] += dy * push;
      x[m + 2] += dz * push;
      x[a] -= dx * push * 0.5;
      x[a + 1] -= dy * push * 0.5;
      x[a + 2] -= dz * push * 0.5;
      x[b] -= dx * push * 0.5;
      x[b + 1] -= dy * push * 0.5;
      x[b + 2] -= dz * push * 0.5;
    }
    for (let q = 0; q < edgeCount; q++) {
      const e = forward ? q : edgeCount - 1 - q;
      const a = edges[e * 2] * 3;
      const b = edges[e * 2 + 1] * 3;
      const dx = x[a] - x[b];
      const dy = x[a + 1] - x[b + 1];
      const dz = x[a + 2] - x[b + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      const over = d - lengths[e];
      // Cloth hardly stretches but gives when squeezed, which keeps it from crinkling.
      const push = over / (d * (over > 0 ? 2 : 14));
      x[a] -= dx * push;
      x[a + 1] -= dy * push;
      x[a + 2] -= dz * push;
      x[b] += dx * push;
      x[b + 1] += dy * push;
      x[b + 2] += dz * push;
    }
    for (let q = 0; q < pairCount; q += 2) {
      const a = pairs[q] * 3;
      const b = pairs[q + 1] * 3;
      const dx = x[a] - x[b];
      const dy = x[a + 1] - x[b + 1];
      const dz = x[a + 2] - x[b + 2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= thick2 || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = ((thickness - d) / d) * 0.4;
      // Layers that touch also hold on to each other a little.
      for (let c = 0; c < 3; c++) {
        const slide = (x[a + c] - before[a + c] - (x[b + c] - before[b + c])) * 0.08;
        const move = (c === 0 ? dx : c === 1 ? dy : dz) * push;
        x[a + c] += move - slide;
        x[b + c] -= move - slide;
      }
    }

    for (let i = 0; i < count * 3; i += 3) {
      const depth = GAP - volume(x[i], x[i + 1], x[i + 2], normal);
      if (depth > 0) touch(x, before, i, normal[0], normal[1], normal[2], depth, 0.55);
      if (x[i + 1] < GAP) touch(x, before, i, 0, 1, 0, GAP - x[i + 1], 0.6);
      for (let c = i; c < i + 3; c++) v[c] = (x[c] - before[c]) / step;
    }
  }
}

/** Pushes a point out of what it hit and brakes its slide by the friction. */
function touch(x, before, i, nx, ny, nz, depth, friction) {
  x[i] += nx * depth;
  x[i + 1] += ny * depth;
  x[i + 2] += nz * depth;
  let dx = x[i] - before[i];
  let dy = x[i + 1] - before[i + 1];
  let dz = x[i + 2] - before[i + 2];
  const along = dx * nx + dy * ny + dz * nz;
  dx -= nx * along;
  dy -= ny * along;
  dz -= nz * along;
  const slide = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (slide < 1e-12) return;
  const brake = Math.min(1, (friction * depth) / slide);
  x[i] -= dx * brake;
  x[i + 1] -= dy * brake;
  x[i + 2] -= dz * brake;
}

/** Takes the last small unevenness out of the surface without flattening the folds. */
function smooth(mesh, x, rounds) {
  const sums = new Float32Array(mesh.count * 4);
  for (let n = 0; n < rounds * 2; n++) {
    const amount = n % 2 === 0 ? 0.5 : -0.53;
    sums.fill(0);
    for (let e = 0; e < mesh.edges.length; e += 2) {
      const a = mesh.edges[e];
      const b = mesh.edges[e + 1];
      for (let i = 0; i < 3; i++) {
        sums[a * 4 + i] += x[b * 3 + i];
        sums[b * 4 + i] += x[a * 3 + i];
      }
      sums[a * 4 + 3]++;
      sums[b * 4 + 3]++;
    }
    const edge = x.slice(mesh.rim * 3);
    for (let v = 0; v < mesh.rim; v++) {
      for (let i = 0; i < 3; i++) {
        x[v * 3 + i] += (sums[v * 4 + i] / sums[v * 4 + 3] - x[v * 3 + i]) * amount;
      }
    }
    for (let i = 0; i < edge.length; i++) {
      const middle = (edge[(i + 3) % edge.length] + edge[(i + edge.length - 3) % edge.length]) / 2;
      x[mesh.rim * 3 + i] += (middle - edge[i]) * amount;
    }
  }
}

/** Centres the sheet on the floor and gives it its exact height. */
function place(x, height) {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < x.length; i++) {
    low[i % 3] = Math.min(low[i % 3], x[i]);
    high[i % 3] = Math.max(high[i % 3], x[i]);
  }
  const from = [(low[0] + high[0]) / 2, low[1], (low[2] + high[2]) / 2];
  const scale = height / (high[1] - low[1]);
  for (let i = 0; i < x.length; i++) x[i] = (x[i] - from[i % 3]) * scale;
}

export function normalsOf(positions, triangles) {
  const normals = new Float32Array(positions.length);
  for (let t = 0; t < triangles.length; t += 3) {
    const [a, b, c] = [triangles[t] * 3, triangles[t + 1] * 3, triangles[t + 2] * 3];
    const ux = positions[b] - positions[a];
    const uy = positions[b + 1] - positions[a + 1];
    const uz = positions[b + 2] - positions[a + 2];
    const wx = positions[c] - positions[a];
    const wy = positions[c + 1] - positions[a + 1];
    const wz = positions[c + 2] - positions[a + 2];
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    for (const p of [a, b, c]) for (let i = 0; i < 3; i++) normals[p + i] += n[i];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const size = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    for (let c = i; c < i + 3; c++) normals[c] /= size;
  }
  return normals;
}

export function drape({ parts, sheet, height }) {
  const random = randomFrom(sheet.seed);
  const volume = bakeVolume(parts);
  let mesh;
  let x;
  for (const pass of passes) {
    const finer = createMesh(pass.rings);
    const rest = layOut(finer, sheet);
    if (mesh) {
      x = refine(mesh, x, finer);
    } else {
      x = gather(rest, sheet, height + 0.08, random);
    }
    mesh = finer;
    settle(mesh, rest, x, volume, pass);
  }
  smooth(mesh, x, 4);
  place(x, height);
  return { mesh, positions: x };
}
