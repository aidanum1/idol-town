// 3D sahne: plak şeklindeki kasaba, kart görselleri ve kuluçka gösterimi.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadFabrics } from './textiles.js';
import { idolFigure } from './shoujo.js';
import { townIdol, tintTown } from './hafif.js';
import { aura, dropAura } from './aura.js';
import { P, mesh, drop, animate, eggMesh, cracks, toon, glow } from './models.js';
import { building, emptyLot, decor, village, timeOf, smoke } from './koy.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const lights = (s, k = 1) => { s.add(new THREE.HemisphereLight('#ffffff', '#b9c6ea', 1.55 * k)); const d = new THREE.DirectionalLight('#fff1d6', 2.05 * k); d.position.set(16, 30, 20); s.add(d); return d; };

// Figür sabit kalır, kamera çevresinde dolaşır.
export function frameFigure(camera, model, angle, closeUp) {
  const h = model.userData.height;
  const y = h * (closeUp ? .879 : .482) + model.position.y;
  const span = h * (closeUp ? .313 : 1.19) * Math.max(1, (closeUp ? .76 : .44) / camera.aspect);
  const d = span / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  camera.position.set(-Math.sin(angle)*d, y + h * (closeUp ? .046 : .155), Math.cos(angle)*d);
  camera.lookAt(0,y,0);
}

/* ---------- kart görselleri ---------- */
const cache = new Map(), wait = [];
let tr, ts, tc, busyT = false;
function renderThumb(id) {
  if (!tr) {
    tr = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); tr.setSize(330, 390, false);
    ts = new THREE.Scene(); lights(ts); tc = new THREE.PerspectiveCamera(24, 220 / 260, 0.1, 100);
  }
  const [k, a, b] = id.split('|'); let o;
  let fx; if (k === 'i') { o = idolFigure(a, +b); frameFigure(tc, o, -.21, true); fx = aura(a, +b, o.userData.height); fx.tick(3); ts.add(fx); }
  else if (k === 'e') { o = eggMesh(a); o.rotation.set(0.05, 0.4, 0.1); tc.position.set(0, 1.9, 6.6); tc.lookAt(0, 1.02, 0); }
  else { o = k === 'd' ? decor(a, +b || 1) : building(a, +b || 1); if (k === 'd') o.position.set(0, 0, 0); o.rotation.y = -0.45; const y = new THREE.Box3().setFromObject(o).max.y, z = Math.max(1, y / 5.6); if (k === 'd') { const q = Math.max(0.5, y / 6.2); tc.position.set(0, y / 2 + 4.6 * q, 19.5 * q); } else tc.position.set(0, y / 2 + 5.5 * z, 19.5 * z); tc.lookAt(0, y / 2, 0); }
  ts.add(o); tr.render(ts, tc); const url = tr.domElement.toDataURL(); ts.remove(o); drop(o); if (fx) { ts.remove(fx); dropAura(fx); } cache.set(id, url); return url;
}
function queueThumb(im) {
  wait.push(im);
  if (!busyT) { busyT = true; requestAnimationFrame(pump); }
}
const pump = () => { const t = performance.now(); while (wait.length && performance.now() - t < 10) { const im = wait.shift(); if (im.isConnected) im.src = cache.get(im.dataset.th) ?? renderThumb(im.dataset.th); } if (wait.length) requestAnimationFrame(pump); else busyT = false; };
if (webgl) {
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target);
    const im = e.target;
    if (im.dataset.th[0] === 'i') loadFabrics().finally(() => queueThumb(im));
    else queueThumb(im);
  } }, { rootMargin: '250px' });
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) for (const im of n.matches('img[data-th]') ? [n] : n.querySelectorAll('img[data-th]')) { const c = cache.get(im.dataset.th); if (c) im.src = c; else io.observe(im); } }).observe(document.body, { childList: true, subtree: true });
}

