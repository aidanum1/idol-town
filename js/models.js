// 3D modeller: her şey temel şekillerden kodla kurulur, dışarıdan model ya da görsel alınmaz.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EGGS } from './data.js';

export const INK = '#1b2559';
export const ramp = (a) => { const t = new THREE.DataTexture(new Uint8Array(a), a.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
export const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp([165, 215, 250, 255]), side: THREE.DoubleSide });
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
const glass = new THREE.MeshBasicMaterial({ color: '#d8fff4', transparent: true, opacity: 0.32, depthWrite: false });
const beam = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });

const lo = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
function heartGeo() { const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.6, 0.15, -0.95, 1.25, 0, 0.5); s.bezierCurveTo(0.95, 1.25, 1.6, 0.15, 0, -0.9); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 10 }); }
// Çizgi film konturu: gövdenin normali boyunca şişirilmiş arka yüzü.
export const rim = new THREE.MeshBasicMaterial({ color: '#4a3550', side: THREE.BackSide });
rim.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.014;'); };
const BASE = {
  sph: lo(new THREE.SphereGeometry(1, 20, 16)), star: lo(new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin(i * Math.PI / 5) * (i % 2 ? 0.48 : 1), Math.cos(i * Math.PI / 5) * (i % 2 ? 0.48 : 1)))), { depth: 0.3, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 })), heart: lo(heartGeo()), cyl: lo(new THREE.CylinderGeometry(1, 1, 1, 20)), tap: lo(new THREE.CylinderGeometry(0.68, 1, 1, 18)),
  box: lo(new RoundedBoxGeometry(1, 1, 1, 2, 0.07)), cone: lo(new THREE.ConeGeometry(1, 1, 18)), roof: lo(new THREE.CylinderGeometry(0.62, 0.8, 1, 4).rotateY(Math.PI / 4)),
  cap: lo(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)), smile: lo(new THREE.TorusGeometry(1, 0.2, 6, 14, Math.PI).rotateZ(Math.PI)),
  ring: lo(new THREE.TorusGeometry(1, 0.12, 8, 28)), arch: lo(new THREE.TorusGeometry(1, 0.12, 8, 24, Math.PI)), dome: lo(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
/** Renkli parça üretir: P(şekil, renk, [x,y,z], [ölçek], [dönüş]) */
export function P(shape, color, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
  const g = typeof shape === 'string' ? BASE[shape].clone() : lo(shape), k = Array.isArray(s) ? s : [s, s, s];
  _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...k)); g.applyMatrix4(_m);
  _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([_c.r, _c.g, _c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function mesh(parts, mat = toon, shadow = true) {
  const g = mergeGeometries(parts); parts.forEach((x) => x.dispose());
  const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = shadow; return m;
}
export const drop = (o) => o?.traverse((x) => { x.geometry?.dispose(); if (x.userData.shader) x.material.dispose(); if (x.userData.own) { x.material.map.dispose(); x.material.dispose(); } });
const SKIN = '#ffd9bf', GOLD = '#ffc928';

/* ---------- hareket ---------- */
/** mod: 'walk' | 'dance' | 'idle' */
export function animate(g, t, mode) {
  const { aL, aR, lL, lR, body, head, seed, rest: A } = g.userData, x = t + seed;
  head.rotation.set(0, 0, 0); body.rotation.set(0, 0, 0); body.position.y = 0;
  lL.rotation.set(0, 0, 0); lR.rotation.set(0, 0, 0);
  const nod = z => { head.rotation.z = z; };
  if (mode === 'walk') { const s = Math.sin(x * 8) * 0.37; lL.rotation.x = s; lR.rotation.x = -s; aL.rotation.set(-s, 0, -A); aR.rotation.set(s, 0, A); nod(Math.sin(x * 4) * 0.05); body.rotation.z = Math.sin(x * 8) * 0.035; body.position.y = Math.abs(Math.sin(x * 8)) * 0.16; }
  else if (mode === 'dance') {
    const n = g.userData.move ?? Math.floor(x / 3.2) % 5, p = Math.sin(x * 6), q = Math.sin(x * 12); g.userData.turn = 0;
    lL.rotation.set(p > 0 ? -p * 0.55 : 0, 0, 0); lR.rotation.set(p < 0 ? p * 0.55 : 0, 0, 0); body.rotation.set(0, 0, p * 0.1); body.position.y = Math.abs(p) * 0.12; nod(-p * 0.09);
    if (n === 0) { aL.rotation.set(0, 0, -2.5 + p * 0.4); aR.rotation.set(0, 0, 2.5 + p * 0.4); } // iki kol havada
    else if (n === 1) { aL.rotation.set(-1.5 + q * 0.3, 0, 0.3); aR.rotation.set(-1.5 - q * 0.3, 0, -0.3); body.rotation.y = p * 0.3; } // yumruk sallama
    else if (n === 2) { aL.rotation.set(0, 0, -2.75); aR.rotation.set(0, 0, 2.75); aL.rotation.x = aR.rotation.x = -0.25; body.position.y = Math.abs(q) * 0.16; body.rotation.z = p * 0.17; } // büyük kalp
    else if (n === 3) { aL.rotation.set(0, 0, p > 0 ? -2.4 : -0.5); aR.rotation.set(0, 0, p > 0 ? 0.5 : 2.4); body.rotation.z = p * 0.16; } // yan yana nokta
    else { g.userData.turn = ((x / 3.2) % 1) * Math.PI * 2; aL.rotation.set(0, 0, -1.55); aR.rotation.set(0, 0, 1.55); } // dönüş
  }
  else if (mode === 'jump') { const p = Math.abs(Math.sin(x * 7)); body.position.y = p * 0.12; aL.rotation.set(0, 0, -2.6); aR.rotation.set(0, 0, 2.6); lL.rotation.set(0, 0, -0.35 * p); lR.rotation.set(0, 0, 0.35 * p); body.rotation.set(0, 0, 0); }
  else { const p = Math.sin(x * 2.2); lL.rotation.set(0, 0, 0); lR.rotation.set(0, 0, 0); aL.rotation.set(0, 0, -A - p * 0.05); aR.rotation.set(0, 0, seed % 3 === 0 ? 2.05 + Math.sin(x * 7) * 0.2 : A + p * 0.05); nod(Math.sin(x * 1.1) * 0.05); body.rotation.z = p * 0.02; body.position.y = p * 0.015; }
}

/* ---------- yumurta ---------- */
const PAT = {
  caylak: (a, y) => Math.hypot(((a * 5 / 6.283 + (Math.floor(y * 3.2) % 2) * 0.5) % 1) - 0.5, ((y * 3.2) % 1) - 0.5) < 0.29,
  sahne: (a, y) => Math.abs(y - 1 + Math.abs(((a * 7 / 6.283) % 1) - 0.5) * 0.5) < 0.24,
  gen3: (a, y) => (y * 2.6) % 1 < 0.42, gen4: (a, y) => ((a * 5 / 6.283 + y * 1.4) % 1) < 0.42,
  gen5: (a, y) => Math.hypot(((a * 6 / 6.283) % 1) - 0.5, ((y * 2.7) % 1) - 0.5) * (1 + 0.45 * Math.cos(5 * Math.atan2(((y * 2.7) % 1) - 0.5, ((a * 6 / 6.283) % 1) - 0.5))) < 0.3,
  kristal: (a, y) => Math.abs(((a * 5 / 6.283) % 1) - 0.5) + Math.abs(((y * 1.6) % 1) - 0.5) < 0.36,
  fandom: (a, y) => { const u = (((a * 4 / 6.283) % 1) - 0.5) * 2.9, v = (y - 0.95) * 2.2; return (u * u + v * v - 0.42) ** 3 - 1.4 * u * u * v ** 3 < 0; },
  proje: (a) => a > Math.PI,
  fest: (a, y) => (Math.floor(a * 6 / 6.283) + Math.floor(y * 3)) % 2 < 1, yayin: (a, y) => Math.abs(y - 1.05 - 0.2 * Math.sin(a * 6)) < 0.13 || Math.abs(y - 0.6 - 0.2 * Math.sin(a * 6)) < 0.07,
};
export function eggGeo(t) {
  const pts = Array.from({ length: 97 }, (_, i) => { const p = (i / 96) * Math.PI, y = -Math.cos(p); return new THREE.Vector2(Math.sin(p) * (0.8 - 0.13 * y), (y + 1) * 1.05); });
  pts[0].x = pts[96].x = 0;
  const g = new THREE.LatheGeometry(pts, 180), pos = g.attributes.position, col = new Float32Array(pos.count * 3), [a, b] = EGGS[t].c.map((x) => new THREE.Color(x));
  for (let i = 0; i < pos.count; i++) { const an = Math.atan2(pos.getX(i), pos.getZ(i)) + Math.PI, c = PAT[t](an, pos.getY(i)) ? b : a; col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
export function eggMesh(t) { const m = new THREE.Mesh(eggGeo(t), toon); m.castShadow = true; return m; }
export function cracks(n) {
  const o = [], pt = (i) => { const a = i * 0.36 - (n > 1 ? 3.1 : 1.1), y = 1.25 + (i % 2 ? 0.17 : -0.12), cy = y / 1.05 - 1, r = Math.sqrt(1 - cy * cy) * (0.8 - 0.13 * cy) + 0.008; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); };
  for (let i = 0; i < (n > 1 ? 18 : 6); i++) { const a = pt(i), b = pt(i + 1), g = P('cyl', INK, [0, 0, 0], [0.025, a.distanceTo(b), 0.025]); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); g.translate(...a.lerp(b, 0.5).toArray()); o.push(g); }
  return mesh(o, toon, false);
}

/* ---------- binalar (yaklaşık 6x6, önü +z) ---------- */
const tree = (x, z, k = 1, pink = false) => { const c = pink ? ['#ffb3c4', '#ffc9d5', '#ff9fb6'] : ['#5fc285', '#7ad49a', '#48ab73']; return [P('cyl', '#8a5a3c', [x, 0.8 * k, z], [0.17 * k, 1.6 * k, 0.17 * k]), P('sph', c[0], [x, 2.1 * k, z], [0.95 * k, 0.85 * k, 0.95 * k]), P('sph', c[1], [x + 0.35 * k, 2.7 * k, z + 0.1], 0.65 * k), P('sph', c[2], [x - 0.45 * k, 2.45 * k, z + 0.15], 0.55 * k)]; };
export function building(t, l = 1) {
  const b = [], w = [], g = new THREE.Group(), extra = [];
  const base = (c) => b.push(P('cyl', c, [0, 0.06, 0], [3.1, 0.12, 3.1]));
  ({
    dorm() {
      base('#ffe3c2'); const f = l + 1;
      for (let i = 0; i < f; i++) { const y = 0.9 + i * 1.45, s = 4 - i * 0.22, c = ['#ff8f6b', '#ffd97a', '#8fd3f4', '#ffaf9f', '#a6e3c4'][i]; b.push(P('box', c, [0, y, 0], [s, 1.5, s * 0.82]), P('box', '#ffffff', [0, y + 0.72, 0], [s + 0.24, 0.16, s * 0.82 + 0.24])); for (const k of [-1, 0, 1]) if (i || k) { w.push(P('box', '#fff2b8', [k * 1.15, y + 0.05, s * 0.41], [0.68, 0.72, 0.1])); b.push(P('box', INK, [k * 1.15, y - 0.36, s * 0.41 + 0.06], [0.86, 0.12, 0.26])); } }
      const y = 0.9 + f * 1.45; b.push(P('roof', '#3856b0', [0, y - 0.35, 0], [3.4 - f * 0.12, 0.9, 2.9 - f * 0.1]), P('box', INK, [0, 0.68, 1.62], [0.85, 1.15, 0.14]), P('box', '#ffd53d', [0, 1.42, 1.85], [1.3, 0.14, 0.55]), P('cyl', '#ff5a4e', [1, y + 0.2, 0], [0.2, 0.7, 0.2]));
    },
    snack() {
      base('#fff0c9'); b.push(P('box', '#ffb52e', [0, 0.85, 0.1], [3.7, 1.5, 2.3]), P('box', '#7a3f2a', [0, 1.62, 0.6], [3.4, 0.16, 1.4]));
      for (const x of [-1.7, 1.7]) for (const z of [-0.9, 1.2]) b.push(P('cyl', '#ffffff', [x, 1.9, z], [0.09, 3.5, 0.09]));
      for (let i = 0; i < 7; i++) b.push(P('box', i % 2 ? '#ffffff' : '#ff5a4e', [-1.86 + i * 0.62, 3.45, 0.3], [0.62, 0.2, 3.1], [0.2, 0, 0]), P('sph', i % 2 ? '#ffffff' : '#ff5a4e', [-1.86 + i * 0.62, 3.12, 1.82], [0.31, 0.24, 0.12]));
      for (let i = 0; i < 4; i++) b.push(P('sph', i % 2 ? '#ff5a4e' : '#fff6ea', [-1.2 + i * 0.8, 1.85, 0.8], [0.3, 0.18, 0.18]));
      b.push(P('cyl', '#c98b4f', [0, 5, -0.2], [0.08, 3.2, 0.08], [0, 0, 0.28])); for (let i = 0; i < 3; i++) b.push(P('sph', i % 2 ? '#ff5a4e' : '#fff6ea', [0.25 - i * 0.24, 4.4 + i * 0.75, -0.2], [0.62, 0.38, 0.4], [0, 0, 0.28]));
      for (let i = 1; i < l; i++) w.push(P('sph', '#ffd53d', [-1.9 + i * 0.95, 2.95, 1.95], 0.17));
    },
    hatch() {
      base('#d3f2e6'); b.push(P('cyl', '#35b793', [0, 0.35, 0], [2.65, 0.6, 2.65]), P('cyl', '#fff1c9', [0, 0.68, 0], [2.35, 0.12, 2.35]));
      const ds = new THREE.Mesh(BASE.dome.clone(), glass); ds.scale.set(2.5, 3, 2.5); ds.position.y = 0.65; g.add(ds);
      for (let i = 0; i < 3; i++) b.push(P('arch', '#ffffff', [0, 0.65, 0], [2.5, 3, 1], [0, (i * Math.PI) / 3, 0]));
      b.push(P('sph', '#ffd53d', [0, 3.85, 0], 0.32));
      ['caylak', 'fandom', 'gen5'].forEach((e, i) => { const m = eggMesh(e), a = i * 2.09 + 0.5; m.position.set(Math.sin(a) * 1.15, 0.8, Math.cos(a) * 1.15); m.scale.setScalar(0.75); extra.push(m); b.push(P('ring', '#c98b4f', [Math.sin(a) * 1.15, 0.84, Math.cos(a) * 1.15], [0.5, 0.5, 1.3], [Math.PI / 2, 0, 0])); });
    },
    stage() {
      base('#cfd8f7'); b.push(P('cyl', '#ff5a4e', [0, 0.45, 0.2], [2.7, 0.75, 2.4]), P('cyl', '#26367d', [0, 0.86, 0.2], [2.45, 0.1, 2.15]));
      for (let i = 0; i < 4; i++) b.push(P('arch', ['#26367d', '#ffd53d', '#35b793', '#ff8f6b'][i], [0, 0.8, -1.5 + i * 0.32], [2.75 - i * 0.28, 3.9 - i * 0.4, 2.2]));
      b.push(P('box', '#26367d', [0, 2, -1.65], [3.7, 2.5, 0.2])); w.push(P('box', '#8ecbf2', [0, 2.2, -1.45], [2.5, 1.35, 0.1]), P('sph', '#ffffff', [0, 2.2, -1.38], [0.36, 0.36, 0.05]));
      for (let i = 0; i < 6; i++) w.push(P('sph', i % 2 ? '#ffffff' : '#ffd53d', [-2 + i * 0.8, 0.5, 2.35 - Math.abs(i - 2.5) * 0.22], 0.12));
      for (const k of [-1, 1]) { b.push(P('box', INK, [k * 2.3, 1.5, 0.7], [0.75, 1.5, 0.7]), P('cyl', '#8792c4', [k * 2.3, 1.7, 1.07], [0.26, 0.06, 0.26], [Math.PI / 2, 0, 0])); const c = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.6, 16, 1, true), beam); c.position.set(k * 0.95, 2.5, 0.1); c.rotation.z = k * -0.22; g.add(c); }
      b.push(P('cyl', '#ffffff', [0, 1.5, 0.7], [0.04, 1.2, 0.04]), P('sph', INK, [0, 2.12, 0.7], 0.14));
      for (let i = 0; i < l; i++) b.push(P('sph', GOLD, [-0.8 + i * 0.4, 5, -1.2], 0.17));
    },
    studio() {
      base('#d7f3e8'); b.push(P('box', '#35b793', [0, 1.45, 0], [4.2, 2.7, 3.2]), P('box', '#ffffff', [0, 2.85, 0], [4.45, 0.2, 3.45]), P('box', INK, [1.2, 0.95, 1.6], [0.95, 1.6, 0.14]));
      w.push(P('box', '#2b3a86', [-0.75, 1.6, 1.6], [2.1, 1.15, 0.12])); for (let i = 0; i < 9; i++) w.push(P('box', '#ffd53d', [-1.55 + i * 0.2, 1.6, 1.68], [0.09, 0.25 + 0.7 * Math.abs(Math.sin(i * 1.3)), 0.06]));
      b.push(P('sph', SKIN, [0, 3.8, 0], [1, 0.95, 0.95]), P('arch', INK, [0, 3.85, 0], [1.2, 1.3, 1.7])); for (const k of [-1, 1]) b.push(P('cyl', '#ff5a4e', [k * 1.18, 3.8, 0], [0.58, 0.42, 0.58], [0, 0, Math.PI / 2]));
      b.push(P('sph', INK, [-0.33, 3.85, 0.88], [0.1, 0.14, 0.05]), P('sph', INK, [0.33, 3.85, 0.88], [0.1, 0.14, 0.05]), P('smile', '#a8433f', [0, 3.6, 0.93], [0.12, 0.1, 0.12]));
      for (let i = 0; i < l; i++) b.push(P('sph', GOLD, [-1.7 + i * 0.4, 3.05, 1.5], 0.14));
    },
    shop() {
      base('#dcecff'); b.push(P('box', '#8ecbf2', [0, 1.55, -0.2], [4, 2.9, 2.9]), P('box', INK, [1.15, 0.95, 1.27], [0.95, 1.65, 0.12]), P('box', '#ff8f6b', [0, 2.55, 1.5], [4.2, 0.2, 1.1], [0.3, 0, 0]));
      w.push(P('box', '#fff2b8', [-0.75, 1.35, 1.27], [2, 1.3, 0.1])); for (const [i, c] of ['#ff5a4e', '#35b793', '#ffd53d'].entries()) b.push(P('box', c, [-1.35 + i * 0.6, 1.1, 1.36], [0.48, 0.48, 0.06]));
      b.push(P('cyl', '#23253a', [0, 4.7, 0], [1.75, 0.16, 1.75], [Math.PI / 2, 0, 0]), P('cyl', '#ffd53d', [0, 4.7, 0], [0.62, 0.2, 0.62], [Math.PI / 2, 0, 0]), P('cyl', INK, [0, 4.7, 0], [0.1, 0.24, 0.1], [Math.PI / 2, 0, 0])); for (const r of [0.95, 1.25, 1.5]) b.push(P('ring', '#4a4d70', [0, 4.7, 0.09], [r, r, 0.1]));
      for (let i = 0; i < l; i++) b.push(P('sph', GOLD, [-0.8 + i * 0.4, 3.1, 1.2], 0.15));
    },
    park() {
      base('#a9e3ae'); b.push(...tree(-1.3, -0.7, 1.35, true), ...tree(1.35, -0.4, 1.15, true), P('cyl', '#7ecbef', [0.1, 0.13, 1.3], [1.1, 0.06, 0.7]), P('box', '#c98b4f', [-1.5, 0.5, 1.3], [1.4, 0.12, 0.5]), P('box', '#c98b4f', [-1.5, 0.85, 1.05], [1.4, 0.4, 0.1]));
      for (let i = 0; i < 9; i++) b.push(P('sph', ['#ffffff', '#ffd53d', '#ff8fa8'][i % 3], [Math.sin(i * 2.1) * 2.5, 0.2, Math.cos(i * 2.1) * 2.5], [0.13, 0.1, 0.13]));
    },
  })[t]();
  if (t !== 'park' && t !== 'stage') for (const k of [-1, 1]) b.push(P('tap', '#d9764a', [k * 2.35, 0.32, 1.45], [0.3, 0.42, 0.3], [Math.PI, 0, 0]), P('sph', '#48ab73', [k * 2.35, 0.75, 1.45], [0.4, 0.36, 0.4]), P('sph', '#ff8fa8', [k * 2.35 + 0.14, 0.98, 1.65], 0.12), P('sph', '#ffd53d', [k * 2.35 - 0.16, 0.9, 1.74], 0.1));
  if (t === 'dorm') { const y = 0.9 + (l + 1) * 1.45; b.push(P('heart', '#ff5a4e', [0, y + 0.42, 0.9], [0.42, 0.42, 0.5]), P('cyl', '#ffffff', [-1, y + 0.3, -0.3], [0.05, 1.3, 0.05]), P('box', '#ffd53d', [-0.68, y + 0.8, -0.3], [0.62, 0.36, 0.05])); for (let i = 0; i < 8; i++) w.push(P('sph', ['#ffd53d', '#ff8fa8', '#8ff0cf'][i % 3], [-1.85 + i * 0.53, 1.68 - Math.sin((i / 7) * 3.14) * 0.16, 1.82], 0.09)); }
  if (t === 'shop') for (let i = 0; i < 3; i++) w.push(P('star', ['#ffd53d', '#ff8fa8', '#8ff0cf'][i], [-1.35 + i * 1.35, 3.35, 1.05], 0.24));
  if (b.length) g.add(mesh(b)); if (w.length) g.add(mesh(w, glow, false)); extra.forEach((x) => g.add(x));
  return g;
}
export const emptyLot = () => { const b = [P('cyl', '#c4ecc0', [0, 0.05, 0], [2.7, 0.1, 2.7]), P('box', '#c98b4f', [0, 0.7, 0], [0.14, 1.3, 0.14]), P('box', '#ffffff', [0, 1.45, 0], [1.5, 0.95, 0.16]), P('box', '#35b793', [0, 1.45, 0.09], [0.6, 0.16, 0.06]), P('box', '#35b793', [0, 1.45, 0.09], [0.16, 0.6, 0.06])]; for (let i = 0; i < 10; i++) b.push(P('box', '#ffffff', [Math.sin(i * 0.628) * 2.6, 0.18, Math.cos(i * 0.628) * 2.6], [0.55, 0.1, 0.12], [0, i * 0.628, 0])); return new THREE.Group().add(mesh(b)); };
export { tree };
