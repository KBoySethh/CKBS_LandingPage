import * as THREE from 'three';
import { CAST, GAP, SHUTTER_GAP } from './shots';

const COLORS = {
  hall: new THREE.Color('#010a16'),
  light: new THREE.Color('#1662cc'),
  glow: new THREE.Color('#78baff'),
  canopyTop: new THREE.Color('#010a16'),
  canopyEdge: new THREE.Color('#021024'),
  accent: new THREE.Color('#3d9bff'),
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
  uniform vec4 uOpening; // left, right, height of the light, bottom of the canopy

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
    float glow = 0.28 * exp(-away * 2.2) + 0.08 * exp(-away * 0.55);

    vec3 color = uHall + uLight * glow;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb = dither(gl_FragColor.rgb);
  }
`;

// Calm dark Sky Blue canopy framing the top of the horizon, with a soft luminous edge.
const canopyShader = /* glsl */ `
  ${shared}
  uniform vec3 uCanopyTop;
  uniform vec3 uCanopyEdge;
  uniform vec3 uAccent;
  uniform float uBar;
  uniform float uTop;
  void main() {
    float up = vWorld.y - uOpening.w;
    float edge = 1.0 - smoothstep(0.0, max(uBar * 0.45, 0.006), up);
    vec3 canopy = mix(uCanopyEdge, uCanopyTop, clamp(up / max(uTop - uOpening.w, 0.1), 0.0, 1.0));
    vec3 color = mix(canopy, uAccent, edge * 0.65);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb = dither(gl_FragColor.rgb);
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
    float polish = 0.78 + 0.22 * noise(vWorld.xz * vec2(1.4, 0.8)) - 0.06 * noise(vWorld.xz * 7.0);

    // The horizon light in the polished floor: follow the ray to where it lands on the wall.
    float t = fromWall / max(toEye.z, 0.05);
    float landX = vWorld.x - toEye.x * t;
    float landY = toEye.y * t;
    float blur = 0.04 + 0.3 * fromWall;
    float mirrored = soft(landX - uOpening.x, blur) * soft(uOpening.y - landX, blur) * soft(uOpening.w - landY, blur);
    float grazing = pow(1.0 - normalize(toEye).y, 5.0);
    float gloss = (0.045 + 0.72 * grazing) * polish;

    // Horizon light spill on the floor, and soft ambient occlusion under each machine.
    float spill = 0.3 * (1.0 - fromWall / sqrt(fromWall * fromWall + uOpening.w * uOpening.w));
    spill *= soft(vWorld.x - uOpening.x, 0.25 + fromWall * 0.5) * soft(uOpening.y - vWorld.x, 0.25 + fromWall * 0.5);
    float shade = 1.0;
    for (int i = 0; i < 3; i++) {
      vec2 off = vWorld.xz - uMachines[i].xy;
      float reach = max(off.y, 0.0);
      off.y = off.y > 0.0 ? off.y * 0.42 : off.y;
      shade *= 1.0 - 0.8 * exp(-dot(off, off) / (0.42 + 0.12 * reach)) * uMachines[i].z;
    }

    // Real-time reflection of the 3D machines in the smooth dark floor.
    vec2 uv = gl_FragCoord.xy / uPixels;
    float rough = clamp(0.002 + 0.01 * (vWorld.z + 0.4), 0.002, 0.028);
    float turn = hash(gl_FragCoord.xy) * 6.283;
    vec4 mirror = vec4(0.0);
    for (int i = 0; i < 10; i++) {
      float r = sqrt((float(i) + 0.5) / 10.0);
      float a = float(i) * 2.4 + turn;
      mirror += texture2D(uMirror, uv + vec2(cos(a), sin(a) * 2.2) * r * rough);
    }
    mirror /= 10.0;

    vec3 color = uHall * (0.88 + 0.24 * noise(vWorld.xz * 4.0));
    color += uLight * spill * shade;
    color += (uLight * mirrored * (1.0 - mirror.a) + mirror.rgb) * gloss;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb = dither(gl_FragColor.rgb);
  }
`;

/**
 * The reflective floor, back horizon frame and clean canopy. The Sky Blue light
 * backdrop behind the machines comes from the stage layer behind the canvas.
 */
export function createRoom(mirror: THREE.Texture, machineCount: number) {
  const opening = { value: new THREE.Vector4(-3, 3, 2.5, 2.5) };
  const common = {
    uHall: { value: COLORS.hall },
    uLight: { value: COLORS.light },
    uOpening: opening,
  };
  const canopyUniforms = {
    uCanopyTop: { value: COLORS.canopyTop },
    uCanopyEdge: { value: COLORS.canopyEdge },
    uAccent: { value: COLORS.accent },
    uBar: { value: 0.02 },
    uTop: { value: 3 },
  };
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

  const frameWall = paint(wallShader);
  const [leftWall, rightWall, lintel] = [add(frameWall), add(frameWall), add(frameWall)];
  const canopy = add(paint(canopyShader, canopyUniforms));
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
    /** Fixed once the first shot is known: metres up to the canopy edge and the ceiling above it. */
    setShutter(bottom: number, top: number, _slatHeight: number, barHeight: number) {
      opening.value.z = opening.value.w = bottom;
      canopyUniforms.uBar.value = barHeight;
      canopyUniforms.uTop.value = top;
    },
    setSides(left: number, right: number) {
      opening.value.x = left;
      opening.value.y = right;
      const width = right - left;
      const middle = (left + right) / 2;
      const { w: bottom } = opening.value;
      const lintelAt = canopyUniforms.uTop.value + 0.42;

      leftWall.position.set(left - BIG / 2, BIG / 2, front);
      rightWall.position.set(right + BIG / 2, BIG / 2, front);
      leftWall.scale.set(BIG, BIG, 1);
      rightWall.scale.set(BIG, BIG, 1);
      lintel.position.set(middle, lintelAt + BIG / 2, front);
      lintel.scale.set(width, BIG, 1);
      canopy.position.set(middle, (bottom + lintelAt) / 2, -GAP + SHUTTER_GAP);
      canopy.scale.set(width, lintelAt - bottom, 1);
      for (const [mesh, x] of [[leftJamb, left], [rightJamb, right]] as const) {
        mesh.position.set(x, lintelAt / 2, -GAP + REVEAL / 2);
        mesh.scale.set(REVEAL, lintelAt, 1);
      }
    },
  };
}
