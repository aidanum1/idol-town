// Ritim oyunu, sesler ve oyun ekranı çerçevesi. Melodi burada üretilen özgün bir döngüdür, kayıt kullanılmaz.
import { backdrop } from './manzara.js';
let ctx;
export const sound = { on: localStorage.getItem('it.sound') !== '0' };
const audio = () => (ctx ??= new (window.AudioContext || window.webkitAudioContext)());
export function beep(f = 660, t = 0, d = 0.12, type = 'triangle', v = 0.12) {
  if (!sound.on) return;
  try {
    const c = audio(), o = c.createOscillator(), g = c.createGain(), s = Math.max(c.currentTime, c.currentTime + t);
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
    o.connect(g).connect(c.destination); o.start(s); o.stop(s + d);
  } catch { /* ses yoksa oyun sessiz sürer */ }
}
export const jingle = (ns) => ns.forEach((n, i) => beep(n, i * 0.09, 0.2));

/** Oyun ekranı: üstte ahşap tabela (ad, geçme çizgili gösterge, bırak), arkada köy manzarası. */
export function screen(title, body, mode, cls) {
  const root = document.createElement('div'); root.id = 'concert'; root.className = `koy ${cls}`;
  root.innerHTML = `<header><span class="sc">${title}</span><span class="gauge" role="img" aria-label="İlerleme"><i></i><b></b></span><span class="cb"></span><button class="btn w sm">Bırak</button></header>${body}`;
  const stop = backdrop(root, mode), out = root.remove.bind(root), bar = root.querySelector('.gauge i'), sc = root.querySelector('.sc'), cb = root.querySelector('.cb'); document.body.append(root);
  root.remove = () => { stop(); out(); };
  /** v: 0-1 ilerleme, m: geçme çizgisi */
  root.hud = (a, b, v, m = 0.6) => { if (sc.textContent !== a) sc.textContent = a; if (cb.textContent !== b) cb.textContent = b; bar.style.width = `${Math.min(1, v) * 100}%`; bar.classList.toggle('ok', v >= m); root.querySelector('.gauge b').style.left = `${m * 100}%`; };
  return root;
}
/** Ekran çözünürlüğüne uyan tuval. */
export function board(root) {
  const cv = root.querySelector('canvas:not(.manzara)'), g = cv.getContext('2d'), o = { cv, g, W: 0, H: 0 };
  o.size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); o.W = r.width; o.H = r.height; cv.width = o.W * d; cv.height = o.H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  o.size(); return o;
}

const COL = ['#ff7d8e', '#ffc94d', '#4fd0aa', '#7db8ff'], KEYS = ['KeyQ', 'KeyW', 'KeyE', 'KeyR'], LBL = 'QWER';
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659]; // pentatonik ağırlıklı, her sıra kulağa uyar
const LEAD = 2.6, LEN = 26.5;
export const concertSpec = (l) => ({ beat: l < 6 ? 0.5 : l < 13 ? 0.46 : 0.42, fall: 1.95 - 0.048 * l, off: Math.min(0.75, 0.06 + 0.036 * l), pair: l < 5 ? 0 : Math.min(0.42, 0.05 + 0.02 * l), good: 0.23 - 0.004 * l, perfect: 0.1 - 0.0018 * l });