/* ---------- pencere içi canlı gösterim ---------- */
export class Viewer {
  constructor(el) {
    this.el = el; this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true }); this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.append(this.r.domElement); this.s = new THREE.Scene(); lights(this.s); this.c = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
    const pod = [P(new THREE.CylinderGeometry(1.5, 1.7, 0.3, 48), '#ffffff', [0, -0.12, 0]), P(new THREE.CylinderGeometry(1.36, 1.36, 0.04, 48), '#ff8fa8', [0, 0.05, 0])], pw = Array.from({ length: 16 }, (_, i) => P('sph', i % 2 ? '#ffd53d' : '#8ff0cf', [Math.sin(i * 0.3927) * 1.6, -0.1, Math.cos(i * 0.3927) * 1.6], 0.075)); this.pod = new THREE.Group().add(mesh(pod), mesh(pw, glow, false)); this.pod.visible = false; this.s.add(this.pod); this.spin = 0; this.shards = []; this.shake = 0; let px = null;
    el.addEventListener('pointerdown', (e) => { px = e.clientX; }); el.addEventListener('pointermove', (e) => { if (px !== null) { this.spin += (e.clientX - px) * 0.012; px = e.clientX; } });
    for (const x of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(x, () => { px = null; });
    if (!el.closest('button')) {
      const zoom = document.createElement('button');
      zoom.className = 'btn sm w portrait-toggle';
      zoom.type = 'button';
      zoom.textContent = 'Yakın plan';
      zoom.onclick = () => {
        this.closeUp = !this.closeUp;
        zoom.textContent = this.closeUp ? 'Tam boy' : 'Yakın plan';
      };
      el.append(zoom);
    }
    this.t0 = performance.now(); this.loop();
  }
  set(o, kind) { if (this.fx) { this.s.remove(this.fx); dropAura(this.fx); this.fx = null; } if (this.o) { this.s.remove(this.o); drop(this.o); } this.o = o; this.frame = null; this.kind = kind; this.pod.visible = kind === 'idol'; this.el.classList.toggle('figure', this.pod.visible); this.s.add(o); }
  idol(k, r) {
    this.set(idolFigure(k, r), 'idol');
    loadFabrics().then(() => { this.frame = null; });
    this.spin = -.19;
    this.o.position.y = .08;
    this.fx = aura(k, r, this.o.userData.height); this.fx.position.y = .08; this.s.add(this.fx);
    this.pod.scale.set(.59,.36,.59); this.pod.position.y=.048;
    this.el.style.cursor = 'grab';
  }
  egg(t) { const g = new THREE.Group(); g.add(eggMesh(t)); this.set(g, 'egg'); }
  crack(n) { this.o.add(cracks(n)); this.shake = 1; }
  burst(cols) { for (let i = 0; i < 26; i++) { const m = mesh([P(['cone', 'star', 'heart'][i % 3], cols[i % cols.length], [0, 0, 0], i % 3 ? 0.17 : [0.24, 0.1, 0.28])], toon, false); m.position.set(0, 1.1, 0); const a = i * 2.4; m.userData.v = new THREE.Vector3(Math.sin(a) * (1.5 + (i % 4)), 3 + (i % 5), Math.cos(a) * 2); this.s.add(m); this.shards.push(m); } }
  loop = () => {
    if (!this.el.isConnected) { drop(this.s); this.r.dispose(); this.r.forceContextLoss(); return; }
    requestAnimationFrame(this.loop);
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.c.aspect = w / h; this.c.updateProjectionMatrix(); }
    const t = (performance.now() - this.t0) / 1000;
    if (this.o) {
      if (this.kind === 'idol') frameFigure(this.c, this.o, this.spin, this.closeUp);
      else { this.shake *= 0.94; this.o.rotation.set(0, this.spin + (calm ? 0 : Math.sin(t * 0.7) * 0.25), Math.sin(t * (this.shake > 0.05 ? 34 : 3.2)) * (0.045 + this.shake * 0.14)); this.c.position.set(0, 2.1, 7.4); this.c.lookAt(0, 1.02, 0); }
    }
    for (const m of this.shards) { m.userData.v.y -= 0.2; m.position.addScaledVector(m.userData.v, 0.016); m.rotation.x += 0.2; m.rotation.z += 0.15; if (m.position.y < -6 && m.parent) { this.s.remove(m); drop(m); } }
    if (this.fx) this.fx.tick(calm ? 3 : t);
    if (calm && this.kind === 'idol' && this.shards.every(m => !m.parent)) {
      const frame = [this.spin,this.closeUp,w,h].join('|');
      if (this.frame === frame) return;
      this.frame = frame;
    }
    this.r.render(this.s, this.c);
  };
}

