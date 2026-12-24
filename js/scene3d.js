// 3D sahne: plak şeklindeki kasaba, kart görselleri ve kuluçka gösterimi.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { chibi } from './chibi.js';
import { P, mesh, drop, animate, eggMesh, cracks, building, emptyLot, tree, toon, glow } from './models.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const lights = (s, k = 1) => { s.add(new THREE.HemisphereLight('#ffffff', '#b9c6ea', 1.55 * k)); const d = new THREE.DirectionalLight('#fff1d6', 2.05 * k); d.position.set(16, 30, 20); s.add(d); return d; };

/* ---------- kart görselleri ---------- */
const cache = new Map(), wait = [];
let tr, ts, tc, busyT = false;
function renderThumb(id) {
  if (!tr) {
    tr = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); tr.setSize(330, 390, false);
    ts = new THREE.Scene(); lights(ts); tc = new THREE.PerspectiveCamera(24, 220 / 260, 0.1, 100);
  }
  const [k, a, b] = id.split('|'); let o;
  if (k === 'i') { o = chibi(a, +b); animate(o, 0, 'idle'); o.rotation.y = -0.2; tc.position.set(0, 2.15, 9.1); tc.lookAt(0, 1.7, 0); }
  else if (k === 'e') { o = eggMesh(a); o.rotation.set(0.05, 0.4, 0.1); tc.position.set(0, 1.9, 6.6); tc.lookAt(0, 1.02, 0); }
  else { o = building(a, +b || 1); o.rotation.y = -0.45; const y = new THREE.Box3().setFromObject(o).max.y, z = Math.max(1, y / 5.6); tc.position.set(0, y / 2 + 5.5 * z, 19.5 * z); tc.lookAt(0, y / 2, 0); }
  ts.add(o); tr.render(ts, tc); const url = tr.domElement.toDataURL(); ts.remove(o); drop(o); cache.set(id, url); return url;
}
const pump = () => { const t = performance.now(); while (wait.length && performance.now() - t < 10) { const im = wait.shift(); if (im.isConnected) im.src = cache.get(im.dataset.th) ?? renderThumb(im.dataset.th); } if (wait.length) requestAnimationFrame(pump); else busyT = false; };
if (webgl) {
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); wait.push(e.target); } if (wait.length && !busyT) { busyT = true; requestAnimationFrame(pump); } }, { rootMargin: '250px' });
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) for (const im of n.matches('img[data-th]') ? [n] : n.querySelectorAll('img[data-th]')) { const c = cache.get(im.dataset.th); if (c) im.src = c; else io.observe(im); } }).observe(document.body, { childList: true, subtree: true });
}

