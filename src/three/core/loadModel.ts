import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { MachineModel } from '../../content/equipment';
import type { Quality } from './createStage';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Files already read, so a machine appears at once when a visitor comes back to it. */
const files = new Map<string, Promise<THREE.Group>>();

function readFile(url: string) {
  let file = files.get(url);
  if (!file) {
    file = loader.loadAsync(url).then(({ scene }) => scene);
    file.catch(() => files.delete(url));
    files.set(url, file);
  }
  return file;
}

/**
 * Loads a machine from public/models. It comes back standing on the floor (y = 0), centred on x and
 * z, and scaled to its real height in metres. The front must face +z in the file.
 */
export async function loadModel(model: MachineModel, quality: Quality): Promise<THREE.Group> {
  const url = quality === 'low' ? (model.lowSrc ?? model.src) : model.src;
  // The copy shares its shapes and textures with the file in memory, but not its materials: a scene
  // may change those.
  const scene = (await readFile(url)).clone();

  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const middle = box.getCenter(new THREE.Vector3());
  scene.position.set(-middle.x, -box.min.y, -middle.z);

  const root = new THREE.Group();
  root.add(scene);
  root.scale.setScalar(size.y > 0 ? model.height / size.y : 1);

  const cover =
    model.kind === 'cover' ? { cloth: createCoverMaterial(quality), hem: createHemMaterial() } : null;
  const copies = new Map<THREE.Material, THREE.Material>();
  const copy = (material: THREE.Material) => {
    if (!copies.has(material)) copies.set(material, material.clone());
    return copies.get(material)!;
  };
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = quality === 'high';
    object.receiveShadow = quality === 'high';
    if (cover) object.material = object.name === 'hem' ? cover.hem : cover.cloth;
    else object.material = Array.isArray(object.material) ? object.material.map(copy) : copy(object.material);
  });
  return root;
}

/** The thin copper cord along the edge of a dust cover. */
const createHemMaterial = () =>
  new THREE.MeshStandardMaterial({ color: '#c9814f', metalness: 0.9, roughness: 0.35 });

/**
 * Heavy silver satin. Part of the light is reflected like metal, which gives the bright, narrow
 * highlights on the folds and lets the blue light wall colour the edges.
 */
export function createCoverMaterial(quality: Quality): THREE.Material {
  const base = {
    color: '#96a4c4',
    metalness: 0.52,
    roughness: 0.41,
    side: THREE.DoubleSide,
  } as const;
  if (quality === 'low') return new THREE.MeshStandardMaterial(base);
  return new THREE.MeshPhysicalMaterial({
    ...base,
    sheen: 0.35,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color('#dfe8ff'),
  });
}
