import * as THREE from 'three';
import type { Quality } from './createStage';

/**
 * The studio at night, as the machines reflect it: strip lights on the ceiling, a tube light on either
 * side of the camera, the Sky Blue light wall behind, and a soft Day Sky rim beside it.
 */
function createEnvironment(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  const materials: THREE.Material[] = [];

  const add = (color: string, strength: number, at: number[], size: number[], inside = false) => {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(strength),
      side: inside ? THREE.BackSide : THREE.FrontSide,
    });
    materials.push(material);
    const mesh = new THREE.Mesh(box, material);
    mesh.position.set(at[0], at[1], at[2]);
    mesh.scale.set(size[0], size[1], size[2]);
    room.add(mesh);
  };

  add('#062956', 0.25, [0, 0, 0], [20, 12, 20], true); // walls
  add('#ffffff', 10, [-3, 5.6, 1], [0.7, 0.1, 13]); // strip light, left
  add('#ffffff', 10, [2.6, 5.6, 1], [0.7, 0.1, 13]); // strip light, right
  add('#ffffff', 26, [-8.2, 1.6, 3.6], [0.3, 7, 0.7]); // tube light, left
  add('#e1f0ff', 13, [6.6, 1.6, 6.6], [0.5, 7, 0.5]); // tube light, right
  add('#1e7dff', 2.0, [0, 1.5, -9.4], [15, 9, 0.1]); // light wall
  add('#78baff', 3.8, [9.6, 1, -1.6], [0.1, 8, 0.7]); // sky rim tube

  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.012);
  generator.dispose();
  box.dispose();
  materials.forEach((material) => material.dispose());
  return target;
}

/** Lights a scene. Every machine on the site is lit with this, so they look like one family. */
export function createStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene, quality: Quality) {
  const high = quality === 'high';

  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const environment = createEnvironment(renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = 1;

  const key = new THREE.DirectionalLight('#ffffff', 1.5);
  const offset = new THREE.Vector3(-3.6, 4.2, 2.3);
  key.position.copy(offset);
  key.castShadow = high;
  key.shadow.mapSize.setScalar(2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.014;

  const rim = new THREE.DirectionalLight('#1e7dff', 2.1);
  rim.position.set(3.4, 2.4, -4.2);
  scene.add(key, key.target, rim, rim.target);

  return {
    key,
    rim,
    /** Points the shadow at one place, with a radius in metres that holds everything around it. */
    follow(centre: THREE.Vector3, radius: number) {
      if (!high) return;
      key.target.position.copy(centre);
      key.position.copy(centre).add(offset);
      const { camera } = key.shadow;
      if (camera.right === radius) return;
      camera.left = camera.bottom = -radius;
      camera.right = camera.top = radius;
      camera.near = Math.max(0.1, offset.length() - radius * 1.6);
      camera.far = offset.length() + radius * 1.6;
      camera.updateProjectionMatrix();
    },
    dispose() {
      environment.dispose();
      key.dispose();
      rim.dispose();
    },
  };
}
