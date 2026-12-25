// Para dengesi benzetimi: günde birkaç kez giren bir oyuncuyu gün gün oynatır.  node dev/denge.mjs [oturum] [gün]
// Sonda, oyuncunun gerçekleşen eylemlerinden ayda kaç sunucu isteği çıkacağı da yazılır (backend.js'deki paketleme kuralıyla).
import * as E from '../js/engine.js';
import { BUILD, GROUPS, DECOR, GAME } from '../js/data.js';
globalThis.structuredClone = (x) => x; // tek oyuncu, geri alma yok: kopyasız çok daha hızlı
const SES = +(process.argv[2] ?? 4), DAYS = +(process.argv[3] ?? 90);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let now = 1.8e12, s = E.newState(now), stuck = 0; 
let req = 0, t = 0, wait = 0; const by = {}; // her eylem arası 4 saniye sayılır; anlık eylemler 45 saniyede bir tek pakette gider
const count = (a) => { t += 4e3; if (wait && t - wait >= 45e3) { req++; wait = 0; } if (E.INSTANT.has(a.type)) wait ||= t; else { req++; wait = 0; by[a.type] = (by[a.type] ?? 0) + 1; } };
const go = (a) => { try { const r = E.act(s, a, now, rnd); s = r.state; count(a); return r.events; } catch (e) { if (!(e instanceof E.GameError)) throw e; return null; } };
const log = [], won = {}, clamp = (x) => Math.max(0, Math.min(1, x));
/* Ortalama oyuncu: seviye yükseldikçe isabeti düşer, zorlandığı yerde bir seviye geri döner. */
const skill = (l) => 0.95 - 0.017 * l, lvOf = (g) => { let l = E.openLv(s, g); while (l > 1 && skill(l) < 0.68) l--; return l; }, acc = (l) => clamp(skill(l) + (rnd() - 0.5) * 0.3);
const track = (g, f) => { const a = s.coins; f(); won[g] = (won[g] ?? 0) + s.coins - a; };
for (let d = 0; d < DAYS; d++) for (let k = 0; k < SES; k++) {
  now = 1.8e12 + d * 864e5 + (k * 864e5 * 0.66) / SES; go({ type: 'login' }); go({ type: 'care' });
  for (let min = 0; min < 15; min += 3) {
    now += 180e3; s.lots.forEach((b, i) => b?.at != null && go({ type: 'collect', i }));
    for (const e of s.eggs.filter((x) => x.end && x.end <= now)) go({ type: 'hatch', u: e.u });
    track('konser', () => { const lv = lvOf('concert'); if (go({ type: 'concertStart', lv })) { now += 26e3; go({ type: 'concertEnd', acc: acc(lv) }); } });
    track('oyun', () => { for (const g of ['mem', 'catch']) { const lv = lvOf(g); if (go({ type: 'gameStart', g, lv })) { now += 30e3; go({ type: 'gameEnd', score: acc(lv) }); } }
    for (const [g, nx, an] of [['quiz', 'quizNext', 'quizAnswer'], ['shadow', 'shadowNext', 'shadowAnswer']]) { const lv = lvOf(g); if (go({ type: nx, lv })) while (s.mini[g]) { const m = s.mini[g], q = m.q[m.n], r = q.ans ?? q.opts.indexOf(q.k); go({ type: an, n: rnd() < skill(lv) ? r : (r + 1) % 4 }); } }
    { const top = [...s.idols].filter((i) => !E.busy(s, i)).sort((x, y) => E.income(y) - E.income(x)).slice(0, 3).map((i) => i.u); if (top.length === 3 && go({ type: 'duelStart', ids: top })) while (s.mini.duel) go({ type: 'duelPlay', m: (s.mini.duel.foe[s.mini.duel.n].f + 1) % 3 }); } });
    if (min === 12) for (const g of GROUPS) if ((s.sets[g.id] ?? 0) < 2 && E.setInfo(s, g.id).have === g.members.length) go({ type: 'claimSet', g: g.id }); for (const q of ['hatch', 'collect', 'feed', 'concert', 'quiz', 'mini', 'all']) go({ type: 'claimQuest', k: q });
    const cnt = {}; for (const i of s.idols) if (i.r < 3) (cnt[i.k + i.r] ??= []).push(i.u); for (const c in cnt) if (cnt[c].length > 2) go({ type: 'merge', u: cnt[c][0] });
    const best = [...s.idols].sort((a, b) => E.income(b) - E.income(a)); for (const i of best.slice(0, 48)) { if (i.h < 0 && s.idols.filter((x) => x.h >= 0).length < s.lots.reduce((a, b) => a + (b?.t === 'dorm' ? E.dormCap(b) : 0), 0)) for (let n = 0; n < s.lots.length; n++) if (s.lots[n]?.t === 'dorm' && go({ type: 'house', u: i.u, i: n })) break; for (let n = 0; n < 4 && go({ type: 'feed', u: i.u }); n++); go({ type: 'train', u: i.u }); }
    if (!s.tour && best.length >= 3 && min > 9) go({ type: 'tourStart', t: E.levelOf(s.xp) >= 8 ? 2 : 0, ids: best.slice(0, 3).map((i) => i.u) }); go({ type: 'tourDone' });
    for (const t of Object.keys(BUILD)) { const i = s.lots.indexOf(null); if (i >= 0) go({ type: 'build', t, i }); } if (!s.lots.includes(null)) go({ type: 'expand' });
    s.lots.forEach((b, i) => b && s.coins > E.upCost(b) * 1.3 && go({ type: 'upgrade', i })); for (const id in DECOR) if (s.coins > E.decorCost(s, id) * 2) go({ type: 'decor', id });
    for (const u of s.eggs.filter((e) => !e.end)) go({ type: 'incubate', u: u.u });
    while (s.eggs.filter((e) => !e.end).length < 2) if (!go({ type: 'buyEgg', t: s.stars >= 90 ? 'kristal' : s.coins > 9e3 ? ['gen3', 'gen4', 'gen5'][Math.floor(rnd() * 3)] : 'caylak' })) break;
    if (s.idols.length < 3 && s.coins < 100) stuck++;
  }
  if (k === SES - 1 && [1, 2, 4, 7, 14, 21, 30, 45, 60, 90, 120, 180].includes(d + 1)) log.push({ gün: d + 1, seviye: E.levelOf(s.xp), farklı: Object.keys(s.disc).length, altın: Object.values(s.disc).filter((x) => x === 4).length, grup: Object.keys(s.sets).length, ışık: Math.round(s.coins), dakikada: Math.round(s.lots.reduce((a, b, i) => a + (b?.t === 'dorm' ? E.rateOf(s, i) : 0), 0)), arsa: s.lots.length, bina: s.lots.reduce((a, b) => a + (b?.l ?? 0), 0), süs: Object.values(s.decor ?? {}).reduce((a, b) => a + b, 0), yıldız: s.stars, oyunSv: Object.keys(GAME).map((g) => E.openLv(s, g)).join(' '), oyunIşığı: Math.round(((won.konser ?? 0) + (won.oyun ?? 0)) / 1e3) + 'k' });
}
console.table(log); console.log('ayda istek:', Math.round((req / DAYS) * 30), 'en çok:', Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k} ${Math.round((n / DAYS) * 30)}`).join(', ')); if (stuck) console.log('takılma:', stuck);
