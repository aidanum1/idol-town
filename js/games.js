// Tarayıcıda oynanan mini oyunlar: Kart Eşleştirme ve Işık Yağmuru. Sonuç 0-1 arası puan, bırakılırsa null.
import { beep, screen, board } from './concert.js';

const clamp = (x) => Math.max(0, Math.min(1, x));
/** twin: aynı idolün iki ayrı kostümü. Yalnızca aynı kostümler eş sayılır. */
export const memSpec = (l) => { const n = l < 3 ? 6 : l < 7 ? 8 : l < 13 ? 10 : 12; return { n, cols: n === 6 ? 3 : 4, sec: Math.round(n * (6.6 - 0.14 * l)), peek: Math.max(1.4, 3.2 - 0.09 * l), twin: l < 5 ? 0 : Math.min(4, Math.floor((l - 2) / 3)) }; };
export const catchSpec = (l) => ({ gap: Math.max(0.34, 0.74 - 0.02 * l), v: 0.36 + 0.02 * l, cloud: Math.min(0.42, 0.14 + 0.014 * l), goal: 0.5 + 0.011 * l });

/** cards: [idol, versiyon] çiftleri */
export function playMemory(l, cards, pic, name) {
  return new Promise((done) => {
    const p = memSpec(l), N = cards.length, deck = [...cards, ...cards].map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), id = (i) => deck[i].join('|');
    const root = screen(`Seviye ${l}`, `<p class="tip">Kartları aklında tut!</p><div class="mem" style="--c:${p.cols};--r:${(N * 2) / p.cols}">${deck.map(([k, r], i) => `<button data-n="${i}" class="on" style="--i:${i}" aria-label="Kapalı kart ${i + 1}"><span class="f">${pic(k, r)}<b>${name(k)}</b></span><span class="k"><i></i></span></button>`).join('')}</div>`, 'day', 'k-mem');
    const btn = [...root.querySelectorAll('.mem button')], tip = root.querySelector('.tip'); let up = [], moves = 0, found = 0, wait = true, t0 = 0, dead = false;
    const left = () => (t0 ? Math.max(0, p.sec - (performance.now() - t0) / 1000) : p.sec);
    const end = (quit) => { if (dead) return; dead = true; clearInterval(timer); clearTimeout(peek); root.remove(); if (quit) return done(null); const all = found === N; done({ moves, all, score: all ? 0.6 + 0.4 * (0.6 * clamp((N * 2.6 - moves) / (N * 1.1)) + 0.4 * clamp(left0 / p.sec / 0.45)) : (0.59 * found) / N }); };
    let left0 = 0; const hud = () => root.hud(`Seviye ${l}`, `${Math.ceil(left())} sn`, found / N, 1);
    const timer = setInterval(() => { hud(); if (t0 && !left() && !(found === N)) { wait = true; tip.textContent = 'Süre doldu'; t0 = 0; setTimeout(end, 700); } }, 200); hud();
    const peek = setTimeout(() => { btn.forEach((b) => b.classList.remove('on')); beep(440, 0, 0.12); wait = false; t0 = performance.now(); tip.textContent = p.twin ? 'Dikkat: aynı idolün farklı kostümü eş değildir' : 'Aynı kartları bul'; }, p.peek * 1000 + 700);
    root.querySelector('header button').onclick = () => end(true);
    root.querySelector('.mem').onclick = (e) => {
      const b = e.target.closest('button'); if (!b || wait || b.classList.contains('on')) return; const i = +b.dataset.n; b.classList.add('on'); b.setAttribute('aria-label', name(deck[i][0])); up.push(i); beep(520, 0, 0.07); if (up.length < 2) return;
      moves++; const [x, y] = up; up = [];
      if (id(x) === id(y)) { found++; hud(); beep(784, 0.05, 0.1); beep(1047, 0.12, 0.14); for (const n of [x, y]) setTimeout(() => btn[n].classList.add('ok'), 260); if (found === N) { left0 = left(); wait = true; t0 = 0; setTimeout(end, 900); } return; }
      wait = true; for (const n of [x, y]) btn[n].classList.add('no'); setTimeout(() => { for (const n of [x, y]) { btn[n].classList.remove('on', 'no'); btn[n].setAttribute('aria-label', `Kapalı kart ${n + 1}`); } if (t0) wait = false; }, 720);
    };
  });
}

