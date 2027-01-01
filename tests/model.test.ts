import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRLightsPunctual } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { BoxGeometry, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { makeProject, run } from './project';

/** A tower with a painted body, a part called "Screen" on its front, and a lamp someone left in the file. */
async function machine({ turned = false, detail = 20 } = {}) {
  const document = new Document();
  const buffer = document.createBuffer();
  const turn = Math.SQRT1_2;
  const root = document.createNode().setRotation(turned ? [0, turn, 0, turn] : [0, 0, 0, 1]);
  document.createScene().addChild(root);

  const picture = await sharp({ create: { width: 2400, height: 2400, channels: 3, background: 'navy' } })
    .composite([{ input: { create: { width: 900, height: 900, channels: 3, background: 'white' } }, gravity: 'north' }])
    .png()
    .toBuffer();
  const paint = document.createTexture('paint').setMimeType('image/png').setImage(new Uint8Array(picture));
  const body = document.createMaterial('Body').setBaseColorTexture(paint);

  const add = (geometry: BufferGeometry, material: typeof body, at: [number, number, number]) => {
    const accessor = (type: 'VEC3' | 'VEC2', name: string) =>
      document.createAccessor().setBuffer(buffer).setType(type).setArray(new Float32Array(geometry.getAttribute(name).array));
    const part = document
      .createPrimitive()
      .setMaterial(material)
      .setAttribute('POSITION', accessor('VEC3', 'position'))
      .setAttribute('NORMAL', accessor('VEC3', 'normal'))
      .setAttribute('TEXCOORD_0', accessor('VEC2', 'uv'))
      .setIndices(document.createAccessor().setBuffer(buffer).setArray(new Uint32Array(geometry.index!.array)));
    root.addChild(document.createNode().setMesh(document.createMesh().addPrimitive(part)).setTranslation(at));
  };
  add(new BoxGeometry(0.4, 0.6, 0.3, detail, detail, detail), body, [0, 0.3, 0]);
  add(new BoxGeometry(0.4, 0.6, 0.3, detail, detail, detail), body, [0, 0.9, 0]);
  add(new BoxGeometry(0.2, 0.2, 0.02), document.createMaterial('Screen').setBaseColorFactor([0, 0, 0, 1]), [0, 1, 0.16]);
  const lamp = document.createExtension(KHRLightsPunctual).createLight();
  root.addChild(document.createNode().setExtension('KHR_lights_punctual', lamp));

  return Buffer.from(await new NodeIO().registerExtensions(ALL_EXTENSIONS).writeBinary(document));
}

async function open(folder: string, name: string) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const root = (await io.read(path.join(folder, 'public/models', name))).getRoot();
  const parts = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
  return {
    extensions: root.listExtensionsUsed().map(({ extensionName }) => extensionName),
    textures: root.listTextures().map((texture) => [texture.getMimeType(), ...texture.getSize()!]),
    drawCalls: parts.length,
    triangles: parts.reduce((total, part) => total + part.getIndices()!.getCount() / 3, 0),
    box: getBounds(root.listScenes()[0]),
  };
}

/** Rewrites the description at the start of a GLB. */
function withExtension(glb: Buffer, name: string) {
  const length = glb.readUInt32LE(12);
  const json = { ...JSON.parse(glb.toString('utf8', 20, 20 + length)), extensionsUsed: [name], extensionsRequired: [name] };
  const text = JSON.stringify(json);
  const chunk = Buffer.from(text.padEnd(Math.ceil(text.length / 4) * 4));
  const result = Buffer.concat([glb.subarray(0, 20), chunk, glb.subarray(20 + length)]);
  result.writeUInt32LE(result.length, 8);
  result.writeUInt32LE(chunk.length, 12);
  return result;
}

describe('npm run model', () => {
  it('writes one file for computers and a lighter one for phones', { timeout: 30_000 }, async () => {
    const folder = await makeProject();
    const original = await machine({ detail: 60 });
    await writeFile(path.join(folder, 'Tower v2.glb'), original);
    const { code, output } = await run('model.mjs', folder, 'Tower v2.glb', 'machine-a');
    expect(output).toContain('0.40 m wide, 1.20 m high, 0.32 m deep');
    expect(output).toContain('seems to face towards you (+z)');
    expect(code).toBe(0);

    const [main, low] = await Promise.all([open(folder, 'machine-a.glb'), open(folder, 'machine-a-low.glb')]);
    expect(main.triangles).toBe(86_412);
    expect(main.textures).toEqual([['image/webp', 2048, 2048]]);
    expect(main.drawCalls).toBe(2);
    expect(low.triangles).toBeLessThan(65_000);
    expect(low.textures).toEqual([['image/webp', 1024, 1024]]);
    for (const { extensions, box } of [main, low]) {
      expect(extensions).toContain('EXT_meshopt_compression');
      expect(extensions).not.toContain('KHR_lights_punctual');
      expect(box.max[1] - box.min[1]).toBeCloseTo(1.2, 2);
    }
    const { size } = await stat(path.join(folder, 'public/models/machine-a.glb'));
    expect(size).toBeLessThan(original.length / 3);
    expect(await readFile(path.join(folder, 'Tower v2.glb'))).toEqual(original);
  });

  it('notices a model that faces sideways', async () => {
    const folder = await makeProject();
    await writeFile(path.join(folder, 'a.glb'), await machine({ turned: true }));
    const { output } = await run('model.mjs', folder, 'a.glb', 'a');
    expect(output).toContain('seems to face to the right (+x)');
    expect(output).toContain('turn the model in Blender');
  });

  it('explains a file it cannot use, and writes nothing', async () => {
    const good = await machine();
    const folder = await makeProject({ 'machine.fbx': 'Kaydara FBX Binary, and more' });
    const cases: [name: string, content: Buffer | null, answer: string][] = [
      ['machine.fbx', null, 'the site needs GLB'],
      ['draco.glb', withExtension(good, 'KHR_draco_mesh_compression'), '"Compression" switched off'],
      ['ktx.glb', withExtension(good, 'KHR_texture_basisu'), 'PNG or JPEG'],
      ['half.glb', good.subarray(0, good.length / 2), 'is incomplete'],
    ];
    await Promise.all(
      cases.map(async ([name, content, answer]) => {
        if (content) await writeFile(path.join(folder, name), content);
        const { code, output } = await run('model.mjs', folder, name, 'a');
        expect(output).toContain(answer);
        expect(output).not.toContain('    at ');
        expect(code).toBe(1);
      }),
    );
    await expect(stat(path.join(folder, 'public'))).rejects.toThrow('ENOENT');
  });

  it('refuses a name that does not work in a web address', async () => {
    const folder = await makeProject();
    const { code, output } = await run('model.mjs', folder, 'a.glb', 'Machine A');
    expect(code).toBe(1);
    expect(output).toContain('cannot be used in a web address');
  });
});
