import * as THREE from 'three';
import { hallMachines } from '../../content/home';
import { chooseQuality, createStage } from '../core/createStage';
import { loadModel } from '../core/loadModel';
import { createStudio } from '../core/studio';
import { createRoom } from './room';
import {
  arrival,
  between,
  type Box,
  CAST,
  FOV,
  GAP,
  inside,
  type Layout,
  lineup,
  type Shot,
  SHUTTER_GAP,
  SPAN,
} from './shots';

export interface HallElements {
  /** The whole story. Its height sets the length of the camera's journey. */
  story: HTMLElement;
  /** Filled by the canvas. */
  stage: HTMLElement;
  /** The light wall and the first machine as CSS draws them. */
  light: HTMLElement;
  machine: HTMLElement;
  /** Fades as soon as the camera pulls back, because a machine passes behind it. */
  welcome: HTMLElement;
  /** Starts when the second shot is reached. */
  lineup: HTMLElement;
  /** Text and room of the second shot. The text fades when the camera leaves. */
  lineupScreen: HTMLElement;
  row: HTMLElement;
  /** As tall as the last part of the journey, into the light. */
  push: HTMLElement;
}

const { damp, smoothstep } = THREE.MathUtils;
const clamp01 = (value: number) => THREE.MathUtils.clamp(value, 0, 1);

/** Slats and copper bar as shares of the screen height. Same as --slat and --bar in Story.module.css. */
const SLAT = 0.03;
const BAR = 0.0045;

/** Light on the machines in each shot: from the front, from the room, and from the light wall behind. */
const LIGHTS = {
  arrival: { key: 0.1, room: 0.16, rim: 1 },
  lineup: { key: 1.5, room: 0.8, rim: 0.5 },
  inside: { key: 0.35, room: 0.3, rim: 1 },
};

