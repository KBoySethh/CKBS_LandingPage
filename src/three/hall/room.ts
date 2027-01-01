import * as THREE from 'three';
import { CAST, GAP, SHUTTER_GAP } from './shots';

const COLORS = {
  hall: new THREE.Color('#020617'),
  light: new THREE.Color('#1455db'),
  glow: new THREE.Color('#78c2ff'),
  copper: new THREE.Color('#f06423'),
};

const REVEAL = 0.34;

const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const shared = /* glsl */ `
  varying vec3 vWorld;
  uniform vec3 uHall;
  uniform vec3 uLight;
  uniform vec4 uOpening; // left, right, height of the light, bottom of the shutter

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  // Dark gradients show steps without a little noise.
  vec3 dither(vec3 color) {
    return color + (hash(gl_FragCoord.xy) - 0.5) / 180.0;
  }
`;

const wallShader = /* glsl */ `
  ${shared}
  void main() {
    float dx = max(max(uOpening.x - vWorld.x, vWorld.x - uOpening.y), 0.0);
    float dy = max(vWorld.y - uOpening.w, 0.0);
    float away = length(vec2(dx, dy));
    float glow = 0.3 * exp(-away * 2.6) + 0.07 * exp(-away * 0.7);
    // Steel cladding: every rib catches the light on the side that faces it.
    float rib = fract(vWorld.x / 0.32);
    float side = vWorld.x < (uOpening.x + uOpening.y) * 0.5 ? rib : 1.0 - rib;
    float shade = 0.55 + 0.75 * smoothstep(0.72, 0.8, side) - 0.3 * smoothstep(0.94, 1.0, side);
    gl_FragColor = vec4(uHall + uLight * glow * shade, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb = dither(gl_FragColor.rgb);
  }
`;

// Written in screen colours, with the same steps as .slats in Story.module.css.
const shutterShader = /* glsl */ `
  ${shared}
  uniform float uSlat;
  uniform float uBar;
  uniform float uTop;
  void main() {
    float up = vWorld.y - uOpening.w;
    float at = 1.0 - fract((up - uBar) / uSlat);
    vec3 slat = mix(vec3(0.024, 0.067, 0.180), vec3(0.043, 0.122, 0.302), at / 0.88);
    float soft = fwidth(up / uSlat);
    slat = mix(slat, vec3(0.008, 0.024, 0.090), smoothstep(0.88 - soft, 0.88 + soft, at));
    vec3 color = up < uBar ? vec3(0.941, 0.392, 0.137) : slat;
    // The box the shutter rolls into.
    if (vWorld.y > uTop) color = vec3(0.016, 0.047, 0.145);
    gl_FragColor = vec4(color, 1.0);
  }
`;

const revealShader = /* glsl */ `
  ${shared}
  uniform vec3 uGlow;
  void main() {
    float deep = smoothstep(${(-GAP + REVEAL).toFixed(2)}, ${(-GAP).toFixed(2)}, vWorld.z);
    gl_FragColor = vec4(mix(uLight * 0.45, mix(uLight, uGlow, 0.45), deep), 1.0);
    #include <colorspace_fragment>
  }
`;

const floorShader = /* glsl */ `
  ${shared}
  uniform vec3 uMachines[3]; // x, z, 1 when a machine stands there
  uniform sampler2D uMirror;
  uniform vec2 uPixels;

  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float soft(float edge, float blur) {
    return smoothstep(-blur, blur, edge);
  }

  void main() {
    vec3 toEye = cameraPosition - vWorld;
    float fromWall = vWorld.z + ${GAP.toFixed(1)};
    float polish = 0.72 + 0.28 * noise(vWorld.xz * vec2(1.7, 0.9)) - 0.12 * noise(vWorld.xz * 9.0);

    // The light wall in the polished floor: follow the ray to where it lands on the wall.
    float t = fromWall / max(toEye.z, 0.05);
    float landX = vWorld.x - toEye.x * t;
    float landY = toEye.y * t;
    float blur = 0.04 + 0.32 * fromWall;
    float mirrored = soft(landX - uOpening.x, blur) * soft(uOpening.y - landX, blur) * soft(uOpening.w - landY, blur);
    float grazing = pow(1.0 - normalize(toEye).y, 5.0);
    float gloss = (0.04 + 0.7 * grazing) * polish;

    // Light lying on the floor, and the shade the machines cast towards the viewer.
    float spill = 0.27 * (1.0 - fromWall / sqrt(fromWall * fromWall + uOpening.w * uOpening.w));
    spill *= soft(vWorld.x - uOpening.x, 0.2 + fromWall * 0.5) * soft(uOpening.y - vWorld.x, 0.2 + fromWall * 0.5);
    float shade = 1.0;
    for (int i = 0; i < 3; i++) {
      vec2 off = vWorld.xz - uMachines[i].xy;
      float reach = max(off.y, 0.0);
      off.y = off.y > 0.0 ? off.y * 0.42 : off.y;
      shade *= 1.0 - 0.8 * exp(-dot(off, off) / (0.42 + 0.12 * reach)) * uMachines[i].z;
    }

    // The machines in the floor, blurrier the closer they come to the viewer.
    vec2 uv = gl_FragCoord.xy / uPixels;
    float rough = clamp(0.002 + 0.011 * (vWorld.z + 0.4), 0.002, 0.03);
    float turn = hash(gl_FragCoord.xy) * 6.283;
    vec4 mirror = vec4(0.0);
    for (int i = 0; i < 10; i++) {
      float r = sqrt((float(i) + 0.5) / 10.0);
      float a = float(i) * 2.4 + turn;
      mirror += texture2D(uMirror, uv + vec2(cos(a), sin(a) * 2.2) * r * rough);
    }
    mirror /= 10.0;

    vec3 color = uHall * (0.8 + 0.4 * noise(vWorld.xz * 5.0));
    color += uLight * spill * shade;
    color += (uLight * mirrored * (1.0 - mirror.a) + mirror.rgb) * gloss;

    // Joints between the concrete slabs.
    vec2 slab = abs(fract(vWorld.xz / vec2(2.4, 2.0) + vec2(0.29, 0.1)) - 0.5) * vec2(2.4, 2.0);
    vec2 thin = fwidth(vWorld.xz);
    vec2 joint = 1.0 - smoothstep(vec2(0.004), vec2(0.006) + thin, slab);
    color *= 1.0 - 0.5 * max(joint.x, joint.y) * smoothstep(0.5, 0.05, max(thin.x, thin.y));

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb = dither(gl_FragColor.rgb);
  }
`;