/* ---------- pencere içi canlı gösterim ---------- */
export class Viewer {
  constructor(el) {
    this.el = el; this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true }); this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.append(this.r.domElement); this.s = new THREE.Scene(); lights(this.s); this.c = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
    const pod = [P(new THREE.CylinderGeometry(1.5, 1.7, 0.3, 48), '#ffffff', [0, -0.12, 0]), P(new THREE.CylinderGeometry(1.36, 1.36, 0.04, 48), '#ff8fa8', [0, 0.05, 0])], pw = Array.from({ length: 16 }, (_, i) => P('sph', i % 2 ? '#ffd53d' : '#8ff0cf', [Math.sin(i * 0.3927) * 1.6, -0.1, Math.cos(i * 0.3927) * 1.6], 0.075)); this.pod = new THREE.Group().add(mesh(pod), mesh(pw, glow, false)); this.pod.visible = false; this.s.add(this.pod); this.spin = 0; this.shards = []; this.n = 0; this.shake = 0; let px = null;
    el.addEventListener('pointerdown', (e) => { px = e.clientX; }); el.addEventListener('pointermove', (e) => { if (px !== null) { this.spin += (e.clientX - px) * 0.012; px = e.clientX; } });
    for (const x of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(x, () => { px = null; });
    this.t0 = performance.now(); this.loop();
  }
  set(o, kind) { if (this.o) { this.s.remove(this.o); drop(this.o); } this.o = o; this.kind = kind; this.pod.visible = kind === 'idol'; this.born = performance.now(); this.s.add(o); }
  idol(k, r) { this.set(chibi(k, r), 'idol'); this.spin = 0; }
  egg(t) { const g = new THREE.Group(); g.add(eggMesh(t)); this.set(g, 'egg'); }
  crack(n) { this.o.add(cracks(n)); this.shake = 1; }
  burst(cols) { for (let i = 0; i < 26; i++) { const m = mesh([P(['cone', 'star', 'heart'][i % 3], cols[i % cols.length], [0, 0, 0], i % 3 ? 0.17 : [0.24, 0.1, 0.28])], toon, false); m.position.set(0, 1.1, 0); const a = i * 2.4; m.userData.v = new THREE.Vector3(Math.sin(a) * (1.5 + (i % 4)), 3 + (i % 5), Math.cos(a) * 2); this.s.add(m); this.shards.push(m); } }
  loop = () => {
    if (!this.el.isConnected) { drop(this.s); this.r.dispose(); this.r.forceContextLoss(); return; }
    requestAnimationFrame(this.loop);
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.c.aspect = w / h; this.c.updateProjectionMatrix(); }
    const t = (performance.now() - this.t0) / 1000, age = (performance.now() - this.born) / 1000;
    if (this.o) {
      if (this.kind === 'idol') { animate(this.o, t, calm ? 'idle' : 'dance'); const k = Math.min(1, age * 2.6); this.o.scale.setScalar(k < 1 ? k * (1 + 0.35 * Math.sin(k * Math.PI)) : 1); this.o.rotation.y = this.spin + (calm ? 0 : Math.sin(t * 0.8) * 0.35 + (this.o.userData.turn ?? 0)); this.pod.rotation.y = t * 0.5; this.o.position.y = 0.08; this.c.position.set(0, 2.3, 10.2); this.c.lookAt(0, 1.72, 0); }
      else { this.shake *= 0.94; this.o.rotation.set(0, this.spin + (calm ? 0 : Math.sin(t * 0.7) * 0.25), Math.sin(t * (this.shake > 0.05 ? 34 : 3.2)) * (0.045 + this.shake * 0.14)); this.c.position.set(0, 2.1, 7.4); this.c.lookAt(0, 1.02, 0); }
    }
    for (const m of this.shards) { m.userData.v.y -= 0.2; m.position.addScaledVector(m.userData.v, 0.016); m.rotation.x += 0.2; m.rotation.z += 0.15; if (m.position.y < -6 && m.parent) { this.s.remove(m); drop(m); } }
    this.r.render(this.s, this.c);
  };
}

/* ---------- kasaba ---------- */
// 8 arsa iç halkada, sonraki 16 arsa dış halkada.
const OUT = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
const lotAt = (i) => (i < 8 ? { a: (i / 8) * Math.PI * 2, r: 15 } : { a: ((OUT[i - 8] + 0.5) / 16) * Math.PI * 2, r: 27.5 });