const LEN = 25;
export function playCatch(l, me) {
  return new Promise((done) => {
    const p = catchSpec(l), root = screen(`Seviye ${l}`, `<div class="catcher" aria-hidden="true">${me}</div><canvas aria-label="Işık Yağmuru oyunu"></canvas>`, 'night', 'k-catch'), o = board(root), { cv, g } = o, el = root.querySelector('.catcher');
    let x = 0.5, tx = 0.5, pts = 0, max = 0, lives = 3, run = 0, magnet = -9, hurt = -9, raf, last = performance.now(), dead = false; const t0 = last, items = [], keys = {}, sparks = [], pops = [];
    // Düşecekler baştan belli: hedef, gerçekten yakalanabilecek puana göre hesaplanır. Ardışık ışıklar birbirine yakın düşer, yetişmek hep mümkündür.
    let px = 0.5; for (let t = 1.4; t < LEN - 1 / p.v - 0.1; t += p.gap * (1 - (t / LEN) * 0.25)) { const bad = Math.random() < p.cloud, star = !bad && Math.random() < 0.14, X = bad ? 0.08 + Math.random() * 0.84 : Math.max(0.08, Math.min(0.92, px + (Math.random() - 0.5) * 0.72)); if (!bad) px = X; items.push({ t, k: bad ? 'cloud' : star ? 'star' : 'light', x: X, c: Math.floor(Math.random() * 4), a: Math.random() * 6 }); if (!bad) max += star ? 3 : 1; }
    const goal = Math.max(5, Math.round(max * p.goal)), COL = ['#ff8fa8', '#ffd76a', '#86e3c4', '#9cc7ff'];
    const move = (e) => { const r = cv.getBoundingClientRect(); tx = Math.min(0.94, Math.max(0.06, (e.clientX - r.left) / r.width)); }, key = (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); keys[e.key] = e.type === 'keydown'; } };
    const end = (quit) => { if (dead) return; dead = true; cancelAnimationFrame(raf); clearInterval(timer); removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('resize', o.size); root.remove(); done(quit ? null : { pts, goal, lives, score: lives > 0 && pts >= goal ? 0.6 + 0.4 * clamp((pts - goal) / Math.max(1, max * 0.93 - goal)) : Math.min(0.59, (0.59 * pts) / goal) }); };
    const timer = setInterval(() => { if ((performance.now() - t0) / 1000 > LEN) end(); }, 100);
    const shape = (it, X, Y, t) => {
      g.save(); g.translate(X, Y); g.lineJoin = 'round';
      if (it.k === 'light') { const c = COL[it.c], h = g.createRadialGradient(0, -8, 2, 0, -8, 34); h.addColorStop(0, `${c}aa`); h.addColorStop(1, `${c}00`); g.fillStyle = h; g.fillRect(-36, -44, 72, 72); g.rotate(Math.sin(t * 3 + it.a) * 0.3); g.lineWidth = 2.5; g.strokeStyle = '#3a2f66'; g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(-4.5, 4, 9, 25, 4); g.fill(); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(0, -8, 14, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffffffc8'; g.beginPath(); g.ellipse(-5, -13, 4.5, 3, -0.6, 0, 7); g.fill(); g.fillStyle = '#ffffff90'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.57, r = i % 2 ? 3 : 7; g.lineTo(Math.cos(a) * r, Math.sin(a) * r - 7); } g.fill(); }
      if (it.k === 'star') { const h = g.createRadialGradient(0, 0, 3, 0, 0, 46); h.addColorStop(0, '#fff2a8cc'); h.addColorStop(1, '#ffd53d00'); g.fillStyle = h; g.fillRect(-46, -46, 92, 92); g.rotate(t * 1.6 + it.a); g.fillStyle = '#ffd95a'; g.strokeStyle = '#8a5a1c'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.5708, r = i % 2 ? 10 : 21; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }
      if (it.k === 'cloud') { g.fillStyle = '#5c6796'; g.strokeStyle = '#2b3160'; g.lineWidth = 3; for (const f of ['stroke', 'fill']) for (const c of [[-15, 3, 12], [0, -6, 16], [16, 3, 12]]) { g.beginPath(); g.arc(...c, 0, 7); g[f](); } g.fillStyle = '#7d89ba'; g.beginPath(); g.arc(-3, -9, 8, 0, 7); g.fill(); g.fillStyle = '#fff'; for (const s of [-6, 7]) { g.beginPath(); g.arc(s, 0, 3, 0, 7); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, -7); g.lineTo(-3, -4); g.moveTo(11, -7); g.lineTo(4, -4); g.stroke(); g.strokeStyle = '#ffe27a'; g.lineWidth = 3; g.beginPath(); g.moveTo(2, 15); g.lineTo(-4, 23); g.lineTo(3, 23); g.lineTo(-2, 32); g.stroke(); }
      g.restore();
    };
    const heart = (X, Y, on) => { g.save(); g.translate(X, Y); g.fillStyle = on ? '#ff7d8e' : '#ffffff40'; g.strokeStyle = '#3a2f66'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-18, -3, -9, -15, 0, -6); g.bezierCurveTo(9, -15, 18, -3, 0, 9); g.fill(); g.stroke(); g.restore(); };
    const word = (s, X, Y, px, c) => { g.font = `800 ${px}px "Baloo 2", sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = px * 0.2; g.strokeStyle = '#2a245c'; g.strokeText(s, X, Y); g.fillStyle = c; g.fillText(s, X, Y); };
    const draw = () => {
      const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000), t = (n - t0) / 1000, { W, H } = o; last = n; tx = Math.min(0.94, Math.max(0.06, tx + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * dt * 1.25)); const old = x; x += (tx - x) * Math.min(1, dt * 18);
      const by = H - 76, bx = x * W, pull = t - magnet < 4, reach = pull ? 118 : 54; g.clearRect(0, 0, W, H);
      if (pull) { const h = g.createRadialGradient(bx, by, 10, bx, by, reach + 30); h.addColorStop(0, '#ffe27a66'); h.addColorStop(1, '#ffe27a00'); g.fillStyle = h; g.fillRect(bx - 160, by - 160, 320, 320); }
      for (const it of items) {
        if (it.d || t < it.t) continue; const u = (t - it.t) * p.v, Y = u * (by + 30) - 30; let X = it.x * W; if (pull && it.k !== 'cloud' && Y > by - 190 && Math.abs(X - bx) < 150) { it.x += (x - it.x) * Math.min(1, dt * 9); X = it.x * W; }
        if (Y > by - 30 && Y < by + 24 && Math.abs(X - bx) < (it.k === 'cloud' ? 44 : reach)) {
          it.d = 1; const good = it.k !== 'cloud', v = it.k === 'star' ? 3 : 1; if (good) { pts += v; run++; if (run % 10 === 0) { magnet = t; pops.push({ s: 'Mıknatıs!', x: bx, y: by - 90, t, c: '#ffe27a' }); beep(1319, 0.1, 0.2); } pops.push({ s: `+${v}`, x: X, y: by - 46, t, c: '#fff' }); beep(560 + (run % 8) * 60 + v * 80, 0, 0.12, 'triangle', 0.09); } else { lives--; run = 0; hurt = t; pops.push({ s: 'Islandın!', x: bx, y: by - 90, t, c: '#ffb3b3' }); beep(150, 0, 0.2, 'square', 0.07); if (!lives) setTimeout(end, 700); }
          for (let i = 0; i < 12; i++) sparks.push({ x: X, y: by, vx: (Math.random() - 0.5) * 280, vy: -80 - Math.random() * 200, a: 0, c: good ? COL[i % 4] : '#8ecbf2' }); continue;
        }
        if (Y > H + 40) { it.d = 1; if (it.k !== 'cloud') run = 0; continue; } shape(it, X, Y, t);
      }
      for (let i = sparks.length; i--;) { const s = sparks[i]; s.a += dt; if (s.a > 0.6) { sparks.splice(i, 1); continue; } g.globalAlpha = 1 - s.a / 0.6; g.fillStyle = s.c; g.beginPath(); g.arc(s.x + s.vx * s.a, s.y + s.vy * s.a + 300 * s.a * s.a, 5 * (1 - s.a), 0, 7); g.fill(); } g.globalAlpha = 1;
      // sepet
      g.save(); g.translate(bx, by); g.rotate((x - old) * 9); g.strokeStyle = '#6b4530'; g.lineWidth = 3; g.fillStyle = '#d9a55c'; g.beginPath(); g.moveTo(-46, 0); g.lineTo(46, 0); g.quadraticCurveTo(42, 40, 26, 44); g.lineTo(-26, 44); g.quadraticCurveTo(-42, 40, -46, 0); g.fill(); g.stroke(); g.save(); g.clip(); g.lineWidth = 2; g.strokeStyle = '#a8733c'; for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(i * 9, 0); g.lineTo(i * 6, 46); g.stroke(); } for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-50, i * 12); g.lineTo(50, i * 12); g.stroke(); } g.restore(); g.strokeStyle = '#6b4530'; g.lineWidth = 3; g.fillStyle = '#f0c47c'; g.beginPath(); g.roundRect(-52, -7, 104, 14, 7); g.fill(); g.stroke(); g.restore();
      el.style.transform = `translate(${bx}px, 0) translateX(-50%) rotate(${(x - old) * 260}deg)`; el.classList.toggle('wet', t - hurt < 0.6);
      for (let i = pops.length; i--;) { const q = pops[i], a = t - q.t; if (a > 0.8) { pops.splice(i, 1); continue; } g.globalAlpha = 1 - a / 0.8; word(q.s, Math.max(60, Math.min(W - 60, q.x)), q.y - a * 60, 26, q.c); } g.globalAlpha = 1;
      for (let i = 0; i < 3; i++) heart(24 + i * 30, 26, i < lives); if (run > 2) word(`${run} seri`, W - 52, 32, 18, '#ffe27a');
      if (t < 1.9) { word('Işıkları topla!', W / 2, H * 0.3, 32, '#ffe27a'); word(`Hedef ${goal} puan · yıldız 3 puan · buluttan kaç`, W / 2, H * 0.3 + 32, Math.min(16, W / 25), '#fff'); }
      root.hud(`${pts}/${goal}`, `${Math.max(0, Math.ceil(LEN - t))} sn`, pts / max, goal / max); raf = requestAnimationFrame(draw);
    };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move); addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('resize', o.size); root.querySelector('button').onclick = () => end(true); draw();
  });
}
