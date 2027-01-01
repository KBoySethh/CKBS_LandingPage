import * as THREE from 'three';
import { gsap } from '../../animations/gsapConfig';
import { FLOOR, METRES_HIGH, placeOnStill, project, REST_YAW } from '../../components/machine/stills';
import type { Hotspot, MachineModel } from '../../content/equipment';
import { viewer as words } from '../../content/viewer';
import { createStage, disposeObject } from '../core/createStage';
import { loadModel } from '../core/loadModel';
import { dressStage } from './dressStage';
import { createRing } from './ring';
import { aim, createView, type View } from './view';

const { damp } = THREE.MathUtils;

const FULL_TURN = Math.PI * 2;
const KEY_STEP = Math.PI / 12;
const BUTTON_STEP = Math.PI / 4;
/** Pixels a pointer moves before it counts as a drag. */
const DRAG_START = 5;
/** Radians per second. */
const FASTEST = 7;
const CLOSE_UP = 1.5;
/** Metres around a hotspot whose surface decides which way it faces. */
const AROUND = 0.1;

export interface ViewerParts {
  /** Holds the canvas and fills the viewer. */
  host: HTMLElement;
  /** The box the still fills. The first 3D frame is lined up with it. */
  frame: HTMLElement;
  /** Takes drags and arrow keys. */
  turntable: HTMLElement;
  markers: readonly (HTMLElement | null)[];
}

export interface ViewerEvents {
  onReady: () => void;
  onFail: () => void;
  /** The visitor took hold of the machine. */
  onGrab: () => void;
  /** The machine left its starting position, or came back to it. */
  onTurned: (turned: boolean) => void;
}

export interface Viewer {
  /** Moves in on one hotspot, or back out. */
  focus: (index: number | null) => void;
  /** One step to the right (1) or to the left (-1). */
  turn: (direction: 1 | -1) => void;
  reset: () => void;
  dispose: () => void;
}