/** Şarkı: iki kısa ezgi A A B A düzeninde döner. Şerit, notanın inceliğini izler: dokundukça ezgiyi sen çalarsın. */
function compose(p) {
  const motif = () => { let n = 2 + Math.floor(Math.random() * 4); return Array.from({ length: 16 }, () => { n = Math.max(0, Math.min(7, n + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); return n; }); };
  const A = motif(), B = motif(), offA = A.map(() => Math.random() < p.off), offB = B.map(() => Math.random() < p.off), notes = [];
  for (let b = 0; LEAD + b * p.beat < LEN - 1.4; b++) {
    const bar = Math.floor(b / 8) % 4, m = bar === 2 ? B : A, of = bar === 2 ? offB : offA, k = b % 8, warm = b >= 8; if (k === 7 && !warm) continue;
    const s = m[k * 2], l = s >> 1; notes.push({ t: LEAD + b * p.beat, l, s });
    if (warm && k % 4 === 0 && Math.random() < p.pair) notes.push({ t: LEAD + b * p.beat, l: (l + 2) % 4, s: (s + 4) % 8 });
    if (warm && of[k]) notes.push({ t: LEAD + (b + 0.5) * p.beat, l: m[k * 2 + 1] >> 1, s: m[k * 2 + 1] });
  }
  return notes;
}

export function playConcert(l, band) {
  return new Promise((done) => {
    const p = concertSpec(l), root = screen(`Seviye ${l}`, `<div class="band" aria-hidden="true">${band}</div><canvas aria-label="Ritim oyunu"></canvas>`, 'dusk', 'k-concert'), o = board(root), { cv, g } = o, notes = compose(p), sparks = [];
    let pts = 0, combo = 0, best = 0, msg = '', msgC = '#fff', msgT = -9, raf, dead = false, n8 = 0;
    const flash = [-9, -9, -9, -9], t0 = performance.now(), now = () => (performance.now() - t0) / 1000, bandEl = root.querySelector('.band'); const bandY = 74 + Math.max(110, Math.min(190, innerHeight * 0.19)) + 6;
    /* Perspektifli yol: u 0 sahnede, 1 vuruş çizgisinde. */
    const geo = () => { const w = Math.min(o.W * 0.96, 560), y1 = o.H - 104, y0 = bandY; return { w, y0, y1, at: (u, lane) => { const k = u ** 1.7, h = (0.2 + 0.8 * k) * w; return [o.W / 2 + (lane / 4 - 0.5) * h, y0 + (y1 - y0) * k, h / 4]; } }; };
    const say = (m, c) => { msg = m; msgC = c; msgT = now(); };
    const hit = (i) => {
      const t = now(); flash[i] = t; const n = notes.filter((x) => !x.h && !x.m && x.l === i && Math.abs(x.t - t) < p.good).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0]; if (!n) { if (t > LEAD - 0.6) { pts = Math.max(0, pts - 0.3); combo = 0; say('Boşa vurdun', '#ffb3b3'); beep(130, 0, 0.07, 'square', 0.03); } return; } // rastgele basmak puan kaybettirir
      const top = Math.abs(n.t - t) < p.perfect, G = geo(), [x, y] = G.at(1, i + 0.5); n.h = 1; combo++; best = Math.max(best, combo); pts += top ? 1 : 0.65; say(top ? 'Harika!' : 'Güzel', top ? '#ffe27a' : '#d9f3ff');
      for (let k = 0; k < (top ? 14 : 7); k++) sparks.push([x, y, (Math.random() - 0.5) * 320, -90 - Math.random() * 260, t, COL[i]]); beep(SCALE[n.s] * 2, 0, 0.26, 'triangle', 0.13); beep(SCALE[n.s], 0, 0.2, 'sine', 0.08);
    };
    const key = (e) => { const i = KEYS.indexOf(e.code); if (i >= 0 && !e.repeat) { e.preventDefault(); hit(i); } };
    const tap = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(), w = geo().w; hit(Math.min(3, Math.max(0, Math.floor(((e.clientX - r.left - (o.W - w) / 2) / w) * 4)))); };
    const end = (quit) => { if (dead) return; dead = true; cancelAnimationFrame(raf); clearInterval(timer); removeEventListener('keydown', key); removeEventListener('resize', o.size); root.remove(); done(quit ? null : { acc: pts / notes.length, best }); };
    const music = () => { // davul ve bas; ezgiyi oyuncu çalar. Sekme arkada kaldıysa birikmiş vuruşlar atlanır.
      const st = p.beat / 2; if (n8 * st < now() - 0.3) n8 = Math.ceil(now() / st);
      while (n8 * st < now() + 0.15) { const at = n8 * st - now(), k = n8 % 16; if (k % 4 === 0) beep(70, at, 0.16, 'sine', 0.3); if (k % 8 === 4) beep(210, at, 0.07, 'square', 0.03); if (k % 2 === 0) beep(1900, at, 0.03, 'square', 0.018); if ([0, 3, 6, 10, 12].includes(k)) beep([131, 175, 196, 147][Math.floor(n8 / 16) % 4], at, 0.2, 'sawtooth', 0.045); n8++; }
    };
    const timer = setInterval(() => { music(); if (now() > LEN) end(); }, 60);
    const quad = (u0, u1, a, b, G) => { const [x0, y0] = G.at(u0, a), [x1] = G.at(u0, b), [x2, y2] = G.at(u1, b), [x3] = G.at(u1, a); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x2, y2); g.lineTo(x3, y2); g.closePath(); };
    const draw = () => {
      const t = now(), G = geo(), { W, H } = o, pulse = Math.max(0, 1 - ((t % p.beat) / p.beat) * 2.2), hot = Math.min(1, combo / 25); g.clearRect(0, 0, W, H);
      // sahne ışıkları
      g.globalCompositeOperation = 'screen'; for (let i = 0; i < 5; i++) { const a = Math.sin(t * 0.9 + i * 1.7) * 0.34, X = W * (0.1 + 0.2 * i), c = g.createLinearGradient(X, 0, X + a * H * 0.6, H * 0.6); c.addColorStop(0, `${COL[i % 4]}${hot > 0.5 ? 'aa' : '66'}`); c.addColorStop(1, `${COL[i % 4]}00`); g.fillStyle = c; g.beginPath(); g.moveTo(X - 6, 0); g.lineTo(X + 6, 0); g.lineTo(X + a * H * 0.6 + 60, H * 0.6); g.lineTo(X + a * H * 0.6 - 60, H * 0.6); g.fill(); } g.globalCompositeOperation = 'source-over';
      // yol
      for (let i = 0; i < 4; i++) { quad(0, 1.12, i, i + 1, G); const c = g.createLinearGradient(0, G.y0, 0, G.y1); c.addColorStop(0, '#2a245c55'); c.addColorStop(0.35, i % 2 ? '#2a2766e0' : '#342f7ae0'); c.addColorStop(1, i % 2 ? '#1f2158f2' : '#2a2b6cf2'); g.fillStyle = c; g.fill(); const f = Math.max(0, 1 - (t - flash[i]) * 5); if (f) { const q = g.createLinearGradient(0, G.y0, 0, G.y1); q.addColorStop(0, `${COL[i]}00`); q.addColorStop(1, COL[i]); g.globalAlpha = f * 0.6; g.fillStyle = q; g.fill(); g.globalAlpha = 1; } }
      g.lineWidth = 2; for (let i = 0; i < 5; i++) { const [a, b] = G.at(0, i), [c, d] = G.at(1.12, i); g.strokeStyle = i % 4 ? '#ffffff30' : `rgba(255,214,120,${0.5 + hot * 0.5})`; g.lineWidth = i % 4 ? 1.5 : 4; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      for (let b = Math.ceil((t - LEAD) / p.beat); b * p.beat + LEAD < t + p.fall; b++) { const u = 1 - (b * p.beat + LEAD - t) / p.fall; if (u < 0) continue; const [x, y, w] = G.at(u, 0); g.strokeStyle = b % 4 ? '#ffffff14' : '#ffffff3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 4, y); g.stroke(); }
      // sahne: idollerin ayak bastığı ahşap platform
      { const w = Math.min(W * 0.94, 520), x = (W - w) / 2, y = G.y0 - 12; g.fillStyle = '#5c3828'; g.beginPath(); g.roundRect(x, y, w, 30, 9); g.fill(); g.fillStyle = '#a5704e'; g.beginPath(); g.roundRect(x, y, w, 13, 7); g.fill(); for (let i = 0; i < 15; i++) { g.fillStyle = (Math.floor(t / p.beat) + i) % 3 ? '#ffe7a855' : '#ffe27a'; g.beginPath(); g.arc(x + (w * (i + 0.5)) / 15, y + 21, 3.6, 0, 7); g.fill(); } }
      // vuruş davulları
      for (let i = 0; i < 4; i++) { const [x, y, w] = G.at(1, i + 0.5), dn = Math.max(0, 1 - (t - flash[i]) * 7), R = w * 0.4 * (1 + pulse * 0.05 - dn * 0.1); g.fillStyle = '#5c3a2a'; g.beginPath(); g.ellipse(x, y + 9, R, R * 0.46, 0, 0, 7); g.fill(); g.fillStyle = '#fff4d8'; g.beginPath(); g.ellipse(x, y, R, R * 0.46, 0, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = COL[i]; g.stroke(); g.fillStyle = COL[i]; g.globalAlpha = 0.35 + dn * 0.65; g.beginPath(); g.ellipse(x, y, R * 0.56, R * 0.25, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#33294a'; g.font = '800 17px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.fillText(LBL[i], x, y + 6); }
      for (const n of notes) {
        if (!n.h && !n.m && t - n.t > p.good) { n.m = 1; if (combo > 9) beep(140, 0, 0.12, 'square', 0.04); combo = 0; say('Kaçtı', '#ffb3b3'); }
        const u = 1 - (n.t - t) / p.fall; if (n.h || u < 0 || u > 1.14) continue; const [x, y, w] = G.at(u, n.l + 0.5), R = w * 0.36;
        g.globalAlpha = n.m ? 0.25 : Math.min(1, u * 5); g.fillStyle = '#00000040'; g.beginPath(); g.ellipse(x, y + R * 0.3, R * 1.05, R * 0.42, 0, 0, 7); g.fill(); g.fillStyle = COL[n.l]; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.5, R * 0.1); g.beginPath(); g.ellipse(x, y, R, R * 0.56, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffffffb8'; g.beginPath(); g.ellipse(x - R * 0.3, y - R * 0.2, R * 0.34, R * 0.13, -0.3, 0, 7); g.fill(); g.globalAlpha = 1;
      }
      while (sparks.length && t - sparks[0][4] > 0.65) sparks.shift(); for (const [a, b, c, d, s, k] of sparks) { const u = t - s; g.globalAlpha = 1 - u / 0.65; g.fillStyle = k; g.save(); g.translate(a + c * u, b + d * u + 380 * u * u); g.rotate(u * 9 + c); g.fillRect(-4, -4, 8, 8); g.restore(); } g.globalAlpha = 1;
      // seyirci: sallanan lightstickler
      for (let i = 0; i < 26; i++) { const X = ((i + 0.5) / 26) * W, side = Math.abs(X - W / 2) / (W / 2), Y = H + 14 - side * 14 - Math.abs(Math.sin(t * Math.PI / p.beat + i)) * 6, a = Math.sin((t * Math.PI) / p.beat + (i % 3) * 0.3) * 0.32; g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = '#1b1a44'; g.beginPath(); g.arc(0, 6, 15, 0, 7); g.fill(); g.fillStyle = '#fff6e2'; g.fillRect(-2, -26, 4, 20); g.fillStyle = COL[(i + (hot > 0.5 ? Math.floor(t / p.beat) : 0)) % 4]; g.globalAlpha = 0.35; g.beginPath(); g.arc(0, -31, 12, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(0, -31, 6.5, 0, 7); g.fill(); g.restore(); }
      const word = (s, y, px, c, k = 1) => { g.save(); g.translate(W / 2, y); g.scale(k, k); g.font = `800 ${px}px "Baloo 2", sans-serif`; g.textAlign = 'center'; g.lineWidth = px * 0.2; g.lineJoin = 'round'; g.strokeStyle = '#2a245c'; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
      if (t < LEAD - 0.5) { word(String(Math.max(1, Math.ceil((LEAD - 0.5 - t) / 0.7))), H * 0.5, 74, '#ffe27a', 1 + pulse * 0.1); word('Notalar davula gelince şeride dokun', H * 0.5 + 40, Math.min(19, W / 21), '#fff'); }
      else { if (t - msgT < 0.45) word(msg, H * 0.52, 32, msgC, 1.25 - Math.min(0.25, (t - msgT) * 2)); if (combo > 4) word(`${combo} seri`, H * 0.52 + 32, 20, '#fff'); }
      bandEl.style.transform = `translate(-50%, ${-pulse * 5}px)`; root.hud(`Seviye ${l}`, `%${Math.round((pts / notes.length) * 100)}`, pts / notes.length); raf = requestAnimationFrame(draw);
    };
    addEventListener('keydown', key); addEventListener('resize', o.size); cv.addEventListener('pointerdown', tap); root.querySelector('button').onclick = () => end(true); draw();
  });
}
