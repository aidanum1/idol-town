// Mini oyunların ve ödül pencerelerinin arkasındaki anime köy manzarası. Durağan katman bir kez çizilir; bulut ve yapraklar akar.
const PAL = {
  day: { sky: ['#4aa8ec', '#a9def6', '#f2fbef'], sun: '#fffbe0', hill: ['#a9d3e2', '#8cc9a8', '#6dbb78'], field: ['#86d468', '#a3df74'], roof: '#5a6886', wall: '#fdf5e3', win: '#ffe9b8', cloud: '#ffffff', shade: '#d5e8f7' },
  dusk: { sky: ['#5563bd', '#f09a92', '#ffe2a6'], sun: '#fff0c2', hill: ['#c98f9f', '#9a7d9c', '#74688f'], field: ['#6d7d78', '#7f8c78'], roof: '#3c4068', wall: '#f0cfb2', win: '#ffdf87', cloud: '#ffd9c4', shade: '#e39a9a' },
  night: { sky: ['#121a4a', '#2c4187', '#6b80c4'], sun: '#fff6d6', hill: ['#46609c', '#334b80', '#263a68'], field: ['#26486a', '#2c5472'], roof: '#1d2652', wall: '#8b8fb8', win: '#ffdf87', cloud: '#7888c6', shade: '#5464a6' },
};
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
function hanok(x, X, Y, w, p) {
  const h = w * 0.3; x.fillStyle = p.wall; x.fillRect(X - w * 0.36, Y - h, w * 0.72, h); x.fillStyle = '#8a5a3f'; for (let i = 0; i <= 4; i++) x.fillRect(X - w * 0.36 + (w * 0.72 * i) / 4 - w * 0.012, Y - h, w * 0.024, h);
  x.fillStyle = p.win; for (let i = 0; i < 4; i++) x.fillRect(X - w * 0.36 + (w * 0.72 * (i + 0.22)) / 4, Y - h * 0.78, w * 0.1, h * 0.55);
  x.fillStyle = p.roof; x.beginPath(); x.moveTo(X - w * 0.56, Y - h * 1.02); x.quadraticCurveTo(X - w * 0.34, Y - h * 1.12, X - w * 0.25, Y - h * 1.95); x.quadraticCurveTo(X, Y - h * 1.78, X + w * 0.25, Y - h * 1.95); x.quadraticCurveTo(X + w * 0.34, Y - h * 1.12, X + w * 0.56, Y - h * 1.02); x.quadraticCurveTo(X + w * 0.3, Y - h * 0.86, X, Y - h * 0.86); x.quadraticCurveTo(X - w * 0.3, Y - h * 0.86, X - w * 0.56, Y - h * 1.02); x.fill();
  x.strokeStyle = '#ffffff30'; x.lineWidth = Math.max(1, w * 0.012); for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(X + i * w * 0.052, Y - h * 1.8); x.quadraticCurveTo(X + i * w * 0.07, Y - h * 1.2, X + i * w * 0.11, Y - h * 0.95); x.stroke(); }
}
function still(W, H, mode) {
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); c.width = W * d; c.height = H * d; const x = c.getContext('2d'), p = PAL[mode], r = rnd(42); x.scale(d, d);
  const g = x.createLinearGradient(0, 0, 0, H * 0.72); p.sky.forEach((k, i) => g.addColorStop([0, 0.6, 1][i], k)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (mode === 'night') { x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { x.globalAlpha = 0.3 + r() * 0.7; x.fillRect(r() * W, r() * H * 0.5, 2, 2); } x.globalAlpha = 1; }
  const sx = W * 0.74, sy = H * (mode === 'dusk' ? 0.46 : 0.16), glow = x.createRadialGradient(sx, sy, 10, sx, sy, H * 0.3); glow.addColorStop(0, p.sun + 'cc'); glow.addColorStop(1, p.sun + '00'); x.fillStyle = glow; x.fillRect(0, 0, W, H); x.fillStyle = p.sun; x.beginPath(); x.arc(sx, sy, Math.min(W, H) * 0.055, 0, 7); x.fill();
  p.hill.forEach((k, j) => { const y = H * (0.6 + j * 0.055), a = H * (0.17 - j * 0.045); x.fillStyle = k; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W + 8; i += 8) { const u = (i / Math.max(W, 500)) * 7 + j * 3; x.lineTo(i, y - a * (0.35 + 0.4 * Math.abs(Math.sin(u)) + 0.25 * Math.abs(Math.sin(u * 2.3 + 1)))); } x.lineTo(W, H); x.fill(); });
  x.fillStyle = p.field[0]; x.fillRect(0, H * 0.71, W, H); for (let i = 0; i < 9; i++) { x.fillStyle = p.field[i % 2]; const y = H * (0.71 + 0.3 * (i / 9) ** 1.5); x.beginPath(); x.ellipse(W / 2, y + H * 0.3, W * 1.3, H * 0.31, 0, 0, 7); x.fill(); }
  const s = Math.max(90, Math.min(190, W * 0.22)); for (const [u, k, y] of [[0.05, 0.8, 0.735], [0.3, 0.62, 0.722], [0.93, 1, 0.75], [0.66, 0.6, 0.722]]) hanok(x, W * u, H * y, s * k, p);
  const b = mode === 'day' ? ['#ff9fbd', '#ffc0d1', '#ffdbe5'] : mode === 'dusk' ? ['#d77f9c', '#eba0ae', '#f7c0bd'] : ['#8d6fb8', '#a588cb', '#c3a7de']; x.strokeStyle = '#7a5243'; x.lineCap = 'round';
  for (const k of [0, 1]) { x.save(); if (k) { x.translate(W, 0); x.scale(-1, 1); } x.lineWidth = 11; x.beginPath(); x.moveTo(-10, H * 0.03); x.quadraticCurveTo(W * 0.12, H * 0.05, W * 0.25, H * 0.015); x.stroke(); for (let i = 0; i < 70; i++) { const u = r(), q = 5 + r() * 12; x.fillStyle = b[i % 3]; x.beginPath(); x.arc(u * W * 0.28, H * 0.035 + (r() - 0.6) * H * 0.075, q, 0, 7); x.fill(); } x.restore(); }
  return c;
}
/** root'un arkasına manzarayı koyar; dönen işlev durdurur. */
export function backdrop(root, mode = 'day') {
  const cv = document.createElement('canvas'); cv.className = 'manzara'; cv.setAttribute('aria-hidden', 'true'); root.prepend(cv);
  const g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, p = PAL[mode], r = rnd(7), t0 = performance.now(); let W, H, base, raf;
  const leaf = Array.from({ length: 34 }, () => [r(), r(), 0.5 + r(), r() * 6]), cloud = Array.from({ length: 5 }, (_, i) => [i / 5 + r() * 0.1, 0.09 + r() * 0.26, 0.7 + r() * 0.8]);
  const size = () => { W = innerWidth; H = innerHeight; const d = Math.min(1.5, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); base = still(W, H, mode); if (calm) draw(); };
  const draw = () => {
    const t = (performance.now() - t0) / 1000; g.drawImage(base, 0, 0, W, H);
    for (const [u, v, k] of cloud) { const X = ((u + t * 0.006 * k) % 1.3) * W * 1.1 - W * 0.15, Y = v * H, s = k * Math.min(70, W * 0.11); for (const [c, o] of [[p.shade, s * 0.13], [p.cloud, 0]]) { g.fillStyle = c; g.beginPath(); for (const [a, b, q] of [[-1, 0.1, 0.42], [-0.45, -0.2, 0.6], [0.2, -0.3, 0.72], [0.85, 0, 0.5]]) { g.moveTo(X + a * s + q * s, Y + b * s + o); g.arc(X + a * s, Y + b * s + o, q * s, 0, 7); } g.fill(); } }
    for (const [u, v, k, a] of leaf) { const y = ((v + t * 0.045 * k) % 1.08) * H - 20, X = (((u + t * 0.018 * k) % 1.1) * W) + Math.sin(t * k + a) * 22; g.save(); g.translate(X, y); g.rotate(a + t * k); g.scale(1, 0.55 + 0.4 * Math.sin(t * 2 * k + a)); g.fillStyle = k > 1 ? '#ffd3df' : '#ff9dbb'; g.beginPath(); g.ellipse(0, 0, 7 * k, 4.6 * k, 0, 0, 7); g.fill(); g.restore(); }
    if (!calm) raf = requestAnimationFrame(draw);
  };
  addEventListener('resize', size); size(); if (!calm) draw(); return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
}