/** Runs the 3D view of one machine. Returns null when WebGL is not available. */
export function createViewer(
  { host, frame, turntable, markers }: ViewerParts,
  model: MachineModel,
  hotspots: readonly Hotspot[],
  { onReady, onFail, onGrab, onTurned }: ViewerEvents,
): Viewer | null {
  const stage = createStage(host);
  if (!stage) return null;

  const { camera, scene, renderer, size } = stage;
  const cleanups: (() => void)[] = [];
  let disposed = false;

  // Radians from the starting position. With a goal the machine turns to it, without one its speed
  // runs out.
  let yaw = 0;
  let speed = 0;
  let goal: number | null = null;
  let held = false;
  let turned = false;
  let focused: number | null = null;
  let changed = true;
  let arrival: gsap.core.Timeline | undefined;

  const home = createView();
  const view = createView();
  const pointer = { x: 0, y: 0 };
  const anchor = { x: 0.5, y: 0.5 };
  /** Where CSS puts each marker, in pixels. */
  const resting = hotspots.map(() => ({ x: 0, y: 0 }));
  /** Which way each hotspot faces, in radians from the front. */
  let facing: number[] = [];

  /** Where the camera wants to be: at home, or close to one part with room for its text. */
  const aimAt = (index: number | null): View => {
    const eye = { ...home.eye };
    eye.x += pointer.x * 0.5;
    eye.y -= pointer.y * 0.2;
    const next = { ...home, eye };
    if (index === null) return next;
    const { at } = hotspots[index];
    eye.y = (eye.y + at[1]) / 2;
    eye.z = 4.2;
    next.scale /= CLOSE_UP;
    const point = project(at, goal ?? yaw, eye);
    next.x = point.x + (0.5 - anchor.x) * size.width * next.scale;
    next.y = point.y - (0.5 - anchor.y) * size.height * next.scale;
    return next;
  };

  /** Where the CSS wants the open part on screen, as shares of the width and height. */
  const readAnchor = () => {
    const style = getComputedStyle(frame);
    anchor.x = Number(style.getPropertyValue('--anchor-x')) || 0.5;
    anchor.y = Number(style.getPropertyValue('--anchor-y')) || 0.4;
  };

  stage.onResize((width, height) => {
    // Rects, because offsets are rounded. The ratio undoes any scale on a parent.
    const outer = host.getBoundingClientRect();
    const box = frame.getBoundingClientRect();
    const ratio = width / outer.width || 1;
    const left = (box.left - outer.left) * ratio;
    const top = (box.top - outer.top) * ratio;
    const boxWidth = box.width * ratio;
    const boxHeight = box.height * ratio;

    home.scale = METRES_HIGH / boxHeight;
    home.x = (width / 2 - left - boxWidth / 2) * home.scale;
    home.y = (top + boxHeight * (1 - FLOOR) - height / 2) * home.scale;
    hotspots.forEach(({ at }, i) => {
      const place = placeOnStill(at);
      resting[i].x = left + place.left * boxWidth;
      resting[i].y = top + place.top * boxHeight;
    });
    readAnchor();
    Object.assign(view, aimAt(focused));
    aim(camera, view, width, height);
    changed = true;
  });

  const setTurned = (next: boolean) => {
    if (next === turned) return;
    turned = next;
    onTurned(next);
  };

  /** The visitor decides now: whatever was turning the machine stops. */
  const takeOver = () => {
    arrival?.kill();
    speed = 0;
    goal = null;
  };

  const turnTo = (angle: number) => {
    takeOver();
    goal = angle + Math.round((yaw - angle) / FULL_TURN) * FULL_TURN;
    changed = true;
  };

  const step = (angle: number) => {
    turnTo((goal ?? yaw) + angle);
    onGrab();
    setTurned(true);
  };

  const reset = () => {
    turnTo(0);
    setTurned(false);
  };

  const listen = <K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ) => {
    target.addEventListener(type, handler);
    cleanups.push(() => target.removeEventListener(type, handler));
  };

  const takeInput = (radius: number) => {
    let grip: { id: number; x: number; moved: boolean; time: number } | null = null;

    listen(turntable, 'pointerdown', (event) => {
      if (grip || event.button !== 0) return;
      grip = { id: event.pointerId, x: event.clientX, moved: false, time: event.timeStamp };
      turntable.setPointerCapture(event.pointerId);
      if (speed) takeOver();
    });
    listen(turntable, 'pointermove', (event) => {
      if (grip?.id !== event.pointerId) return;
      const distance = event.clientX - grip.x;
      if (!grip.moved) {
        if (Math.abs(distance) < DRAG_START) return;
        grip.moved = true;
        held = true;
        takeOver();
        onGrab();
      } else {
        // The front of the ring stays under the finger.
        const angle = (distance * view.scale) / radius;
        const seconds = Math.max(event.timeStamp - grip.time, 1) / 1000;
        yaw += angle;
        speed = THREE.MathUtils.lerp(speed, angle / seconds, 0.35);
        changed = true;
        setTurned(true);
      }
      grip.x = event.clientX;
      grip.time = event.timeStamp;
    });
    const letGo = (event: PointerEvent) => {
      if (grip?.id !== event.pointerId) return;
      const stoppedFirst = event.timeStamp - grip.time > 90;
      speed = stoppedFirst ? 0 : THREE.MathUtils.clamp(speed, -FASTEST, FASTEST);
      grip = null;
      held = false;
    };
    listen(turntable, 'pointerup', letGo);
    listen(turntable, 'pointercancel', letGo);
    const startAgain = () => {
      onGrab();
      reset();
    };
    listen(turntable, 'dblclick', startAgain);
    listen(turntable, 'keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Home') startAgain();
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        step(event.key === 'ArrowRight' ? KEY_STEP : -KEY_STEP);
      } else return;
      event.preventDefault();
    });

    // The camera leans a little towards the mouse.
    const area = host.parentElement ?? host;
    listen(area, 'pointermove', (event) => {
      if (event.pointerType !== 'mouse' || held) return;
      const rect = area.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    });
    listen(area, 'pointerleave', () => {
      pointer.x = 0;
      pointer.y = 0;
    });
  };

  const placeMarkers = () => {
    hotspots.forEach(({ at }, i) => {
      const marker = markers[i];
      if (!marker) return;
      const point = project(at, yaw, view.eye);
      const x = size.width / 2 + (point.x - view.x) / view.scale;
      const y = size.height / 2 - (point.y - view.y) / view.scale;
      const inside = x > 0 && x < size.width && y > 0 && y < size.height;
      marker.style.transform = `translate(${x - resting[i].x}px, ${y - resting[i].y}px)`;
      marker.style.visibility = inside ? '' : 'hidden';
      marker.toggleAttribute('data-behind', Math.cos(REST_YAW + yaw + facing[i]) < -0.1);
    });
  };

  /** Tells screen readers where the machine stopped. Not on the way: they would read every number. */
  let told = 0;
  const tell = () => {
    if (told === yaw || goal !== null || held || speed || arrival?.isActive()) return;
    told = yaw;
    const degrees = Math.round(THREE.MathUtils.radToDeg(Math.atan2(Math.sin(yaw), Math.cos(yaw))));
    turntable.setAttribute('aria-valuenow', String(degrees));
    turntable.setAttribute('aria-valuetext', words.degrees(degrees));
  };

  const ease = (from: number, to: number, rate: number, delta: number) => {
    if (Math.abs(to - from) < 0.0001) return to;
    changed = true;
    return damp(from, to, rate, delta);
  };

  const run = (machine: THREE.Object3D) => {
    const set = dressStage(stage, machine);
    cleanups.push(set.dispose);
    const shape = measure(machine, hotspots);
    facing = shape.facing;
    const radius = Math.max(0.5, shape.reach) + 0.06;
    const ring = createRing(radius, getComputedStyle(host).getPropertyValue('--ring'));
    ring.draw(0);
    set.table.add(ring.mesh);
    takeInput(radius);

    stage.onFrame((_, delta) => {
      if (goal !== null) {
        yaw = ease(yaw, goal, 5, delta);
        if (yaw === goal) goal = null;
      } else if (!held && speed) {
        yaw += speed * delta;
        speed = Math.abs(speed) < 0.03 ? 0 : damp(speed, 0, 2.4, delta);
        changed = true;
      }

      tell();

      const target = aimAt(focused);
      view.x = ease(view.x, target.x, 4, delta);
      view.y = ease(view.y, target.y, 4, delta);
      // In thousandths, so that `ease` stops at the right moment.
      view.scale = ease(view.scale * 1000, target.scale * 1000, 4, delta) / 1000;
      view.eye.x = ease(view.eye.x, target.eye.x, 4, delta);
      view.eye.y = ease(view.eye.y, target.eye.y, 4, delta);
      view.eye.z = ease(view.eye.z, target.eye.z, 4, delta);
      if (!changed) return false;

      changed = false;
      set.turn(yaw);
      aim(camera, view, size.width, size.height);
      placeMarkers();
      return true;
    });

    // Shows once that the machine turns: the ring draws itself, the machine swings out and back.
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1)?.isIntersecting) return;
        seen.disconnect();
        const reveal = { ring: 0, yaw: 0 };
        const drawing = gsap.to(reveal, {
          ring: 1,
          duration: 1.6,
          delay: 0.35,
          ease: 'power2.inOut',
          onUpdate() {
            ring.draw(reveal.ring);
            changed = true;
          },
        });
        cleanups.push(() => drawing.kill());
        if (goal !== null || turned || focused !== null) return;
        arrival = gsap
          .timeline({
            delay: 0.45,
            onUpdate() {
              yaw = reveal.yaw;
              changed = true;
            },
          })
          .to(reveal, { yaw: 0.6, duration: 1.2, ease: 'power2.inOut' })
          .to(reveal, { yaw: 0, duration: 1.6, ease: 'power2.inOut' });
      },
      { threshold: 0.4 },
    );
    seen.observe(host);
    cleanups.push(() => seen.disconnect());
  };

  const fail = () => {
    if (!disposed) onFail();
  };
  // The canvas goes away with the viewer, so this needs no cleaning up.
  renderer.domElement.addEventListener('webglcontextlost', fail);

  loadModel(model, stage.quality)
    .then(async (machine) => {
      if (disposed) return disposeObject(machine);
      run(machine);
      await renderer.compileAsync(scene, camera);
      if (disposed) return;
      stage.start();
      onReady();
    })
    .catch((error: unknown) => {
      console.error(error);
      fail();
    });

  return {
    focus(index) {
      focused = index;
      changed = true;
      if (index === null) return;
      readAnchor();
      // Turns the part to the front, a little to the left so its depth stays visible.
      turnTo(-0.2 - REST_YAW - facing[index]);
      setTurned(true);
    },
    turn: (direction) => step(direction * BUTTON_STEP),
    reset,
    dispose() {
      disposed = true;
      arrival?.kill();
      cleanups.forEach((cleanup) => cleanup());
      stage.dispose();
      // The markers go back to their places on the still.
      markers.forEach((marker) => {
        marker?.style.removeProperty('transform');
        marker?.style.removeProperty('visibility');
        marker?.removeAttribute('data-behind');
      });
    },
  };
}

