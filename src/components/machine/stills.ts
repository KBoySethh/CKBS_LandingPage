import { MEDIA } from '../../animations/gsapConfig';

/**
 * How every machine picture is taken. All stills share one camera, one scale and one floor line, so
 * machines stand side by side at their true size, and the 3D viewer can take over without a jump.
 *
 * The picture is a window 2.6 m wide and high through the middle of the machine. The laser towers are about
 * 2 m high with their arm up.
 */
export const METRES_WIDE = 2.6;
export const METRES_HIGH = 2.6;

/** How far the floor line is above the bottom edge, as a share of the picture's height. */
export const FLOOR = 0.14;

/** The camera, in metres from the point on the floor under the machine. It looks straight ahead. */
export const EYE = { x: 0, y: 1.35, z: 5 } as const;

/** Radians the machine is turned to one side in its picture. */
export const REST_YAW = -0.42;

type Point = readonly [x: number, y: number, z: number];

/**
 * Where the camera sees a point of the machine on the upright plane through its middle, and how far
 * the point is in front of that plane. All in metres. `yaw` is the turn since the still was taken.
 */
export function project([x, y, z]: Point, yaw = 0, eye: { x: number; y: number; z: number } = EYE) {
  const angle = REST_YAW + yaw;
  const across = x * Math.cos(angle) + z * Math.sin(angle);
  const front = z * Math.cos(angle) - x * Math.sin(angle);
  const nearer = eye.z / (eye.z - front);
  return { x: eye.x + (across - eye.x) * nearer, y: eye.y + (y - eye.y) * nearer, front };
}

/** Where a point of the machine is in its still, as shares of the width and height from the top left. */
export function placeOnStill(at: Point) {
  const { x, y } = project(at);
  return { left: 0.5 + x / METRES_WIDE, top: 1 - FLOOR - y / METRES_HIGH };
}

/** True for visitors who asked for less movement or for less data. They get the pictures and no 3D. */
export function prefersStills() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return window.matchMedia(MEDIA.reduceMotion).matches || connection?.saveData === true;
}
