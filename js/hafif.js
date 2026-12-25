// Kasabada dolaşan idoller: karttaki modelin aynısı, uzaktan görülecek kadar sadeleştirilmiş hâli.
import * as THREE from 'three';
import { idolFigure } from './shoujo.js';
import { textile } from './textiles.js';
import { silk } from './coiffure.js';
import { toon, glow } from './models.js';

const lit = toon.clone(); // sahnenin ışığını ve gölgesini alır, gece kararır
const flat = glow.clone(); flat.side = THREE.DoubleSide;
/** Göz ve makyaj ışıksız çizilir; günün saatine göre tonu buradan ayarlanır. */
export const tintTown = (mode) => { lit.color.set(mode === 'dusk' ? '#dfeaff' : '#ffffff'); flat.color.set({ day: '#ffffff', dusk: '#f2d9d2', night: '#a9aed0' }[mode] ?? '#ffffff'); }; // gün batımında beyaz kumaş ten rengine dönmesin

/** Yakın köşeleri birleştirir: her küçük hücrede renk başına bir köşe kalır, ezilen üçgenler atılır. Üst üste katmanlar renkten ayrılır. */
export function thin(g, cell, keep) {
  const p = g.attributes.position, tone = g.attributes.color, ix = g.index?.array, n = ix ? ix.length : p.count, cells = new Map(), rep = new Int32Array(p.count).fill(-1), used = [], out = [];
  const at = (i) => {
    if (rep[i] >= 0) return rep[i];
    // Kaydırma: orta çizgi hücre sınırına denk gelip dikişi açmasın.
    const k = (Math.floor(p.getX(i) / cell + 0.37) + 512) * 1048576 + (Math.floor(p.getY(i) / cell + 0.37) + 512) * 1024 + Math.floor(p.getZ(i) / cell + 0.37) + 512 + (tone ? (Math.round(tone.getX(i) * 7) * 64 + Math.round(tone.getY(i) * 7) * 8 + Math.round(tone.getZ(i) * 7)) * 2 ** 31 : 0); let r = cells.get(k);
    if (r === undefined) { r = used.length; used.push(i); cells.set(k, r); } return (rep[i] = r);
  };
  const seen = new Set();
  for (let i = 0; i < n; i += 3) {
    const a = at(ix ? ix[i] : i), b = at(ix ? ix[i + 1] : i + 1), c = at(ix ? ix[i + 2] : i + 2); if (a === b || b === c || a === c) continue;
    const s = [a, b, c].sort((x, y) => x - y), id = (s[0] * 65536 + s[1]) * 65536 + s[2]; if (seen.has(id)) continue; seen.add(id); out.push(a, b, c);
  }
  const o = new THREE.BufferGeometry();
  for (const name of keep) { const f = g.attributes[name]; if (!f) continue; const d = new Float32Array(used.length * f.itemSize); used.forEach((v, j) => { for (let c = 0; c < f.itemSize; c++) d[j * f.itemSize + c] = f.getComponent(v, c); }); if (name === 'position' || name === 'normal') { // hücrenin ortalaması: katmanlar arasındaki boşluk korunur
      d.fill(0); const c = new Float32Array(used.length); for (let i = 0; i < p.count; i++) { const j = rep[i]; if (j < 0) continue; c[j]++; for (let q = 0; q < 3; q++) d[j * 3 + q] += f.getComponent(i, q); }
      for (let j = 0; j < c.length; j++) { const l = name === 'position' ? c[j] : Math.hypot(d[j * 3], d[j * 3 + 1], d[j * 3 + 2]) || 1; for (let q = 0; q < 3; q++) d[j * 3 + q] /= l; } }
    o.setAttribute(name, new THREE.BufferAttribute(d, f.itemSize)); }
  o.setIndex(out); return o;
}

export function townIdol(key, r) {
  const g = idolFigure(key, r, true), made = new Map(), gone = [], all = [], size = new THREE.Vector3();
  g.traverse((m) => { if (m.isMesh) all.push(m); });
  const { head } = g.userData, inHead = (m) => { for (let x = m; x; x = x.parent) if (x === head) return true; return false; };
  for (const m of all) {
    // Kontur ve düşen gölge katmanları bu uzaklıkta görünmez.
    if (m.material.side === THREE.BackSide || m.material.blending === THREE.CustomBlending) { gone.push(m); continue; }
    const old = m.geometry, own = m.material.isShaderMaterial && m.material !== textile && m.material !== silk; // göz kendi parlaklığını korur
    if (!made.has(old)) { old.computeBoundingBox(); const s = old.boundingBox.getSize(size).length(); made.set(old, thin(old, inHead(m) ? Math.min(0.1, Math.max(0.014, s * 0.02)) : 0.095, own ? Object.keys(old.attributes) : ['position', 'normal', 'color'])); }
    m.geometry = made.get(old); if (!own) m.material = m.material.isMeshBasicMaterial && old.boundingBox.getSize(size).length() < 1.6 ? flat : lit; // küçük yüz ayrıntıları ışıksız m.castShadow = m.material === lit;
  }
  const olds = new Set([...made.keys(), ...gone.map((m) => m.geometry)]); for (const m of gone) { while (m.children.length) m.parent.add(m.children[0]); m.removeFromParent(); }
  olds.forEach((o) => o.dispose()); return g;
}
