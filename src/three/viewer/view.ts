import type * as THREE from 'three';
import { EYE } from '../../components/machine/stills';

/** What a canvas shows, measured in metres on the upright plane through the middle of the machine. */
export interface View {
  /** The middle of the canvas. */
  x: number;
  y: number;
  /** Metres in one CSS pixel. */
  scale: number;
  eye: { x: number; y: number; z: number };
}

export const createView = (): View => ({ x: 0, y: 0, scale: 0.002, eye: { ...EYE } });

/**
 * Points the camera straight ahead and crops its picture to `view`, like a shift lens: uprights stay
 * upright, and the middle of the machine keeps its place when the camera moves.
 */
export function aim(camera: THREE.PerspectiveCamera, view: View, width: number, height: number) {
  const { x, y, scale, eye } = view;
  const near = 0.1;
  const shrink = near / eye.z;
  camera.position.set(eye.x, eye.y, eye.z);
  camera.projectionMatrix.makePerspective(
    (x - (width / 2) * scale - eye.x) * shrink,
    (x + (width / 2) * scale - eye.x) * shrink,
    (y + (height / 2) * scale - eye.y) * shrink,
    (y - (height / 2) * scale - eye.y) * shrink,
    near,
    40,
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
