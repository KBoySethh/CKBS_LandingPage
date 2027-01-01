/** Writes a draped sheet as two GLB files: one for computers and a lighter one for phones. */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { normalsOf } from './cloth.mjs';

const TRIANGLES = 48000;
const PHONE_TRIANGLES = 9500;

/** A narrow raised band along the edge of the sheet, through the edge points in `rim`. */
function sewHem({ mesh, positions }, normals, rim) {
  const width = 0.009;
  const lift = 0.0022;
  const size = 6 * mesh.rings;
  const points = [];
  const triangles = [];
  const count = rim.length;
  for (let n = 0; n < count; n++) {
    const i = rim[n] - mesh.rim;
    const outer = rim[n] * 3;
    // The point one ring further in, at the same share of the way round.
    const inner = mesh.at(mesh.rings - 1, 0, Math.round((i / size) * (size - 6))) * 3;
    const into = [0, 1, 2].map((c) => positions[inner + c] - positions[outer + c]);
    const normal = [0, 1, 2].map((c) => normals[outer + c]);
    const lean = into[0] * normal[0] + into[1] * normal[1] + into[2] * normal[2];
    for (let c = 0; c < 3; c++) into[c] -= normal[c] * lean;
    const length = Math.hypot(...into) || 1;
    for (const [along, up] of [[-0.12, 0], [0.3, 1], [1, 0.75], [1, -0.75], [0.3, -1]]) {
      for (let c = 0; c < 3; c++) {
        points.push(positions[outer + c] + (into[c] / length) * width * along + normal[c] * lift * up);
      }
    }
    for (let side = 0; side < 5; side++) {
      const a = n * 5 + side;
      const b = n * 5 + ((side + 1) % 5);
      const c = ((n + 1) % count) * 5 + side;
      const d = ((n + 1) % count) * 5 + ((side + 1) % 5);
      triangles.push(a, b, c, b, d, c);
    }
  }
  const band = { positions: new Float32Array(points), triangles: new Uint32Array(triangles) };
  return { ...band, normals: normalsOf(band.positions, band.triangles) };
}

/** Drops the points no triangle uses. */
function compact({ positions, normals, triangles }) {
  const [remap, count] = MeshoptSimplifier.compactMesh(triangles);
  const pick = (from) => {
    const to = new Float32Array(count * 3);
    for (let v = 0; v < remap.length; v++) {
      if (remap[v] !== 0xffffffff) to.set(from.subarray(v * 3, v * 3 + 3), remap[v] * 3);
    }
    return to;
  };
  return { positions: pick(positions), normals: pick(normals), triangles };
}

async function write(file, parts, bits) {
  const document = new Document().setLogger(new Logger(Logger.Verbosity.WARN));
  const buffer = document.createBuffer();
  const scene = document.createScene();
  for (const [name, part] of Object.entries(parts)) {
    const accessor = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const primitive = document
      .createPrimitive()
      .setAttribute('POSITION', accessor('VEC3', part.positions))
      .setAttribute('NORMAL', accessor('VEC3', part.normals))
      .setIndices(accessor('SCALAR', part.triangles));
    scene.addChild(document.createNode(name).setMesh(document.createMesh(name).addPrimitive(primitive)));
  }
  await document.transform(
    // "medium" keeps more than 8 bits per normal, or raking light shows steps in the folds.
    meshopt({ encoder: MeshoptEncoder, level: 'medium', ...bits }),
  );
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const glb = await io.writeBinary(document);
  await writeFile(file, glb);
  return glb.length;
}

export async function writeCover(folder, name, drape) {
  await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const { mesh, positions } = drape;
  const normals = normalsOf(positions, mesh.triangles);
  // Flat parts lose triangles first. Normals still come from the full sheet and weigh heavily,
  // because satin shows every bend. One point in `inside` stays, so no triangle grows large enough to
  // show, and one in `edge` along the rim, which the hem then follows.
  const reduce = (target, inside, edge) => {
    const lock = new Uint8Array(mesh.count);
    for (let k = inside; k < mesh.rings; k += inside) {
      for (let i = 0; i < 6 * k; i += inside) lock[mesh.at(k, 0, i)] = 1;
    }
    for (let v = mesh.rim; v < mesh.count; v += edge) lock[v] = 1;
    const [triangles] = MeshoptSimplifier.simplifyWithAttributes(
      mesh.triangles, positions, 3, normals, 3, [1.5, 1.5, 1.5], lock, target * 3, 1, [],
    );
    const rim = [...new Set(triangles)].filter((v) => v >= mesh.rim).sort((a, b) => a - b);
    const hem = sewHem(drape, normals, rim);
    return { cover: compact({ positions, normals, triangles }), hem };
  };
  const high = reduce(TRIANGLES, 4, 1);
  const low = reduce(PHONE_TRIANGLES, 8, 4);

  const report = [];
  for (const [suffix, parts, bits] of [
    ['', high, { quantizePosition: 14, quantizeNormal: 10 }],
    ['-low', low, { quantizePosition: 13, quantizeNormal: 10 }],
  ]) {
    const bytes = await write(path.join(folder, `${name}${suffix}.glb`), parts, bits);
    const triangles = (parts.cover.triangles.length + parts.hem.triangles.length) / 3;
    report.push(`${name}${suffix}.glb  ${triangles} triangles  ${Math.round(bytes / 1024)} KB`);
  }
  return report;
}
