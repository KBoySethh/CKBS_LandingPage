import * as THREE from 'three';
import { gsap } from '../../animations/gsapConfig';

/** Phones and small laptops get lighter models, simpler materials and no shadow map. */
export type Quality = 'high' | 'low';

export function chooseQuality(): Quality {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.screen.width, window.screen.height) < 700;
  return (touch && small) || navigator.hardwareConcurrency <= 4 ? 'low' : 'high';
}

type FrameCallback = (time: number, delta: number) => void | boolean;
type ResizeCallback = (width: number, height: number) => void;

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  quality: Quality;
  /** Size of the canvas in CSS pixels. */
  size: { width: number; height: number };
  /**
   * Called before each drawn frame, only while the canvas is on screen. Seconds. When every callback
   * returns false nothing has moved, so the frame is not drawn again and the battery is spared.
   */
  onFrame(callback: FrameCallback): void;
  /** Called at once and whenever the canvas changes size. */
  onResize(callback: ResizeCallback): void;
  /** Drawing starts after this, so nothing half-built is ever shown. */
  start(): void;
  dispose(): void;
}

interface StageOptions {
  /** Vertical field of view in degrees. */
  fov?: number;
  /** Chosen for the device when left out. Still pictures are always taken in high. */
  quality?: Quality;
}

/**
 * A canvas that fills `host`, draws with the GSAP ticker, sleeps off screen and lowers its own
 * resolution when frames are slow. Returns null when WebGL is not available.
 */
export function createStage(host: HTMLElement, options: StageOptions = {}): Stage | null {
  const quality = options.quality ?? chooseQuality();
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  let pixelRatio = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(options.fov ?? 26, 1, 0.1, 80);
  const size = { width: 1, height: 1 };
  const frameCallbacks: FrameCallback[] = [];
  const resizeCallbacks: ResizeCallback[] = [];

  let started = false;
  let onScreen = false;
  let drawn = false;
  let last = performance.now();
  let clock = 0;
  let slowFrames = 0;

  const resize = () => {
    size.width = Math.max(1, host.clientWidth);
    size.height = Math.max(1, host.clientHeight);
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    resizeCallbacks.forEach((callback) => callback(size.width, size.height));
    // A new size empties the canvas. Fill it again before the browser paints, or it flickers.
    if (drawn) renderer.render(scene, camera);
    drawn = false;
  };

  const draw = () => {
    const now = performance.now();
    const elapsed = (now - last) / 1000;
    last = now;
    // Browsers may empty the canvas of a tab that was in the background.
    if (elapsed > 1) drawn = false;
    // The first frame is drawn off screen too, so there is no gap when the canvas scrolls into view.
    if (!started || document.hidden || (!onScreen && drawn)) return;

    const delta = Math.min(elapsed, 0.05);
    clock += delta;
    let moved = !drawn;
    for (const callback of frameCallbacks) moved = callback(clock, delta) !== false || moved;
    if (!moved) return;
    renderer.render(scene, camera);
    drawn = true;

    // Slow phones and laptops get a slightly softer picture instead of a stutter.
    slowFrames = elapsed > 0.024 && elapsed < 0.2 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5);
    if (slowFrames > 30 && pixelRatio > 1) {
      slowFrames = 0;
      pixelRatio = Math.max(1, pixelRatio - 0.25);
      renderer.setPixelRatio(pixelRatio);
      resize();
    }
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const visibility = new IntersectionObserver((entries) => {
    onScreen = Boolean(entries.at(-1)?.isIntersecting);
  });
  visibility.observe(host);
  gsap.ticker.add(draw);
  resize();

  return {
    renderer,
    scene,
    camera,
    quality,
    size,
    onFrame: (callback) => void frameCallbacks.push(callback),
    onResize(callback) {
      resizeCallbacks.push(callback);
      callback(size.width, size.height);
    },
    start() {
      started = true;
    },
    dispose() {
      gsap.ticker.remove(draw);
      resizeObserver.disconnect();
      visibility.disconnect();
      disposeObject(scene);
      renderer.dispose();
      // Browsers allow only a few WebGL contexts, and visitors move between pages.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

/**
 * Frees what an object holds on the graphics card. Models stay usable: loadModel keeps them in
 * memory, and they are sent to the card again the next time they are drawn.
 */
export function disposeObject(root: THREE.Object3D) {
  root.traverse((object) => {
    const { geometry, material } = object as Partial<THREE.Mesh>;
    geometry?.dispose();
    for (const item of material ? [material].flat() : []) {
      for (const value of Object.values(item)) if (value instanceof THREE.Texture) value.dispose();
      item.dispose();
    }
  });
}