/* ---------- kasaba ---------- */
// 8 arsa iç halkada, sonraki 16 arsa dış halkada.
const OUT = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
const lotAt = (i) => (i < 8 ? { a: (i / 8) * Math.PI * 2, r: 15 } : { a: ((OUT[i - 8] + 0.5) / 16) * Math.PI * 2, r: 27.5 });

export class Town {
  constructor(el, on) {
    this.el = el; this.on = on; this.lots = []; this.walk = new Map(); this.queue = []; this.salt = Math.random() * 1e6; this.paused = false;
    const r = (this.r = new THREE.WebGLRenderer({ antialias: true })); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; el.prepend(r.domElement);
    const mode = timeOf(+(new URLSearchParams(location.search).get('saat') ?? new Date().getHours())); el.classList.toggle('night', mode === 'night'); tintTown(mode); r.toneMapping = THREE.NoToneMapping;
    const s = (this.s = new THREE.Scene()); this.v = village(s, mode, calm);
    const sun = this.v.sun; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 130 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
    this.c = new THREE.PerspectiveCamera(36, 1, 0.5, 900); this.c.position.set(0, 34, 50);
    const o = (this.o = new OrbitControls(this.c, r.domElement)); Object.assign(o, { enableDamping: true, minDistance: 16, maxDistance: 100, minPolarAngle: 0.35, maxPolarAngle: 1.43, enablePan: true, screenSpacePanning: false }); o.target.set(0, 1, 2); o.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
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
    if (!calm) { this.home = this.c.position.clone(); this.c.position.set(34, 12, 78); r.domElement.addEventListener('pointerdown', () => { this.home = null; }); r.domElement.addEventListener('wheel', () => { this.home = null; }, { passive: true }); } this.clock = new THREE.Clock(); this.t = 0; r.setAnimationLoop(() => this.tick());
  }
  deco() {
    this.balloons = ['fandom', 'gen4', 'sahne'].map((t, i) => { const g = new THREE.Group(), e = eggMesh(t); e.scale.setScalar(2); e.castShadow = false; g.add(e, mesh([P('box', '#c98b4f', [0, -1.6, 0], [1.1, 0.8, 1.1]), P('cyl', '#7a5236', [-0.45, -0.6, 0], [0.03, 1.8, 0.03], [0, 0, 0.12]), P('cyl', '#7a5236', [0.45, -0.6, 0], [0.03, 1.8, 0.03], [0, 0, -0.12])], toon, false)); g.userData.a = i * 2.1 + 2.4; this.s.add(g); return g; });
    this.fx = [];
  }
  ground(n) { if (this.gn === n) return; this.gn = n; this.v.setBig(n); this.o.maxDistance = n > 8 ? 100 : 84; }
  /** Durumu sahneye yansıtır; yalnızca değişen arsalar yeniden kurulur. */
  update(st) {
    this.ground(st.lots.length); this.dec ??= {};
    for (const id of new Set([...Object.keys(this.dec), ...Object.keys(st.decor ?? {})])) { const l = st.decor?.[id] ?? 0, o = this.dec[id]; if (o?.l === l) continue; if (o) { this.s.remove(o.g); drop(o.g); delete this.dec[id]; } if (l) { const g = decor(id, l); this.s.add(g); this.dec[id] = { g, l }; } }
    while (this.lots.length > st.lots.length) this.kill(this.lots.pop());
    st.lots.forEach((b, i) => {
      const sig = b ? `${b.t}${b.l}` : '-'; if (this.lots[i]?.sig === sig) return;
      const old = this.lots[i]; if (old) this.kill(old);
      const g = b ? building(b.t, b.l) : emptyLot(), p = lotAt(i); g.position.set(Math.sin(p.a) * p.r, 0, Math.cos(p.a) * p.r); g.rotation.y = p.a + (Math.cos(p.a) < -0.3 ? 0 : 0) ; g.rotation.y = Math.cos(p.a) > 0.2 ? p.a : p.a + Math.PI;
      g.userData.tap = ['lot', i]; if (g.userData.smoke && !calm) g.add(smoke(g.userData.smoke)); this.s.add(g); this.lots[i] = { g, sig, top: b ? new THREE.Box3().setFromObject(g).max.y + 0.1 : 2.4, born: old ? performance.now() : 0 };
    });
    // Meydanda yalnızca kasaba sahibinin idolleri dolaşır; her idol bir kez, en iyi kostümüyle. Kadro kalabalıksa her açılışta başkaları çıkar.
    const best = new Map(); for (const i of st.idols) { const o = best.get(i.k); if (!o || i.r > o.r || (i.r === o.r && i.h >= 0 && o.h < 0)) best.set(i.k, i); }
    const mix = (i) => (Math.imul(i.u + 1, 2654435761) ^ this.salt) >>> 0, live = [...best.values()].sort((a, b) => mix(a) - mix(b)).slice(0, innerWidth < 760 ? 12 : 22), keep = new Map(live.map((i) => [i.u, `${i.k}|${i.r}`]));
    for (const [u, w] of this.walk) if (keep.get(u) !== w.id) { this.s.remove(w.g); dropAura(w.fx); drop(w.g); this.walk.delete(u); }
    const dorms = st.lots.flatMap((b, n) => (b?.t === 'dorm' ? [n] : [])), home = (i) => (st.lots[i.h]?.t === 'dorm' ? i.h : dorms[i.u % dorms.length] ?? i.u % 8);
    this.queue = live.filter((i) => !this.walk.has(i.u)); for (const i of live) { const w = this.walk.get(i.u), h = home(i); if (w) { w.a = lotAt(h).a; w.r = h < 8 ? 8.8 : 20.3; } } this.homeOf = home;
  }
  /** Sıradaki idolü kasabaya getirir. Kare atlamasın diye arka arkaya değil, aralıklarla kurulur. */
  arrive() {
    const i = this.queue.shift(); if (!i || this.walk.has(i.u)) return; const g = townIdol(i.k, i.r), h = this.homeOf(i); g.scale.setScalar(0.01); g.userData.tap = ['idol', i.u];
    const fx = aura(i.k, i.r, g.userData.height, true); g.add(fx); fx.tick(i.u % 97); this.s.add(g);
    this.walk.set(i.u, { g, fx, id: `${i.k}|${i.r}`, born: this.t, a: lotAt(h).a, r: h < 8 ? 8.8 : 20.3, off: ((i.u * 0.618) % 1) * 1.1 - 0.55, dir: i.u % 2 ? 1 : -1, until: 0, mode: 'walk', lane: (i.u % 4) * 0.62, slot: this.walk.size });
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
    const dt = Math.min(0.05, this.clock.getDelta()); if (this.paused || document.hidden) { this.q = this.q && { t: performance.now(), n: 0, k: this.q.k }; return; }
    this.t += dt; if (this.queue.length && performance.now() > (this.nextIn ?? 0)) { const b = performance.now(); this.arrive(); this.nextIn = performance.now() + Math.max(180, (performance.now() - b) * 2); } const t = this.t, v = new THREE.Vector3(); if (this.home) { this.c.position.lerp(this.home, 1 - Math.exp(-dt * 1.7)); if (this.c.position.distanceTo(this.home) < 0.3) this.home = null; } this.o.target.clampLength(0, 26); this.o.target.y = 1; this.o.update();
    this.v.tick(t); if (!calm) for (const id in this.dec) this.dec[id].g.userData.tick?.(t);
    for (const l of this.lots) { const k = Math.min(1, (performance.now() - l.born) / 420); l.g.scale.setScalar(k < 1 ? 0.3 + 0.7 * k + 0.25 * Math.sin(k * Math.PI) : 1); }
    const party = t < (this.partyT ?? 0), cnt = this.walk.size;
    if (!party && !calm && t > (this.nextParty ??= t + 14) && cnt >= 3) { this.nextParty = t + 45; this.party(); }
    if (party && Math.random() < 0.05) this.pop(new THREE.Vector3(Math.sin(t * 9) * 5, 3, Math.cos(t * 9) * 5), Math.random() < 0.5 ? 'heart' : 'star', 2);
    for (const m of [...this.fx]) { const d = m.userData; d.v.y -= 14 * dt; d.life -= dt; m.position.addScaledVector(d.v, dt); m.rotation.y += dt * 7; m.scale.setScalar(Math.max(0.01, Math.min(1, d.life * 2))); if (d.life <= 0) { this.s.remove(m); this.fx.splice(this.fx.indexOf(m), 1); } }
    for (const w of this.walk.values()) {
      if (w.born != null) { const q = Math.min(1, (t - w.born) / 0.5); w.g.scale.setScalar(0.82 * (q + 0.3 * Math.sin(q * Math.PI))+ 0.001); if (q === 1) { w.g.scale.setScalar(0.82); w.born = null; } }
      if (!calm) w.fx.tick(t + (w.g.userData.tap[1] % 97));
      if (party) { const a = (w.slot / cnt) * 6.283, r = 4.6 + (cnt > 12 ? (w.slot % 2) * 1.8 : 0), k = Math.min(1, dt * 3); w.g.position.x += (Math.sin(a) * r - w.g.position.x) * k; w.g.position.z += (Math.cos(a) * r - w.g.position.z) * k; w.g.userData.seed = 0; w.back = 1; animate(w.g, t, 'dance'); w.g.rotation.y = a + (w.g.userData.turn ?? 0); continue; }
      if (t > w.until) { w.mode = w.mode === 'walk' && !calm ? (Math.random() < 0.6 ? 'dance' : 'idle') : calm ? 'idle' : 'walk'; w.until = t + 3 + Math.random() * 5; }
      if (w.mode === 'walk') { w.off += (w.dir * dt * 1.7) / w.r; if (Math.abs(w.off) > 0.62) { w.off = Math.sign(w.off) * 0.62; w.dir *= -1; } }
      const a = w.a + w.off, r = w.r + w.lane; v.set(Math.sin(a) * r, 0.05, Math.cos(a) * r); if (w.back) { w.back = Math.max(0, w.back - dt * 0.6); w.g.position.lerp(v, w.back ? 0.06 : 1); } else w.g.position.copy(v); if (w.mode === 'jump') w.g.position.y = Math.abs(Math.sin(t * 7)) * 1.1;
      const want = w.mode === 'walk' ? a + (w.dir * Math.PI) / 2 : Math.atan2(this.c.position.x - w.g.position.x, this.c.position.z - w.g.position.z); w.g.rotation.y += Math.atan2(Math.sin(want - w.g.rotation.y), Math.cos(want - w.g.rotation.y)) * 0.12;
      animate(w.g, t, w.mode); if (w.mode === 'dance') w.g.children.length && (w.g.rotation.y = want + (w.g.userData.turn ?? 0));
    }
    if (!calm) { this.balloons.forEach((b, i) => { const a = b.userData.a + t * 0.012; b.position.set(Math.sin(a) * 43, 13 + i * 3 + Math.sin(t * 0.6 + i) * 0.9, Math.cos(a) * 43); b.rotation.y = t * 0.12; }); }
    // Gölge üç karede bir yenilenir; cihaz zorlanırsa çözünürlük kademeli iner.
    this.n = (this.n ?? 0) + 1; this.r.shadowMap.autoUpdate = false; this.r.shadowMap.needsUpdate = this.n % 3 === 0 || this.n < 3;
    const q = (this.q ??= { t: performance.now(), n: 0, k: Math.min(devicePixelRatio, 2) }); if (++q.n === 60) { const ms = (performance.now() - q.t) / 60; q.t = performance.now(); q.n = 0; if (this.n > 150 && ms > 38 && ms < 200 && q.k > 0.8) { q.k = Math.max(0.8, q.k * 0.82); this.r.setPixelRatio(q.k); } }
    this.r.render(this.s, this.c);
    for (const e of this.layer.children) { const l = this.lots[e.p[0]]; if (!l) continue; v.copy(l.g.position); v.y = e.p[1] === 'b' ? l.top + 0.9 : -0.1; if (e.p[1] === 't') { v.x *= 0.99; v.z += 3.1; } v.project(this.c); const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; e.style.visibility = on ? '' : 'hidden'; if (on) e.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px) translate(-50%,-50%)`; }
  }
}
