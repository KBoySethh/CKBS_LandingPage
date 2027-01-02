import * as THREE from 'three';

const SIZE = 2.4; // metres
const PIXELS = 512;

const corners = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * The soft shadow where a machine meets the floor. It is photographed once from under the floor and
 * blurred, so it costs nothing while the machine turns. Add the result next to the machine.
 *
 * Call it before the machine is added to a scene: the machine is moved out of its parent.
 */
export function createContactShadow(renderer: THREE.WebGLRenderer, machine: THREE.Object3D) {
  const options = { depthBuffer: true, type: THREE.HalfFloatType };
  const photo = new THREE.WebGLRenderTarget(PIXELS, PIXELS, options);
  const half = new THREE.WebGLRenderTarget(PIXELS, PIXELS, options);
  const result = new THREE.WebGLRenderTarget(PIXELS, PIXELS);

  // Red: what almost touches the floor. Green: everything above it.
  const footprint = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying float vHeight;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vHeight = world.y;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vHeight;
      void main() {
        gl_FragColor = vec4(1.0 - smoothstep(0.0, 0.14, vHeight), 1.0 - smoothstep(0.0, 2.2, vHeight), 0.0, 1.0);
      }
    `,
  });
  const blur = new THREE.ShaderMaterial({
    depthTest: false,
    uniforms: { source: { value: null }, along: { value: new THREE.Vector2() }, last: { value: false } },
    vertexShader: corners,
    fragmentShader: /* glsl */ `
      uniform sampler2D source;
      uniform vec2 along;
      uniform bool last;
      varying vec2 vUv;
      void main() {
        vec2 sum = vec2(0.0);
        float total = 0.0;
        for (int i = -20; i <= 20; i++) {
          float t = float(i) / 20.0;
          float weight = exp(-4.5 * t * t);
          sum.r += weight * texture2D(source, vUv + along * t * 0.03).r;
          sum.g += weight * texture2D(source, vUv + along * t * 0.1).g;
          total += weight;
        }
        sum /= total;
        gl_FragColor = last
          ? vec4(1.0, 1.0, 1.0, 1.0 - (1.0 - 0.75 * sum.r) * (1.0 - 0.6 * sum.g))
          : vec4(sum, 0.0, 1.0);
      }
    `,
  });

  const room = new THREE.Scene();
  room.overrideMaterial = footprint;
  room.add(machine);
  const below = new THREE.OrthographicCamera(-SIZE / 2, SIZE / 2, SIZE / 2, -SIZE / 2, 0, 4);
  below.position.y = -0.01;
  below.up.set(0, 0, 1);
  below.lookAt(0, 1, 0);
  renderer.setRenderTarget(photo);
  renderer.clear();
  renderer.render(room, below);
  room.remove(machine);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur);
  screen.frustumCulled = false;
  const pass = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, x: number, y: number) => {
    blur.uniforms.source.value = from.texture;
    blur.uniforms.along.value.set(x, y);
    blur.uniforms.last.value = to === result;
    renderer.setRenderTarget(to);
    renderer.render(screen, below);
  };
  pass(photo, half, 1, 0);
  pass(half, result, 0, 1);
  renderer.setRenderTarget(null);

  photo.dispose();
  half.dispose();
  footprint.dispose();
  blur.dispose();
  screen.geometry.dispose();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE, SIZE),
    new THREE.MeshBasicMaterial({
      map: result.texture,
      color: '#010a16',
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  shadow.rotation.x = Math.PI / 2;
  shadow.position.y = 0.002;
  shadow.renderOrder = -1;
  return { mesh: shadow, dispose: () => result.dispose() };
}