export class Town {
  constructor(el, on) {
    this.el = el; this.on = on; this.lots = []; this.walk = new Map(); this.paused = false;
    const r = (this.r = new THREE.WebGLRenderer({ antialias: true })); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; el.prepend(r.domElement);
    const h = new Date().getHours(), night = h >= 19 || h < 6; el.classList.toggle('night', night);
    const s = (this.s = new THREE.Scene()); s.background = new THREE.Color(night ? '#2c3b7d' : '#8fd6f5'); s.fog = new THREE.Fog(s.background, 80, 190);
    const sun = lights(s, night ? 0.62 : 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 110 }); sun.position.set(24, 46, 28); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
    this.c = new THREE.PerspectiveCamera(36, 1, 0.5, 400); this.c.position.set(0, 34, 50);
    const o = (this.o = new OrbitControls(this.c, r.domElement)); Object.assign(o, { enableDamping: true, minDistance: 16, maxDistance: 100, minPolarAngle: 0.35, maxPolarAngle: 1.25, enablePan: true, screenSpacePanning: false }); o.target.set(0, 1, 2); o.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    this.sea = new THREE.Mesh(new THREE.CircleGeometry(200, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: night ? '#3f5cae' : '#5fbfe8' })); this.sea.position.y = -2.6; s.add(this.sea);
    this.deco(); this.layer = document.createElement('div'); this.layer.className = 'layer'; el.append(this.layer);
    let dn = null; const ray = new THREE.Raycaster(), v = new THREE.Vector2();
    r.domElement.addEventListener('pointerdown', (e) => { dn = [e.clientX, e.clientY]; });
    r.domElement.addEventListener('pointerup', (e) => {
      if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 7) return;
      v.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); ray.setFromCamera(v, this.c);
      let x = ray.intersectObjects([...this.lots.map((l) => l.g), ...[...this.walk.values()].map((w) => w.g)], true)[0]?.object;
      while (x && !x.userData.tap) x = x.parent; if (x) this.on[x.userData.tap[0]](x.userData.tap[1]);
    });
    const fit = () => { this.c.aspect = innerWidth / innerHeight; this.c.updateProjectionMatrix(); r.setSize(innerWidth, innerHeight); }; addEventListener('resize', fit); fit();
    if (innerWidth < innerHeight) this.c.position.set(0, 46, 62);
    if (!calm) { this.home = this.c.position.clone(); this.c.position.set(46, 78, 92); r.domElement.addEventListener('pointerdown', () => { this.home = null; }); r.domElement.addEventListener('wheel', () => { this.home = null; }, { passive: true }); } this.clock = new THREE.Clock(); this.t = 0; r.setAnimationLoop(() => this.tick());
  }
  deco() {
    const b = []; // orta meydan: mikrofon anıtı
    b.push(P('cyl', '#ffe3c2', [0, 0.1, 0], [6.8, 0.16, 6.8]), P('cyl', '#ffffff', [0, 0.45, 0], [2.7, 0.7, 2.7]), P('cyl', '#7ecbef', [0, 0.78, 0], [2.35, 0.1, 2.35]), P('tap', '#ff5a4e', [0, 3, 0], [0.62, 4.6, 0.62], [Math.PI, 0, 0]), P('sph', '#dfe6f7', [0, 6.1, 0], 1.35), P('ring', '#ffc928', [0, 5.4, 0], [1.1, 1.1, 2], [Math.PI / 2, 0, 0]), P('ring', '#9aa6cf', [0, 6.1, 0], 1.36), P('ring', '#9aa6cf', [0, 6.1, 0], 1.36, [0, Math.PI / 2, 0]));
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.283; b.push(P('cyl', '#1b2559', [Math.sin(a) * 6.3, 1.3, Math.cos(a) * 6.3], [0.08, 2.5, 0.08])); }
    this.s.add(mesh(b));
    const w = []; for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.283; w.push(P('sph', '#ffe88a', [Math.sin(a) * 6.3, 2.7, Math.cos(a) * 6.3], 0.32)); } this.s.add(mesh(w, glow, false));
    // yavaşça süzülen yapraklar ve gökyüzünde yumurta balonlar
    const n = 90, pp = new Float32Array(n * 3); for (let i = 0; i < n; i++) pp.set([Math.random() * 60 - 30, Math.random() * 16, Math.random() * 60 - 30], i * 3);
    this.petals = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pp, 3)), new THREE.PointsMaterial({ color: '#ffc2d1', size: 0.32 })); this.s.add(this.petals);
    this.balloons = ['fandom', 'gen4', 'sahne'].map((t, i) => { const g = new THREE.Group(), e = eggMesh(t); e.scale.setScalar(2); e.castShadow = false; g.add(e, mesh([P('box', '#c98b4f', [0, -1.6, 0], [1.1, 0.8, 1.1]), P('cyl', '#7a5236', [-0.45, -0.6, 0], [0.03, 1.8, 0.03], [0, 0, 0.12]), P('cyl', '#7a5236', [0.45, -0.6, 0], [0.03, 1.8, 0.03], [0, 0, -0.12])], toon, false)); g.userData.a = i * 2.1 + 2.4; this.s.add(g); return g; });
    this.fx = []; this.clouds = []; for (let i = 0; i < 9; i++) { const c = mesh([P('sph', '#ffffff', [0, 0, 0], [3, 1.3, 1.6]), P('sph', '#ffffff', [-1.9, -0.2, 0.2], [1.8, 0.95, 1.2]), P('sph', '#ffffff', [2, -0.1, 0], [2, 1, 1.3])], glow, false), a = i * 0.7; c.position.set(Math.sin(a) * (62 + (i % 3) * 14), 13 + (i % 4) * 4, Math.cos(a) * (62 + (i % 3) * 14)); c.lookAt(0, c.position.y, 0); this.s.add(c); this.clouds.push(c); }
    this.boats = ['#ff5a4e', '#ffd53d', '#35b793'].map((c, i) => { const m = mesh([P('sph', c, [0, 0, 0], [1.9, 0.75, 0.9]), P('box', '#ffffff', [0, 0.45, 0], [2.7, 0.15, 1.1]), P('cyl', '#8a5a3c', [0, 2, 0], [0.07, 3, 0.07]), P('cone', '#ffffff', [0.6, 2.1, 0], [0.95, 2.4, 0.07])], toon, false); m.userData.a = i * 2.1; this.s.add(m); return m; });
  }
  ground(n) {
    if (this.gn === n) return; this.gn = n; if (this.gr) { this.s.remove(this.gr); drop(this.gr); }
    const big = n > 8, R = big ? 33.5 : 20.5, disc = (r, h, c, y) => P(new THREE.CylinderGeometry(r, r, h, 128), c, [0, y, 0]), b = [disc(R + 3.4, 1.6, '#25273f', -1.5), disc(R + 0.35, 1.05, '#fff3dc', -0.55), disc(R, 1.1, '#8fdc98', -0.52)];
    for (let k = 0; k < 7; k++) b.push(P(new THREE.TorusGeometry(R + 0.75 + k * 0.38, 0.05, 6, 128), k % 3 ? '#4a4e78' : '#6b70a6', [0, -0.68, 0], 1, [Math.PI / 2, 0, 0]));
    b.push(P(new THREE.TorusGeometry(R + 3.4, 0.16, 8, 128), '#ffc928', [0, -0.75, 0], 1, [Math.PI / 2, 0, 0]));
    for (let i = 0; i < (big ? 150 : 80); i++) { const a = i * 2.39996, d = 12 + ((i * 7.3) % (R - 13)); if (big && d > 18.6 && d < 24) continue; const c = ['#ffffff', '#ffd53d', '#ff8fa8', '#b9a2ff', '#6cc27d', '#6cc27d'][i % 6]; b.push(P('sph', c, [Math.sin(a) * d, 0.1, Math.cos(a) * d], i % 6 > 3 ? [0.28, 0.2, 0.28] : [0.13, 0.13, 0.13])); }
    for (let i = 0; i < n; i++) { const p = lotAt(i), r0 = i < 8 ? 11.4 : 23.2; for (let k = 0; k < 2; k++) b.push(P('cyl', '#fff3dc', [Math.sin(p.a) * (r0 + k * 0.75), 0.05, Math.cos(p.a) * (r0 + k * 0.75)], [0.5, 0.06, 0.32], [0, p.a, 0])); }
    const road = (r1, r2, c, y) => { const g = new THREE.RingGeometry(r1, r2, 96).rotateX(-Math.PI / 2).toNonIndexed(); g.deleteAttribute('uv'); g.translate(0, y, 0); const k = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([k.r, k.g, k.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); b.push(g); };
    road(8.3, 11.2, '#fff3dc', 0.07); if (big) road(19.6, 23, '#fff3dc', 0.07);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.283; b.push(...tree(0, 0, 0.95 + (i % 3) * 0.15, i % 3 === 0).map((g) => g.translate(Math.sin(a) * 17.6, 0, Math.cos(a) * 17.6))); }
    if (big) for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; b.push(...tree(0, 0, 0.9 + (i % 4) * 0.13, i % 5 === 0).map((g) => g.translate(Math.sin(a) * 31.2, 0, Math.cos(a) * 31.2))); }
    this.gr = mesh(b); this.s.add(this.gr); this.o.maxDistance = big ? 115 : 88;
  }
  /** Durumu sahneye yansıtır; yalnızca değişen arsalar yeniden kurulur. */
  update(st) {
    this.ground(st.lots.length);
    while (this.lots.length > st.lots.length) this.kill(this.lots.pop());
    st.lots.forEach((b, i) => {
      const sig = b ? `${b.t}${b.l}` : '-'; if (this.lots[i]?.sig === sig) return;
      const old = this.lots[i]; if (old) this.kill(old);
      const g = b ? building(b.t, b.l) : emptyLot(), p = lotAt(i); g.position.set(Math.sin(p.a) * p.r, 0, Math.cos(p.a) * p.r); g.rotation.y = p.a + (Math.cos(p.a) < -0.3 ? 0 : 0) ; g.rotation.y = Math.cos(p.a) > 0.2 ? p.a : p.a + Math.PI;
      g.userData.tap = ['lot', i]; this.s.add(g); this.lots[i] = { g, sig, top: b ? { dorm: 3.4 + b.l * 1.45, snack: 6.6, hatch: 4.4, stage: 5.4, studio: 5.4, shop: 6.7, park: 4.6 }[b.t] : 2.4, born: old ? performance.now() : 0 };
    });
    const live = st.idols.filter((i) => i.h >= 0 && st.lots[i.h]?.t === 'dorm').slice(0, 26), keep = new Set(live.map((i) => i.u));
    for (const [u, w] of this.walk) if (!keep.has(u)) { this.s.remove(w.g); drop(w.g); this.walk.delete(u); }
    live.forEach((i, n) => {
      const id = `${i.k}|${i.r}`; let w = this.walk.get(i.u);
      if (w && w.id !== id) { this.s.remove(w.g); drop(w.g); w = null; }
      if (!w) { const g = chibi(i.k, i.r, { low: true }); g.scale.setScalar(0.82); g.userData.tap = ['idol', i.u]; this.s.add(g); w = { g, id, off: ((i.u * 0.618) % 1) * 1.1 - 0.55, dir: i.u % 2 ? 1 : -1, until: 0, mode: 'walk', lane: (i.u % 4) * 0.62 }; this.walk.set(i.u, w); }
      const p = lotAt(i.h); w.a = p.a; w.r = i.h < 8 ? 8.8 : 20.3;
    });
  }
  /** Arsanın ya da idolün üstünden 3D parçacık fışkırtır. */
  pop(where, kind, n = 12) {
    if (calm || this.fx.length > 90) return; const o = typeof where === 'number' ? this.lots[where]?.g.position.clone().setY(this.lots[where].top * 0.7) : where; if (!o) return;
    const mk = { coins: () => P('cyl', '#ffc928', [0, 0, 0], [0.34, 0.1, 0.34], [1.57, 0, 0]), snacks: () => P('sph', '#ff6a5c', [0, 0, 0], [0.4, 0.24, 0.24]), heart: () => P('heart', '#ff6a86', [0, 0, 0], 0.32), star: () => P('star', '#ffd53d', [0, 0, 0], 0.36) }[kind], geo = mk();
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, glow), a = Math.random() * 6.283; m.position.copy(o); m.userData = { v: new THREE.Vector3(Math.sin(a) * 3.2 * Math.random(), 6 + Math.random() * 4, Math.cos(a) * 3.2 * Math.random()), life: 1.5 }; this.s.add(m); this.fx.push(m); }
  }
  /** Bütün idoller meydanda aynı koreografiyi yapar. */
  party(sec = 9) { this.partyT = this.t + sec; let i = 0; for (const w of this.walk.values()) w.slot = i++; }
  cheer(u) { const w = this.walk.get(u); if (w) { w.mode = 'jump'; w.until = this.t + 1.6; this.pop(w.g.position.clone().setY(3), 'heart', 5); } }
  kill(l) { this.s.remove(l.g); drop(l.g); }
  /** [{i, html, cls, attrs}] etiketlerini arsaların üstüne yerleştirir. */
  labels(list) {
    const seen = new Set();
    for (const x of list) { const id = `${x.kind}${x.i}`; seen.add(id); let e = this.layer.querySelector(`[data-id="${id}"]`); if (!e) { e = document.createElement(x.kind === 'b' ? 'button' : 'span'); e.dataset.id = id; this.layer.append(e); } if (e.className !== x.cls) e.className = x.cls; if (e.innerHTML !== x.html) e.innerHTML = x.html; Object.assign(e.dataset, x.data); e.style.visibility = 'hidden'; if (x.label) e.setAttribute('aria-label', x.label); e.p = [x.i, x.kind]; }
    for (const e of [...this.layer.children]) if (!seen.has(e.dataset.id)) e.remove();
  }
  tick() {
    const dt = Math.min(0.05, this.clock.getDelta()); if (this.paused || document.hidden) return;
    this.t += dt; const t = this.t, v = new THREE.Vector3(); if (this.home) { this.c.position.lerp(this.home, 1 - Math.exp(-dt * 1.7)); if (this.c.position.distanceTo(this.home) < 0.3) this.home = null; } this.o.target.clampLength(0, 26); this.o.target.y = 1; this.o.update();
    for (const l of this.lots) { const k = Math.min(1, (performance.now() - l.born) / 420); l.g.scale.setScalar(k < 1 ? 0.3 + 0.7 * k + 0.25 * Math.sin(k * Math.PI) : 1); }
    const party = t < (this.partyT ?? 0), cnt = this.walk.size;
    if (!party && !calm && t > (this.nextParty ??= t + 14) && cnt >= 3) { this.nextParty = t + 45; this.party(); }
    if (party && Math.random() < 0.05) this.pop(new THREE.Vector3(Math.sin(t * 9) * 5, 3, Math.cos(t * 9) * 5), Math.random() < 0.5 ? 'heart' : 'star', 2);
    for (const m of [...this.fx]) { const d = m.userData; d.v.y -= 14 * dt; d.life -= dt; m.position.addScaledVector(d.v, dt); m.rotation.y += dt * 7; m.scale.setScalar(Math.max(0.01, Math.min(1, d.life * 2))); if (d.life <= 0) { this.s.remove(m); this.fx.splice(this.fx.indexOf(m), 1); } }
    for (const w of this.walk.values()) {
      if (party) { const a = (w.slot / cnt) * 6.283, r = 4.6 + (cnt > 12 ? (w.slot % 2) * 1.8 : 0), k = Math.min(1, dt * 3); w.g.position.x += (Math.sin(a) * r - w.g.position.x) * k; w.g.position.z += (Math.cos(a) * r - w.g.position.z) * k; w.g.userData.seed = 0; w.back = 1; animate(w.g, t, 'dance'); w.g.rotation.y = a + (w.g.userData.turn ?? 0); continue; }
      if (t > w.until) { w.mode = w.mode === 'walk' && !calm ? (Math.random() < 0.6 ? 'dance' : 'idle') : calm ? 'idle' : 'walk'; w.until = t + 3 + Math.random() * 5; }
      if (w.mode === 'walk') { w.off += (w.dir * dt * 1.7) / w.r; if (Math.abs(w.off) > 0.62) { w.off = Math.sign(w.off) * 0.62; w.dir *= -1; } }
      const a = w.a + w.off, r = w.r + w.lane; v.set(Math.sin(a) * r, 0.05, Math.cos(a) * r); if (w.back) { w.back = Math.max(0, w.back - dt * 0.6); w.g.position.lerp(v, w.back ? 0.06 : 1); } else w.g.position.copy(v); if (w.mode === 'jump') w.g.position.y = Math.abs(Math.sin(t * 7)) * 1.1;
      const want = w.mode === 'walk' ? a + (w.dir * Math.PI) / 2 : Math.atan2(this.c.position.x - w.g.position.x, this.c.position.z - w.g.position.z); w.g.rotation.y += Math.atan2(Math.sin(want - w.g.rotation.y), Math.cos(want - w.g.rotation.y)) * 0.12;
      animate(w.g, t, w.mode); if (w.mode === 'dance') w.g.children.length && (w.g.rotation.y = want + (w.g.userData.turn ?? 0));
    }
    if (!calm) { const pa = this.petals.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { let y = pa.getY(i) - dt * (0.5 + (i % 5) * 0.12); if (y < 0) y = 16; pa.setXYZ(i, pa.getX(i) + Math.sin(t + i) * dt * 0.5, y, pa.getZ(i)); } pa.needsUpdate = true; this.balloons.forEach((b, i) => { const a = b.userData.a + t * 0.012; b.position.set(Math.sin(a) * 43, 13 + i * 3 + Math.sin(t * 0.6 + i) * 0.9, Math.cos(a) * 43); b.rotation.y = t * 0.12; }); this.clouds.forEach((c, i) => { c.position.x += Math.sin(t * 0.1 + i) * 0.008; }); this.boats.forEach((b) => { const a = b.userData.a + t * 0.02; b.position.set(Math.sin(a) * 46, -2.3 + Math.sin(t * 1.5 + a) * 0.18, Math.cos(a) * 46); b.rotation.set(0, a, Math.sin(t * 1.2 + a) * 0.06); }); }
    this.r.render(this.s, this.c);
    for (const e of this.layer.children) { const l = this.lots[e.p[0]]; if (!l) continue; v.copy(l.g.position); v.y = e.p[1] === 'b' ? l.top + 0.9 : -0.1; if (e.p[1] === 't') { v.x *= 0.99; v.z += 3.1; } v.project(this.c); const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; e.style.visibility = on ? '' : 'hidden'; if (on) e.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px) translate(-50%,-50%)`; }
  }
}