/** Adds a thin edge of light from the wall behind, which is what turns a machine into a silhouette. */
function addRim(material: THREE.Material, strength: { value: number }) {
  const before = material.onBeforeCompile;
  const color = { value: new THREE.Color('#6cb8ff').multiplyScalar(1.55) };
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, { uRim: strength, uRimColor: color });
    shader.fragmentShader = `uniform float uRim;\nuniform vec3 uRimColor;\n${shader.fragmentShader}`.replace(
      '#include <opaque_fragment>',
      `float rimEdge = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      outgoingLight += uRimColor * uRim * (pow(rimEdge, 5.0) + 0.12 * pow(rimEdge, 2.0));
      #include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => 'hall-rim';
}

function fade(element: HTMLElement, amount: number) {
  element.style.opacity = String(1 - clamp01(amount));
  element.style.pointerEvents = amount >= 1 ? 'none' : '';
}

/**
 * Builds the hall and ties it to the scrollbar. Resolves to null when WebGL is not available or the
 * visitor has left. `onLost` runs when the graphics card drops the canvas later on.
 */
export async function mountHall(elements: HallElements, onLost: () => void): Promise<(() => void) | null> {
  const { story, stage: host } = elements;
  const quality = chooseQuality();
  // Read first, so a visitor who leaves during a slow download has not opened a canvas.
  const models = await Promise.all(hallMachines.map(({ model }) => loadModel(model, quality)));
  if (!host.isConnected) return null;
  const stage = createStage(host, { fov: FOV, quality });
  if (!stage) return null;
  const { renderer, scene, camera } = stage;
  const studio = createStudio(renderer, scene, quality);

  const mirror = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const room = createRoom(mirror.texture, hallMachines.length);
  const cast = new THREE.Group();
  scene.add(room.group, cast);
  const secondRim = new THREE.DirectionalLight('#4d9fff', 0);
  secondRim.position.set(-3.4, 2.2, -4.2);
  scene.add(secondRim);

  const rim = { value: 1 };

  const pointer = { x: 0, target: 0 };
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') pointer.target = event.clientX / window.innerWidth - 0.5;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  const dispose = () => {
    renderer.domElement.removeEventListener('webglcontextlost', onLost);
    window.removeEventListener('pointermove', onPointer);
    observer.disconnect();
    for (const element of [elements.welcome, elements.lineupScreen, host]) element.removeAttribute('style');
    mirror.dispose();
    studio.dispose();
    stage.dispose();
  };

  // --- Measuring the page --------------------------------------------------------------------------

  let shots: { first: Shot; last: Shot; layout: Layout } | null = null;
  let marks = { lineup: 1, push: 1, end: 2 };
  let dirty = true;

  const measure = () => {
    const { width, height } = stage.size;
    const boxIn = (element: HTMLElement, parent: HTMLElement): Box => {
      const box = element.getBoundingClientRect();
      const origin = parent.getBoundingClientRect();
      return { left: box.left - origin.left, top: box.top - origin.top, width: box.width, height: box.height };
    };
    const layout: Layout = {
      width,
      height,
      light: boxIn(elements.light, host),
      machine: boxIn(elements.machine, host),
      row: boxIn(elements.row, elements.lineupScreen),
      heights: hallMachines.map(({ model }) => model.height),
    };
    const first = arrival(layout);
    const shutterDistance = first.distance - SHUTTER_GAP;
    const metres = SPAN * shutterDistance;
    const heightAt = (share: number) => first.y + (share - first.shift) * metres;
    const bottom = heightAt(0.5 - layout.light.top / height);
    room.setShutter(bottom, heightAt(0.5) + 0.05, SLAT * metres, BAR * metres);
    shots = { first, last: inside(layout, bottom), layout };

    const top = story.getBoundingClientRect().top;
    const end = story.offsetHeight - height;
    marks = {
      lineup: elements.lineup.getBoundingClientRect().top - top,
      push: end - elements.push.offsetHeight,
      end,
    };
    renderer.getDrawingBufferSize(room.floorUniforms.uPixels.value);
    const { x, y } = room.floorUniforms.uPixels.value;
    mirror.setSize(Math.ceil(x * 0.4), Math.ceil(y * 0.4));
    dirty = true;
  };
  const observer = new ResizeObserver(measure);

  // --- Every frame ---------------------------------------------------------------------------------

  const middle = new THREE.Vector3();
  let lastScroll = NaN;

  stage.onFrame((_, delta) => {
    if (!shots) return false;
    const scrolled = -story.getBoundingClientRect().top;
    const sway = damp(pointer.x, pointer.target, 4, delta);
    const still = Math.abs(sway - pointer.x) < 0.0004 && scrolled === lastScroll && !dirty;
    if (still) return false;
    pointer.x = sway;
    lastScroll = scrolled;
    dirty = false;

    const back = smoothstep(scrolled / marks.lineup, 0, 1) * 0.5 + clamp01(scrolled / marks.lineup) * 0.5;
    const hold = clamp01((scrolled - marks.lineup) / Math.max(1, marks.push - marks.lineup));
    // Full blue a little before the next section comes up, which is what hides the seam.
    const push = clamp01((scrolled - marks.push) / (marks.end - marks.push) / 0.95);

    const row = lineup(shots.layout, hold);
    const shot = push > 0 ? between(row, shots.last, push * (0.5 + push * 0.5)) : between(shots.first, row, back);

    const { width, height } = stage.size;
    camera.position.set(shot.x + pointer.x * 0.14, shot.y, shot.distance - GAP);
    camera.setViewOffset(width, height, 0, shot.shift * height, width, height);
    room.setSides(shot.left, shot.right);

    cast.children.forEach((machine, i) => {
      // The other two wait out of sight, further along the row, until the camera pulls back.
      machine.position.set(CAST[i].x + (i > 0 ? (1 - back) * 1.6 : 0), 0, CAST[i].z);
      machine.rotation.y = CAST[i].yaw + (1 - back) * (i > 0 ? 0.5 : 0) + (i > 0 ? 0 : back * 0.5) + hold * 0.16;
      room.floorUniforms.uMachines.value[i].x = machine.position.x;
    });

    const from = push > 0 ? LIGHTS.lineup : LIGHTS.arrival;
    const to = push > 0 ? LIGHTS.inside : LIGHTS.lineup;
    const t = push > 0 ? clamp01(push * 1.6) : back;
    studio.key.intensity = THREE.MathUtils.lerp(from.key, to.key, t);
    scene.environmentIntensity = THREE.MathUtils.lerp(from.room, to.room, t);
    rim.value = THREE.MathUtils.lerp(from.rim, to.rim, t);
    studio.rim.intensity = secondRim.intensity = 2.6 * rim.value;
    studio.follow(middle.set(shot.x, 0.6, 0), 2.6);

    fade(elements.welcome, (scrolled / marks.lineup - 0.12) * 5);
    fade(elements.lineupScreen, push * 5);
    host.style.visibility = push === 1 ? 'hidden' : '';
    if (push === 1) return false;

    // The floor's reflection: the machines upside down, small and without a shadow map of their own.
    room.group.visible = false;
    cast.scale.y = -1;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    cast.scale.y = 1;
    room.group.visible = true;
  });

  // --- Building ------------------------------------------------------------------------------------

  renderer.domElement.addEventListener('webglcontextlost', onLost);
  try {
    for (const model of models) {
      const holder = new THREE.Group();
      holder.add(model);
      cast.add(holder);
      const seen = new Set<THREE.Material>();
      model.traverse((object) => {
        if (object instanceof THREE.Mesh && !seen.has(object.material)) {
          seen.add(object.material);
          addRim(object.material, rim);
        }
      });
    }
    stage.onResize(measure);
    observer.observe(story);
    observer.observe(elements.row);
    // Shaders for the reflection and for the screen differ. Both are made now, or the first frame stalls.
    renderer.setRenderTarget(mirror);
    const reflection = renderer.compileAsync(cast, camera, scene);
    renderer.setRenderTarget(null);
    await reflection;
    await renderer.compileAsync(scene, camera);
  } catch (error) {
    dispose();
    throw error;
  }
  stage.start();
  return dispose;
}
