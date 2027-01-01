import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';

const STEPS = 144;

/** The turntable: a thin ring on the floor with a tick every 5 degrees and a long one at the front. */
export function createRing(radius: number, color: string) {
  const lines: number[] = [];
  const at = (step: number, r: number) => {
    const angle = (step / STEPS) * Math.PI * 2;
    return [Math.sin(angle) * r, 0, Math.cos(angle) * r];
  };
  for (let step = 0; step < STEPS; step++) {
    lines.push(...at(step, radius), ...at(step + 1, radius));
    if (step % 2) continue;
    const length = step === 0 ? 0.085 : step % 12 === 0 ? 0.045 : 0.02;
    lines.push(...at(step, radius), ...at(step, radius + length));
  }

  const geometry = new LineSegmentsGeometry().setPositions(lines);
  const count = geometry.instanceCount;
  const material = new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: 1.6 });
  material.toneMapped = false;
  const mesh = new LineSegments2(geometry, material);
  mesh.position.y = 0.004;
  mesh.frustumCulled = false;

  return {
    mesh,
    /** How much of the ring is drawn, from 0 to 1. */
    draw(share: number) {
      geometry.instanceCount = Math.round(count * share);
    },
  };
}