/**
 * Reads two things from the shape: how far it reaches from its middle, in metres, and which way each
 * hotspot faces, in radians from the front. A position alone does not tell: a tilted screen close to
 * the middle still faces the front.
 */
function measure(machine: THREE.Object3D, hotspots: readonly Hotspot[]) {
  let reach = 0;
  const spots = hotspots.map(({ at }) => ({ at: new THREE.Vector3(...at), out: new THREE.Vector3() }));
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  machine.updateWorldMatrix(false, true);
  machine.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const attributes = (object.geometry as THREE.BufferGeometry).attributes;
    for (let i = 0; i < attributes.position.count; i++) {
      point.fromBufferAttribute(attributes.position, i).applyMatrix4(object.matrixWorld);
      reach = Math.max(reach, Math.hypot(point.x, point.z));
      for (const { at, out } of spots) {
        if (!attributes.normal || at.distanceToSquared(point) > AROUND ** 2) continue;
        out.add(normal.fromBufferAttribute(attributes.normal, i).transformDirection(object.matrixWorld));
      }
    }
  });
  const facing = spots.map(({ at, out }) => {
    // The position decides for parts that face up, whose surface points to no side.
    out.normalize().addScaledVector(at, 0.5);
    return Math.atan2(out.x, out.z);
  });
  return { reach, facing };
}
