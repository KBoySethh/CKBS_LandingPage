import * as THREE from 'three';
import { REST_YAW } from '../../components/machine/stills';
import type { Stage } from '../core/createStage';
import { createContactShadow } from '../core/contactShadow';
import { createStudio } from '../core/studio';

/** Lights a machine and stands it on the floor in the pose of its still. The stills use this too. */
export function dressStage(stage: Stage, machine: THREE.Object3D) {
  const { renderer, scene, quality } = stage;
  const studio = createStudio(renderer, scene, quality);
  studio.follow(new THREE.Vector3(0, 0.7, 0), 1.3);

  const shadow = createContactShadow(renderer, machine);
  const table = new THREE.Group();
  table.rotation.y = REST_YAW;
  table.add(shadow.mesh, machine);
  scene.add(table);

  return {
    table,
    /** Radians from the pose of the still. */
    turn(yaw: number) {
      table.rotation.y = REST_YAW + yaw;
    },
    dispose() {
      shadow.dispose();
      studio.dispose();
    },
  };
}
