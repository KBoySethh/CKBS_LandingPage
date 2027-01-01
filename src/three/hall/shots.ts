/**
 * The camera of the hall. It always looks straight at the back wall and only travels, like a camera
 * on rails with a shift lens. The light wall therefore stays a perfect rectangle on screen, which is
 * what lets CSS draw the same hall before the 3D is ready.
 *
 * Metres. x to the right, y up from the floor, z to the viewer. The first machine stands at 0, 0, 0.
 */

/** Metres of height in view for every metre of distance. A 38.6 degree lens. */
export const SPAN = 0.7;
export const FOV = (Math.atan(SPAN / 2) * 360) / Math.PI;

/** From the first machine to the light wall. */
export const GAP = 3;
/** How far the shutter hangs in front of the light wall. */
export const SHUTTER_GAP = 0.2;

/** Where the machines stand. A dust cover lies about 1.4 m wide on the floor. */
export const CAST = [
  { x: 0, z: 0, yaw: -0.42 },
  { x: 1.48, z: -0.25, yaw: 0.3 },
  { x: 2.92, z: 0, yaw: -0.5 },
] as const;
/** From the middle of the outer machines to the end of the row. */
const HALF_MACHINE = 0.74;

/** Part of the stage in CSS pixels, from its top left corner. */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The composition, measured from the HTML so that CSS decides it. */
export interface Layout {
  width: number;
  height: number;
  /** The visible light in the first shot: from under the shutter to the floor. */
  light: Box;
  /** The first machine in the first shot. The bottom edge is where it stands. */
  machine: Box;
  /** Room for the three machines in the second shot. */
  row: Box;
  /** Real heights of the machines in the hall, one to three. */
  heights: readonly number[];
}

export interface Shot {
  x: number;
  y: number;
  /** To the light wall. */
  distance: number;
  /** Moves the picture up, as a share of the screen height. */
  shift: number;
  /** Sides of the light wall. */
  left: number;
  right: number;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The headline on the light wall, one machine in front of it. */
export function arrival({ width, height, light, machine, heights }: Layout): Shot {
  const near = (heights[0] * height) / (SPAN * machine.height);
  const distance = near + GAP;
  const floorLine = 0.5 - (light.top + light.height) / height;
  const feet = 0.5 - (machine.top + machine.height) / height;
  const y = (SPAN * (floorLine - feet)) / (1 / near - 1 / distance);
  const metre = (SPAN * near) / height;
  const x = -(machine.left + machine.width / 2 - width / 2) * metre;
  // The light reaches past both sides of the screen.
  const half = ((SPAN * distance) / 2) * (width / height) * 1.05;
  return { x, y, distance, shift: floorLine + y / (SPAN * distance), left: x - half, right: x + half };
}

/** The ends of the row, and the light wall behind it with a metre to spare on both sides. */
function measureRow({ heights }: Layout) {
  const left = -HALF_MACHINE;
  const right = CAST[heights.length - 1].x + HALF_MACHINE;
  const middle = (left + right) / 2;
  const light = Math.max(5.4, right - left + 2) / 2;
  return { wide: right - left, middle, light: { left: middle - light, right: middle + light } };
}

/** All the machines. On a tall screen the camera travels along the row while `hold` goes from 0 to 1. */
export function lineup(layout: Layout, hold: number): Shot {
  const { width, height, row, heights } = layout;
  const { wide, middle, light } = measureRow(layout);
  let near = (Math.max(...heights) * height) / (SPAN * Math.max(row.height, height * 0.2));
  if (width > height) near = Math.max(near, (wide * height) / (SPAN * row.width));
  const reach = Math.max(0, (wide - (SPAN * near * row.width) / height) / 2);
  const y = 0.95;
  return {
    x: middle + mix(-reach, reach, hold),
    y,
    distance: near + GAP,
    shift: 0.5 - (row.top + row.height) / height + y / (SPAN * near),
    ...light,
  };
}

/** So close to the light that nothing else is left on screen. */
export function inside(layout: Layout, lightHeight: number): Shot {
  const { width, height, heights } = layout;
  const { left, right } = measureRow(layout).light;
  // Between the last two machines, or past the only one.
  const last = CAST[heights.length - 1].x;
  const x = heights.length > 1 ? (CAST[heights.length - 2].x + last) / 2 : last + HALF_MACHINE;
  const fills = Math.min(lightHeight, (2 * Math.min(x - left, right - x) * height) / width) / SPAN;
  // The second limit is past the machines.
  return { x, y: lightHeight / 2, distance: Math.min(fills * 0.98, GAP * 0.9), shift: 0, left, right };
}

/** Distances are mixed by ratio, so the speed of the move looks even. */
export function between(a: Shot, b: Shot, t: number): Shot {
  return {
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    distance: Math.exp(mix(Math.log(a.distance), Math.log(b.distance), t)),
    shift: mix(a.shift, b.shift, t),
    left: mix(a.left, b.left, t),
    right: mix(a.right, b.right, t),
  };
}
