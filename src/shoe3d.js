// KADAM 3D shoe. Bundled to assets/js/shoe3d.js (see README for the one-line build).
import {
  ACESFilmicToneMapping, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, Group,
  LinearSRGBColorSpace, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator,
  Scene, TextureLoader, WebGLRenderer, BackSide, FrontSide,
} from 'three';

const PARTS = ['knit', 'bars', 'sole', 'trim'];

export async function loadGeometry(base) {
  const res = await fetch(base + 'shoe.bin');
  if (!res.ok) throw new Error('shoe.bin ' + res.status);
  const buf = await res.arrayBuffer();
  const [nv, ni] = new Uint32Array(buf, 0, 2);
  let o = 8;
  const pos = new Int16Array(buf, o, nv * 3); o += nv * 6;
  const nor = new Int8Array(buf, o, nv * 3); o += nv * 3; o += o % 2;
  const uv = new Uint16Array(buf, o, nv * 2); o += nv * 4;
  const idx = new Uint16Array(buf, o, ni);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3, true));
  g.setAttribute('normal', new BufferAttribute(nor, 3, true));
  g.setAttribute('uv', new BufferAttribute(uv, 2, true));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
}

export async function loadTextures(base, anisotropy) {
  const l = new TextureLoader();
  const names = ['mask', 'detail', 'normal', 'orm'];
  const list = await Promise.all(names.map((n) => l.loadAsync(base + n + '.webp')));
  list.forEach((t) => { t.flipY = false; t.colorSpace = LinearSRGBColorSpace; t.anisotropy = anisotropy; });
  return Object.fromEntries(names.map((n, i) => [n, list[i]]));
}

export function makeMaterial(tex) {
  const colors = Object.fromEntries(PARTS.map((p) => [p, { value: new Color('#888') }]));
  const mat = new MeshStandardMaterial({
    map: tex.detail, normalMap: tex.normal, roughnessMap: tex.orm, metalnessMap: tex.orm, aoMap: tex.orm,
    roughness: 1, metalness: 1, envMapIntensity: 1,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.maskMap = { value: tex.mask };
    PARTS.forEach((p) => { s.uniforms['c_' + p] = colors[p]; });
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D maskMap; uniform vec3 c_knit, c_bars, c_sole, c_trim;`)
      .replace('#include <map_fragment>', `
        vec3 mk = texture2D(maskMap, vMapUv).rgb;
        float rest = clamp(1. - mk.r - mk.g - mk.b, 0., 1.);
        vec3 tint = (c_knit*mk.r + c_bars*mk.g + c_sole*mk.b + c_trim*rest) / max(mk.r+mk.g+mk.b+rest, .001);
        diffuseColor.rgb = tint * texture2D(map, vMapUv).r * 2.;`);
  };
  mat.userData.colors = colors;
  return mat;
}

// A small photo studio: dark walls, a large overhead softbox, two side strips.
export function studioEnv(renderer) {
  const s = new Scene();
  const box = new BoxGeometry();
  const add = (color, power, size, at, side) => {
    const m = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: side ?? FrontSide });
    const o = new Mesh(box, m); o.scale.set(...size); o.position.set(...at); s.add(o);
  };
  add('#ffffff', 0.32, [12, 8, 12], [0, 1, 0], BackSide);
  add('#fff6f0', 9, [5, 0.1, 3], [0.5, 4.6, 0.5]);
  add('#ffffff', 5, [0.1, 3.4, 2], [-5.4, 1.4, 1.5]);
  add('#ffffff', 6, [0.1, 3.4, 1.4], [5.4, 1.6, -1]);
  add('#ffffff', 2.2, [5, 2, 0.1], [0, 1.4, 5.6]);
  const gen = new PMREMGenerator(renderer);
  const env = gen.fromScene(s, 0.02).texture;
  gen.dispose();
  return env;
}

export function makeRenderer(opts) {
  const r = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', ...opts });
  r.toneMapping = ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  return r;
}

export function makeLights() {
  const g = new Group();
  const key = new DirectionalLight('#fff4ec', 1.5); key.position.set(1.5, 3, 2.5);
  const rim = new DirectionalLight('#ffffff', 1.6); rim.position.set(-2.5, 1.5, -2.5);
  g.add(key, rim);
  g.userData = { key, rim };
  return g;
}

export async function createShoe({ base }) {
  const renderer = makeRenderer();
  const canvas = renderer.domElement;
  const [geo, tex] = await Promise.all([
    loadGeometry(base),
    loadTextures(base, Math.min(8, renderer.capabilities.getMaxAnisotropy())),
  ]);
  const scene = new Scene();
  scene.environment = studioEnv(renderer);
  scene.add(makeLights());
  const mat = makeMaterial(tex);
  const mesh = new Mesh(geo, mat);
  const pivot = new Group(); pivot.add(mesh); scene.add(pivot);
  const cam = new PerspectiveCamera(24, 1, 0.1, 30);
  cam.position.z = 6.4;

  const colors = mat.userData.colors;
  const goal = Object.fromEntries(PARTS.map((p) => [p, new Color()]));
  const pose = { rx: 0, ry: 0, rz: 0, x: 0, y: 0, s: 1 };
  let w = 0, h = 0, unitX = 1;

  return {
    canvas, pose,
    colors(c, now) {
      PARTS.forEach((p) => { if (c[p]) { goal[p].set(c[p]); if (now) colors[p].value.copy(goal[p]); } });
    },
    resize(cw, ch, dpr) {
      if (!cw || !ch) return;
      w = cw; h = ch;
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      const viewH = 2 * cam.position.z * Math.tan((cam.fov * Math.PI) / 360);
      unitX = viewH * cam.aspect;
      pivot.userData.viewH = viewH;
    },
    // pose.s is the share of the view width the shoe should fill. x and y are shares of the view.
    render(ease) {
      let moving = false;
      PARTS.forEach((p) => {
        const c = colors[p].value, g = goal[p];
        if (Math.abs(c.r - g.r) + Math.abs(c.g - g.g) + Math.abs(c.b - g.b) > 0.002) { c.lerp(g, ease); moving = true; } else c.copy(g);
      });
      pivot.scale.setScalar((pose.s * unitX) / 2);
      pivot.position.set(pose.x * unitX, pose.y * (pivot.userData.viewH || 1), 0);
      pivot.rotation.set(pose.rx, pose.ry, pose.rz, 'XYZ');
      renderer.render(scene, cam);
      return moving;
    },
  };
}
