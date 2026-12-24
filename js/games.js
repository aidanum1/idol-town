// Tarayıcıda oynanan mini oyunlar: Hafıza ve Yakala. Sonuç 0-1 arası puan, bırakılırsa null.
import { beep } from './concert.js';

function screen(title, body) {
  const root = document.createElement('div'); root.id = 'concert';
  root.innerHTML = `<header><span class="sc">${title}</span><span class="cb"></span><button class="btn w sm">Bırak</button></header>${body}`;
  document.body.append(root); return root;
}

export function playMemory(keys, pic, name) {
  return new Promise((done) => {
    const deck = [...keys, ...keys].map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const root = screen('Kart eşleştirme', `<div class="mem">${deck.map((k, i) => `<button data-n="${i}" aria-label="Kapalı kart ${i + 1}"><span class="f">${pic(k, 1)}<b>${name(k)}</b></span><span class="k">?</span></button>`).join('')}</div>`);
    const cb = root.querySelector('.cb'), cards = [...root.querySelectorAll('.mem button')]; let up = [], moves = 0, found = 0, wait = false;
    const end = (v) => { root.remove(); done(v); }, show = () => { cb.textContent = `${moves} hamle`; }; show();
    root.querySelector('header button').onclick = () => end(null);
    root.querySelector('.mem').onclick = (e) => {
      const b = e.target.closest('button'); if (!b || wait || b.classList.contains('on')) return;
      const i = +b.dataset.n; b.classList.add('on'); b.setAttribute('aria-label', name(deck[i])); up.push(i); beep(520, 0, 0.07);
      if (up.length < 2) return;
      moves++; show(); const [x, y] = up; up = [];
      if (deck[x] === deck[y]) { found++; beep(784, 0.05, 0.1); beep(1047, 0.12, 0.14); cards[x].classList.add('ok'); cards[y].classList.add('ok'); if (found === keys.length) { wait = true; setTimeout(() => end({ score: Math.max(0, Math.min(1, (30 - moves) / 18)), moves }), 900); } return; }
      wait = true; setTimeout(() => { for (const n of [x, y]) { cards[n].classList.remove('on'); cards[n].setAttribute('aria-label', `Kapalı kart ${n + 1}`); } wait = false; }, 750);
    };
  });
}

const LEN = 25;
export function playCatch() {
  return new Promise((done) => {
    const root = screen('0 puan', '<canvas aria-label="Yakala oyunu"></canvas>'), cv = root.querySelector('canvas'), g = cv.getContext('2d'), sc = root.querySelector('.sc'), cb = root.querySelector('.cb');
    let W, H, x = 0.5, pts = 0, max = 0, raf, last = performance.now(), dead = false, msg = '', msgT = -9; const t0 = last, items = [], keys = {};
    // Düşecekler baştan belli: puan, gerçekten yakalanabilecek toplam puana göre hesaplanır.
    for (let t = 1.2; t < LEN - 2.2; t += Math.max(0.36, 0.78 - t * 0.02)) { const r = Math.random(), k = r < 0.2 ? 'cloud' : r < 0.32 ? 'star' : 'light'; items.push({ t, k, x: 0.08 + Math.random() * 0.84, v: 0.42 + t * 0.012 }); if (k !== 'cloud') max += k === 'star' ? 3 : 1; }
    const size = () => { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
    const move = (e) => { const r = cv.getBoundingClientRect(); x = Math.min(0.94, Math.max(0.06, (e.clientX - r.left) / r.width)); }, key = (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); keys[e.key] = e.type === 'keydown'; } };
    const end = (quit) => { if (dead) return; dead = true; cancelAnimationFrame(raf); clearInterval(timer); removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('resize', size); root.remove(); done(quit ? null : { score: Math.max(0, Math.min(1, pts / (max * 0.85))), pts }); };
    const timer = setInterval(() => { if ((performance.now() - t0) / 1000 > LEN) end(); }, 100);
    const shape = (k, X, Y) => {
      g.save(); g.translate(X, Y); g.lineWidth = 3; g.strokeStyle = '#0d1333';
      if (k === 'light') { g.rotate(0.25); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-5, 2, 10, 26, 4); g.fill(); g.stroke(); g.shadowColor = '#ff8fa8'; g.shadowBlur = 16; g.fillStyle = '#ff6f86'; g.beginPath(); g.arc(0, -9, 14, 0, 7); g.fill(); g.shadowBlur = 0; g.stroke(); g.fillStyle = '#ffffffb0'; g.beginPath(); g.arc(-5, -13, 4, 0, 7); g.fill(); }
      if (k === 'star') { g.shadowColor = '#ffd53d'; g.shadowBlur = 18; g.fillStyle = '#ffd53d'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.5708, r = i % 2 ? 9 : 20; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.shadowBlur = 0; g.stroke(); }
      if (k === 'cloud') { g.fillStyle = '#7f8fb0'; for (const p of [[-13, 3, 11], [0, -5, 15], [14, 3, 11]]) { g.beginPath(); g.arc(...p, 0, 7); g.fill(); } g.strokeStyle = '#8ecbf2'; for (const a of [-11, 0, 11]) { g.beginPath(); g.moveTo(a, 17); g.lineTo(a - 3, 26); g.stroke(); } }
      g.restore();
    };
    const draw = () => {
      const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000), t = (n - t0) / 1000; last = n;
      x = Math.min(0.94, Math.max(0.06, x + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * dt * 1.15));
      g.fillStyle = '#1d2759'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff14'; for (let i = 0; i < 26; i++) g.fillRect((i * 97) % W, (i * 173 + t * 14) % H, 3, 3);
      const by = H - 62, bx = x * W;
      for (const o of items) {
        if (o.x == null || t < o.t) continue; const Y = (t - o.t) * o.v * H - 30, X = o.x * W;
        if (!o.d && Y > by - 26 && Y < by + 22 && Math.abs(X - bx) < 52) { o.d = 1; const v = { light: 1, star: 3, cloud: -2 }[o.k]; pts = Math.max(0, pts + v); msg = v > 0 ? `+${v}` : 'Islandın!'; msgT = t; beep(v > 0 ? 600 + v * 180 : 170, 0, 0.1, v > 0 ? 'triangle' : 'square', 0.08); }
        if (!o.d && Y < H + 40) shape(o.k, X, Y);
      }
      g.fillStyle = '#ff5a4e'; g.strokeStyle = '#0d1333'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx - 48, by); g.lineTo(bx + 48, by); g.lineTo(bx + 34, by + 40); g.lineTo(bx - 34, by + 40); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ffd53d'; g.beginPath(); g.roundRect(bx - 54, by - 7, 108, 14, 7); g.fill(); g.stroke();
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '34px "Lilita One", sans-serif';
      if (t < 1.6) { g.fillText('Yakala!', W / 2, H * 0.32); g.font = '700 16px Figtree, sans-serif'; g.fillText('Lightstick 1, yıldız 3 puan. Buluttan kaç.', W / 2, H * 0.32 + 30); } else if (t - msgT < 0.5) g.fillText(msg, bx, by - 24);
      sc.textContent = `${pts} puan`; cb.textContent = `${Math.max(0, Math.ceil(LEN - t))} sn`; raf = requestAnimationFrame(draw);
    };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move); addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('resize', size);
    root.querySelector('button').onclick = () => end(true); size(); draw();
  });
}
