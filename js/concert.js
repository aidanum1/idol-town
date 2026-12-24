// Ritim oyunu ve sesler. Melodi burada üretilen özgün bir döngüdür, kayıt kullanılmaz.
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

const COL = ['#ff5a4e', '#ffd53d', '#35d0a5', '#8ecbf2'], KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], LBL = 'DFJK';
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
const BEAT = 0.5, LEAD = 2.6, LEN = 26.5;

export function playConcert() {
  return new Promise((done) => {
    const root = document.createElement('div'); root.id = 'concert';
    root.innerHTML = '<header><span class="sc">%0</span><span class="cb"></span><button class="btn w sm">Bırak</button></header><canvas aria-label="Ritim oyunu"></canvas>';
    document.body.append(root);
    const cv = root.querySelector('canvas'), g = cv.getContext('2d');
    const notes = [];
    for (let b = 0; LEAD + b * BEAT < LEN - 1.5; b++) {
      const dense = b > 16 && Math.random() < 0.45;
      if (b % 8 !== 7) notes.push({ t: LEAD + b * BEAT, l: Math.floor(Math.random() * 4) });
      if (dense) notes.push({ t: LEAD + (b + 0.5) * BEAT, l: Math.floor(Math.random() * 4) });
    }
    let pts = 0, combo = 0, best = 0, msg = '', msgT = -9, raf, W, H, dead = false, beatN = 0;
    const flash = [-9, -9, -9, -9], t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
    const size = () => { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
    const say = (m) => { msg = m; msgT = now(); };
    const hit = (l) => {
      const t = now(); flash[l] = t;
      const n = notes.filter((x) => !x.h && x.l === l && Math.abs(x.t - t) < 0.24).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
      if (!n) return;
      const e = Math.abs(n.t - t); n.h = 1; combo++; best = Math.max(best, combo);
      pts += e < 0.09 ? 1 : 0.65; say(e < 0.09 ? 'Harika!' : 'Güzel'); beep(SCALE[(l * 2 + combo) % 8] * 2, 0, 0.16, 'triangle', 0.1);
    };
    const key = (e) => { const i = KEYS.indexOf(e.code); if (i >= 0 && !e.repeat) { e.preventDefault(); hit(i); } };
    const tap = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); hit(Math.min(3, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 4)))); };
    const end = (quit) => {
      if (dead) return; dead = true; cancelAnimationFrame(raf); clearInterval(timer);
      removeEventListener('keydown', key); removeEventListener('resize', size); root.remove();
      done(quit ? null : { acc: pts / notes.length, best });
    };
    const music = () => {
      // Sekme arkada kaldıysa birikmiş vuruşları atla.
      if (beatN * BEAT / 2 < now() - 0.3) beatN = Math.ceil(now() / (BEAT / 2));
      while (beatN * BEAT / 2 < now() + 0.15) {
        const at = beatN * BEAT / 2 - now(), k = beatN % 16;
        if (k % 4 === 0) beep(70, at, 0.16, 'sine', 0.3);
        if (k % 4 === 2) beep(1900, at, 0.03, 'square', 0.025);
        if ([0, 3, 6, 10, 12].includes(k)) beep([131, 175, 196, 147][Math.floor(beatN / 16) % 4], at, 0.2, 'sawtooth', 0.05);
        if ([2, 5, 9, 14].includes(k)) beep(SCALE[(beatN * 3) % 7], at, 0.14, 'triangle', 0.05);
        beatN++;
      }
    };
    const timer = setInterval(() => { music(); if (now() > LEN) end(); }, 60);
    const draw = () => {
      const t = now(), lw = W / 4, y0 = H - 92;
      g.clearRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i % 2 ? '#1d2759' : '#212c65'; g.fillRect(i * lw, 0, lw, H);
        const f = Math.max(0, 1 - (t - flash[i]) * 5);
        if (f) { g.globalAlpha = f * 0.4; g.fillStyle = COL[i]; g.fillRect(i * lw, 0, lw, H); g.globalAlpha = 1; }
        g.beginPath(); g.roundRect(i * lw + 8, y0 - 21, lw - 16, 42, 14); g.lineWidth = 4; g.strokeStyle = COL[i]; g.stroke();
        g.fillStyle = '#ffffffb0'; g.font = '700 16px Figtree, sans-serif'; g.textAlign = 'center'; g.fillText(LBL[i], (i + 0.5) * lw, y0 + 56);
      }
      for (const n of notes) {
        if (!n.h && !n.m && t - n.t > 0.24) { n.m = 1; combo = 0; say('Kaçtı'); }
        const y = y0 - ((n.t - t) / 1.6) * y0;
        if (n.h || y < -30 || y > H) continue;
        g.globalAlpha = n.m ? 0.25 : 1; g.fillStyle = COL[n.l]; g.beginPath(); g.roundRect(n.l * lw + 11, y - 17, lw - 22, 34, 12); g.fill();
        g.fillStyle = '#ffffff99'; g.beginPath(); g.roundRect(n.l * lw + 18, y - 11, lw - 36, 6, 3); g.fill(); g.globalAlpha = 1;
      }
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '34px "Lilita One", sans-serif';
      if (t < LEAD - 0.6) { g.fillText('Hazır ol!', W / 2, H * 0.35); g.font = '700 16px Figtree, sans-serif'; g.fillText('Notalar çizgiye gelince şeride dokun', W / 2, H * 0.35 + 32); }
      else if (t - msgT < 0.45) g.fillText(msg, W / 2, H * 0.35);
      root.querySelector('.sc').textContent = `%${Math.round((pts / notes.length) * 100)}`;
      root.querySelector('.cb').textContent = combo > 2 ? `${combo} seri` : '';
      raf = requestAnimationFrame(draw);
    };
    addEventListener('keydown', key); addEventListener('resize', size); cv.addEventListener('pointerdown', tap);
    root.querySelector('button').onclick = () => end(true);
    size(); draw();
  });
}