/**
 * The floor, the back wall and the rolled-up shutter. The light wall itself is a hole in the canvas:
 * the page behind it is blue, so the light is always exactly the blue of the section that follows.
 */
export function createRoom(mirror: THREE.Texture, machineCount: number) {
  const opening = { value: new THREE.Vector4(-3, 3, 2.5, 2.5) };
  const common = { uHall: { value: COLORS.hall }, uLight: { value: COLORS.light }, uOpening: opening };
  const slat = { uSlat: { value: 0.1 }, uBar: { value: 0.02 }, uTop: { value: 3 } };
  const floorUniforms = {
    uMachines: { value: CAST.map(({ x, z }, i) => new THREE.Vector3(x, z, i < machineCount ? 1 : 0)) },
    uMirror: { value: mirror },
    uPixels: { value: new THREE.Vector2(1, 1) },
  };

  const plane = new THREE.PlaneGeometry();
  const paint = (fragmentShader: string, uniforms = {}, side: THREE.Side = THREE.FrontSide) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...common, ...uniforms }, side });

  const group = new THREE.Group();
  const add = (material: THREE.Material) => {
    const mesh = new THREE.Mesh(plane, material);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };

  const steel = paint(wallShader);
  const [leftWall, rightWall, lintel] = [add(steel), add(steel), add(steel)];
  const shutter = add(paint(shutterShader, slat));
  const jamb = paint(revealShader, { uGlow: { value: COLORS.glow } }, THREE.DoubleSide);
  const [leftJamb, rightJamb] = [add(jamb), add(jamb)];
  const floor = add(paint(floorShader, floorUniforms));

  floor.rotation.x = -Math.PI / 2;
  floor.scale.set(60, 24, 1);
  floor.position.z = 12 - GAP;
  leftJamb.rotation.y = rightJamb.rotation.y = Math.PI / 2;
  const front = -GAP + REVEAL;
  const BIG = 30;

  return {
    group,
    floorUniforms,
    /** Fixed once the first shot is known: metres up to the shutter's edge and to the box above it. */
    setShutter(bottom: number, top: number, slatHeight: number, barHeight: number) {
      opening.value.z = opening.value.w = bottom;
      slat.uSlat.value = slatHeight;
      slat.uBar.value = barHeight;
      slat.uTop.value = top;
    },
    setSides(left: number, right: number) {
      opening.value.x = left;
      opening.value.y = right;
      const width = right - left;
      const middle = (left + right) / 2;
      const { w: bottom } = opening.value;
      const lintelAt = slat.uTop.value + 0.42;

      leftWall.position.set(left - BIG / 2, BIG / 2, front);
      rightWall.position.set(right + BIG / 2, BIG / 2, front);
      leftWall.scale.set(BIG, BIG, 1);
      rightWall.scale.set(BIG, BIG, 1);
      lintel.position.set(middle, lintelAt + BIG / 2, front);
      lintel.scale.set(width, BIG, 1);
      shutter.position.set(middle, (bottom + lintelAt) / 2, -GAP + SHUTTER_GAP);
      shutter.scale.set(width, lintelAt - bottom, 1);
      for (const [mesh, x] of [[leftJamb, left], [rightJamb, right]] as const) {
        mesh.position.set(x, lintelAt / 2, -GAP + REVEAL / 2);
        mesh.scale.set(REVEAL, lintelAt, 1);
      }
    },
  };
}
