// Oyun kuralları. Saf kod: hem tarayıcıda (misafir) hem sunucuda (hesaplı oyuncu) çalışır.
import { GROUPS, GROUP, IDOLS, IDOL_KEYS, RAR, EGGS, BUILD, TOURS, QUESTS, ACHS, DAILY, GAME, GAMES, LEVELS, WHEEL, FESTS, FEST_STEPS, DECOR, DECOR_MAX, STALL, TRAIN_MAX } from './data.js';
import { ERAS } from './donem.js';

export class GameError extends Error {}
const no = (m) => { throw new GameError(m); };
const HOUR = 3600e3;
export const dayOf = (now) => Math.floor((now + 3 * HOUR) / (24 * HOUR)); // Türkiye saati
export const levelOf = (xp) => Math.floor(Math.sqrt(xp / 40)) + 1;
export const xpFor = (lv) => 40 * (lv - 1) ** 2;

export function newState(now) {
  return {
    v: 1, n: 3, coins: 1500, snacks: 300, stars: 20, xp: 0,
    lots: [{ t: 'dorm', l: 1, at: now, bank: 0 }, { t: 'hatch', l: 1 }, { t: 'snack', l: 1, at: now, bank: 60 }, null, null, null, null, null],
    idols: [], eggs: [{ u: 1, t: 'caylak' }, { u: 2, t: 'caylak' }],
    disc: {}, sets: {}, pity: 0, login: { day: 0, streak: 0 },
    q: { day: 0, p: {}, c: {} }, ach: {}, studio: null, tour: null,
    concert: { start: 0, next: 0 }, gl: {}, npc: { day: 0, offers: [] },
    st: { hatched: 0, concerts: 0, quiz: 0, trades: 0, legends: 0, tours: 0, games: 0, duels: 0 },
  };
}

/* ---------- hesaplar ---------- */
export const building = (s, t) => s.lots.find((x) => x?.t === t);
export const countOf = (s, t) => s.lots.filter((x) => x?.t === t).length;
export const buildCost = (s, t) => Math.round(BUILD[t].cost * BUILD[t].grow ** Math.max(0, countOf(s, t) - (t === 'dorm' || t === 'snack' ? 1 : 0)));
export const upCost = (b) => Math.round((Math.max(BUILD[b.t].cost, 900) * 4.5 ** b.l) / 10) * 10;
export const dormCap = (b) => 2 + b.l;
export const slots = (s) => 1 + (building(s, 'hatch')?.l ?? 0);
export const feedCost = (i) => 15 * i.l * (i.r + 1);
export const lotCost = (s) => Math.round(6000 * 4 ** ((s.lots.length - 8) / 4));
export const skipCost = (ms) => Math.max(1, Math.ceil(ms / 120e3));
export const boost = (s) => 1 + 0.08 * (building(s, 'shop')?.l ?? 0) + 0.03 * countOf(s, 'park')
  + Object.values(s.sets).reduce((a, v) => a + (v === 2 ? 0.03 : 0.015), 0) + 0.15 * !!s.care?.on + 0.01 * Object.values(s.decor ?? {}).reduce((a, l) => a + l, 0);
export const income = (i) => RAR[i.r].inc * (1 + 0.12 * (i.l - 1)) * (1 + 0.06 * (i.p ?? 0));
export const busy = (s, i) => !!(s.tour?.ids.includes(i.u) || s.studio?.ids.includes(i.u));
export const rateOf = (s, idx) => {
  const b = s.lots[idx];
  if (b?.t === 'snack') return 12 * b.l;
  if (b?.t === 'dorm') return s.idols.filter((i) => i.h === idx && !busy(s, i)).reduce((a, i) => a + income(i), 0) * boost(s);
  return 0;
};
export const capOf = (s, idx) => rateOf(s, idx) * 60 * (3 + s.lots[idx].l);
export const pending = (s, idx, now) => {
  const b = s.lots[idx];
  if (!b || b.at == null) return 0;
  const cap = Math.max(capOf(s, idx), b.bank);
  return Math.floor(Math.min(cap, b.bank + (rateOf(s, idx) * Math.max(0, now - b.at)) / 60e3));
};
/** Turne, görev, çark ve etkinlik ödülleri oyuncu seviyesiyle ölçülü büyür. */
export const scale = (s) => 1 + 0.12 * (Math.min(60, levelOf(s.xp)) - 1);
const ten = (n) => Math.round(n / 10) * 10;
export const prize = (s, n) => ten(n * scale(s));
export const worth = (s, r) => (r.coins ? { ...r, coins: prize(s, r.coins) } : r);
/* Oyun seviyeleri. s.gl[oyun] geçilen seviyelerin yıldızlarını tutar: [3, 2, 1] ise 4. seviye açıktır. */
export const lvMul = (l) => 1.2 ** (l - 1);
export const needLv = (l) => 2 * l - 1; // oyun seviyesinin istediği oyuncu seviyesi
export const passed = (s, g) => Math.min(LEVELS, (s.gl?.[g]?.length ?? 0) + 1);
export const openLv = (s, g) => Math.max(1, Math.min(passed(s, g), Math.floor((levelOf(s.xp) + 1) / 2)));
export const starsOf = (q) => (q >= 0.95 ? 3 : q >= 0.8 ? 2 : q >= 0.6 ? 1 : 0);
const half = (s, g) => (g === 'concert' && s.mini && s.mini.left.concert < 1 ? 0.4 : 1); // günün konserleri bitince ücret de ödül de küçülür
export const entry = (s, g, l = openLv(s, g)) => ten(GAME[g].fee * lvMul(l) * half(s, g));
/** Seviye geçilirse kâr, geçilemezse girişin bir kısmı döner. Etkinlik ve sahne yalnızca kârı büyütür. */
export const payout = (s, g, l, q, now) => {
  const fee = GAME[g].fee, k = (g === 'concert' ? (1 + 0.15 * ((building(s, 'stage')?.l ?? 1) - 1)) * (festOf(now).id === 'comeback' ? 2 : 1) : gameMul(now));
  return ten((q < 0.6 ? fee * 0.8 * (q / 0.6) : fee + (GAME[g].top - fee) * (0.4 + 0.6 * ((q - 0.6) / 0.4)) * k) * lvMul(l) * half(s, g));
};
/** Kaydın kısa özeti: istemci ve sunucu aynı sonuca vardıysa koca kayıt geri gönderilmez. */
export function sumOf(state) {
  let h = 2166136261; const eat = (t) => { for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); };
  const walk = (v) => { if (Array.isArray(v)) { eat('['); v.forEach(walk); } else if (v && typeof v === 'object') { eat('{'); for (const k of Object.keys(v).sort()) if (v[k] !== undefined) { eat(k); walk(v[k]); } } else eat(`${v},`); };
  const { b, ...s } = state; walk(s); return h >>> 0;
}
/** Günlük bakım: isteğe bağlı. Gün sonuna kadar geliri %15 artırır. */
export const careCost = (s) => ten(Math.max(150, s.lots.reduce((a, b, i) => a + (b ? 10 * b.l + (b.t === 'dorm' ? 45 * rateOf(s, i) : 0) : 0), 0)));
export const trainCost = (i) => ten(900 * (i.r + 1) ** 2 * 2.2 ** (i.p ?? 0));
/** Koleksiyon büyüdükçe yumurta fiyatı da artar; aynı gün beşinciden sonrası ayrıca pahalanır. */
export const eggBase = (s, t) => ten(EGGS[t].coins * (1 + Object.keys(s.disc).length / 60));
/** Yoldaki turnenin ödülü. Eski kurallarla başlamış turneler de yeni sınıra uyar. */
export const tourCoins = (s) => Math.min(s.tour.coins, prize(s, TOURS[s.tour.t].pay * 4));
/** Turne ödülü: temel tutar × oyuncu seviyesi × seçilen üç idolün versiyonu ve seviyesi. */
export const tourPay = (s, t, xs, now) => {
  const q = xs.reduce((n, i) => n + [0.8, 1, 1.3, 1.7][i.r] * (0.85 + (0.3 * i.l) / RAR[i.r].max), 0) / Math.max(1, xs.length);
  const same = xs.length === 3 && new Set(xs.map((i) => IDOLS[i.k].group)).size === 1;
  return prize(s, TOURS[t].pay * q * (same ? 1.25 : 1) * (festOf(now).id === 'odul' ? 1.5 : 1));
};
export const eggCost = (s, t) => (EGGS[t].coins ? { coins: ten(eggBase(s, t) * 1.17 ** Math.min(30, Math.max(0, (s.shop?.eggs ?? 0) - 4))) } : { stars: EGGS[t].stars });
export const decorCost = (s, id) => Math.round(DECOR[id].cost * 4 ** (s.decor?.[id] ?? 0));
export const dealsOf = (now, s) => { const d = dayOf(now), e = ['sahne', 'gen3', 'gen4', 'gen5'][d % 4]; return [{ id: 'deal0', egg: e, was: eggBase(s, e), coins: ten(eggBase(s, e) * 0.7) }, { id: 'deal1', get: { snacks: 600 }, was: 2100, coins: 1300 }]; };
export const stat = (s, k) => (k === 'found' ? Object.keys(s.disc).length : k === 'sets' ? Object.keys(s.sets).length : k === 'gstars' ? Object.values(s.gl ?? {}).flat().reduce((a, b) => a + b, 0) : s.st[k] ?? 0);
export const setInfo = (s, gid) => {
  const m = GROUP[gid].members;
  return { have: m.filter((x) => s.disc[x.key]).length, gold: m.filter((x) => (s.disc[x.key] ?? 0) >= 4).length, total: m.length };
};
export const setReward = (gid, gold) => { const n = GROUP[gid].members.length; return gold ? { stars: n * 15, coins: n * 5000 } : { stars: n * 4, coins: n * 700 }; };
export const summary = (s) => ({ level: levelOf(s.xp), cards: Object.keys(s.disc).length, sets: Object.keys(s.sets).length });

/* ---------- yardımcılar ---------- */
const bankAll = (s, now) => s.lots.forEach((b, i) => { if (b && b.at != null) { b.bank = pending(s, i, now); b.at = now; } });
const pay = (s, { coins = 0, snacks = 0, stars = 0 }) => {
  if (s.coins < coins) no('Işığın yetmiyor. Yurtlarda biriken ışığı topla.');
  if (s.snacks < snacks) no('Tteok yetmiyor. Tezgâhlardan topla.');
  if (s.stars < stars) no('Yıldızın yetmiyor. Grup tamamlayarak ve görevlerle kazanabilirsin.');
  s.coins -= coins; s.snacks -= snacks; s.stars -= stars;
};
const gain = (s, r) => {
  s.coins += r.coins ?? 0; s.snacks += r.snacks ?? 0; s.stars += r.stars ?? 0;
  if (r.egg) s.eggs.push({ u: s.n++, t: r.egg });
};
const addXp = (s, n, ev) => {
  const a = levelOf(s.xp); s.xp += n; const b = levelOf(s.xp);
  if (b > a) { const r = { stars: 3 * (b - a), coins: 200 * b }; gain(s, r); ev.push({ e: 'level', level: b, r }); }
};
const quest = (s, k, n = 1) => { s.q.p[k] = (s.q.p[k] ?? 0) + n; };
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const idolBy = (s, u) => s.idols.find((i) => i.u === u) ?? no('Bu idol artık kasabanda değil.');
const freeIdol = (s, u) => { const i = idolBy(s, u); if (busy(s, i)) no('Bu idol şu an meşgul.'); return i; };
const lotAt = (s, i, t) => { const b = s.lots[i]; if (!b || (t && b.t !== t)) no('Burada böyle bir bina yok.'); return b; };

export function takeIdol(s, u, now) {
  const i = freeIdol(s, u);
  bankAll(s, now);
  s.idols = s.idols.filter((x) => x !== i);
  return { k: i.k, r: i.r, l: i.l, ...(i.p ? { p: i.p } : {}) };
}
export function giveIdol(s, c, now) {
  bankAll(s, now);
  const h = s.lots.findIndex((b, x) => b?.t === 'dorm' && s.idols.filter((i) => i.h === x).length < dormCap(b));
  const i = { u: s.n++, k: c.k, r: c.r, l: c.l ?? 1, h, ...(c.p ? { p: c.p } : {}) };
  const isNew = !s.disc[c.k];
  s.disc[c.k] = Math.max(s.disc[c.k] ?? 0, c.r + 1);
  if (c.r === 3) s.st.legends++;
  s.idols.push(i);
  return { ...i, isNew };
}
export const countTrade = (s) => { s.st.trades++; };

function poolOf(egg) {
  if (egg.g) return egg.g.flatMap((g) => GROUP[g].members.map((m) => m.key));
  const gen = EGGS[egg.t].gen;
  return gen ? IDOL_KEYS.filter((k) => GROUP[IDOLS[k].group].gen === gen) : IDOL_KEYS;
}
function roll(odds, rnd) {
  let x = rnd() * odds.reduce((a, b) => a + b, 0);
  for (let i = 0; i < odds.length; i++) if ((x -= odds[i]) < 0) return i;
  return 0;
}
const fem = (k) => 'abcdef'.includes(IDOLS[k].style);
const girls = (g) => g.members.every((m) => fem(m.key));
const SONGS = Object.entries(ERAS).flatMap(([g, e]) => e.map((x) => [x.title.split(' · ')[0], g]));
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Quiz sorusu. Seviye yükseldikçe yanlış şıklar doğru gruba benzer: aynı nesil, sonra aynı tür grup. */
export function question(s, rnd, l = 1) {
  const near = (id) => { const a = GROUP[id], xs = GROUPS.filter((g) => g.id !== id && (l < 4 || g.gen === a.gen) && (l < 9 || girls(g) === girls(a))); return xs.length > 4 ? xs : GROUPS.filter((g) => g.id !== id); };
  const four = (id, xs) => { const opts = [id]; while (opts.length < 4) { const g = pick(xs, rnd).id; if (!opts.includes(g)) opts.push(g); } return shuffle(opts, rnd); };
  const x = rnd();
  if (x < 0.36) { // şarkı kimin?
    const [t, id] = pick(SONGS, rnd), same = new Set(SONGS.filter((y) => y[0] === t).map((y) => y[1])), opts = four(id, near(id).filter((g) => !same.has(g.id)));
    return { kind: 'song', t, opts, ans: opts.indexOf(id) };
  }
  const m = IDOLS[pick(IDOL_KEYS, rnd)];
  if (x < 0.7 || GROUP[m.group].members.length < 3) { // iki üyeli grupta "hangisi üye değil" için şık yetmez
    const opts = four(m.group, near(m.group).filter((g) => !g.members.some((y) => y.name === m.name)));
    return { kind: 'group', k: m.key, opts, ans: opts.indexOf(m.group) };
  }
  const g = GROUP[m.group], names = g.members.map((y) => y.name), pool = near(g.id).flatMap((y) => y.members).filter((y) => !names.includes(y.name));
  const out = pick(pool, rnd).key, opts = [out];
  while (opts.length < 4) { const k = pick(g.members, rnd).key; if (!opts.includes(k)) opts.push(k); }
  shuffle(opts, rnd); return { kind: 'odd', g: g.id, opts, ans: opts.indexOf(out) };
}
/** Gölge sorusu. Seviye yükseldikçe şıklar önce aynı nesilden, sonra aynı gruptan gelir. */
function shade(rnd, l) {
  const k = pick(IDOL_KEYS, rnd), g = GROUP[IDOLS[k].group], opts = [k], used = new Set([IDOLS[k].name]);
  const add = (xs) => { for (const x of shuffle([...xs], rnd)) { if (opts.length > 3) break; if (!used.has(IDOLS[x].name)) { used.add(IDOLS[x].name); opts.push(x); } } };
  if (l >= 9) add(g.members.map((m) => m.key).slice(0, l >= 14 ? 99 : 3));
  add(IDOL_KEYS.filter((x) => fem(x) === fem(k) && (l < 5 || GROUP[IDOLS[x].group].gen === g.gen))); add(IDOL_KEYS);
  return { k, r: Math.floor(rnd() * 4), opts: shuffle(opts, rnd) };
}
/* ---------- etkinlikler ---------- */
export const weekOf = (now) => Math.floor((dayOf(now) + 3) / 7); // pazartesi başlar
export const festOf = (now) => FESTS[weekOf(now) % FESTS.length];
export const weekEnd = (now) => now + ((weekOf(now) + 1) * 7 - 3 - dayOf(now)) * 864e5 - ((now + 108e5) % 864e5);
/** Işık Saati: her akşam 20.00-22.00 (Türkiye saati). */
export const lightHour = (now) => { const h = Math.floor(((now + 108e5) % 864e5) / 36e5); return h === 20 || h === 21; };
export const starGroup = (now) => GROUPS[(dayOf(now) * 29) % GROUPS.length];
export const gameMul = (now) => 1 + (festOf(now).id === 'isik') + lightHour(now);
const fest = (s, n) => { s.fest.p += n; };
const useTurn = (s, g) => { if (s.mini.left[g] < 1) no('Bu oyunun bugünkü hakları bitti. Yarın yenilenir.'); s.mini.left[g]--; };
/** İdolün bugünkü formu: her gün değişir, herkes için aynıdır. */
export const formOf = (k, now) => { let h = dayOf(now); for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h >>> 3) % 3; };
/** Tur kurulurken kullanılan zar kaydın kendisinden türer: istemci ve sunucu aynı turu kurar, ayrı istek gerekmez, yeniden denemek turu değiştirmez. */
const dice = (s, g, now) => { let h = 2166136261; for (const c of `${g}|${dayOf(now)}|${s.mini.left[g]}|${s.n}|${s.xp}|${s.st.games ?? 0}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6d2b79f5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const level = (s, g, a) => { const l = a.lv ?? openLv(s, g); if (!Number.isInteger(l) || l < 1 || l > LEVELS) no('Seviye bulunamadı.'); if (l > passed(s, g)) no('Önce bir önceki seviyeyi geç.'); if (l > openLv(s, g)) no(`Bu oyun seviyesi için oyuncu seviyen ${needLv(l)} olmalı.`); return l; };
/** Her oyunun ortak sonu: ışık, ilk kez kazanılan yıldızlar, seviye açma, puan ve deneyim. */
function finish(s, g, lv, q, now, ev, { snacks, ...o } = {}) {
  const st = starsOf(q), arr = (s.gl[g] ??= []), old = arr[lv - 1] ?? 0, up = st > 0 && !old && lv < LEVELS;
  if (st > old) arr[lv - 1] = st;
  const r = { coins: payout(s, g, lv, q, now), stars: Math.max(0, st - old), ...(snacks ? { snacks } : {}) };
  gain(s, r); fest(s, 4 + Math.round(8 * q)); if (g !== 'concert') { s.st.games = (s.st.games ?? 0) + 1; quest(s, 'mini'); } addXp(s, 4 + Math.round(12 * q), ev);
  ev.push({ e: 'game', g, lv, q, st, up, r, ...o });
}
export const power = (i) => (i.r + 1) * 20 + i.l * 2;

function newDay(s, now, rnd) {
  const d = dayOf(now);
  if (s.mini?.day !== d || s.mini.left.quiz == null) s.mini = { day: d, left: { ...GAMES }, wheel: s.mini?.day === d ? s.mini.wheel : 1, run: null, quiz: null, shadow: null, duel: null };
  s.gl ??= {}; delete s.quiz;
  if (s.fest?.w !== weekOf(now)) s.fest = { w: weekOf(now), p: 0, c: {} };
  if (s.q.day !== d) s.q = { day: d, p: {}, c: {} };
  s.decor ??= {};
  if (s.shop?.day !== d) s.shop = { day: d, eggs: 0, b: {} };
  if (s.care?.day !== d) { if (s.care?.on) bankAll(s, now); s.care = { day: d, on: 0 }; }
  if (s.npc.day !== d && s.idols.length >= 3) {
    const dup = s.idols.filter((i) => s.idols.some((j) => j !== i && j.k === i.k));
    const offers = [];
    for (const name of ['Plakçı Defne', 'Kioskçu Mert', 'Afişçi Lara']) {
      const w = pick(dup.length ? dup : s.idols, rnd);
      const missing = IDOL_KEYS.filter((k) => !s.disc[k] && !offers.some((o) => o.give.k === k));
      offers.push({ name, want: { k: w.k, r: w.r }, give: { k: pick(missing.length ? missing : IDOL_KEYS, rnd), r: w.r } });
    }
    s.npc = { day: d, offers };
  }
}

/* ---------- eylemler ---------- */
const A = {
  sync() {},
  collect(s, a, now, rnd, ev) {
    const b = lotAt(s, a.i), n = pending(s, a.i, now);
    if (b.at == null || n < 1) no('Henüz toplanacak bir şey yok.');
    b.bank = 0; b.at = now;
    gain(s, b.t === 'dorm' ? { coins: n } : { snacks: n });
    quest(s, 'collect'); addXp(s, 1, ev);
    ev.push({ e: 'got', i: a.i, r: b.t === 'dorm' ? { coins: n } : { snacks: n } });
  },
  build(s, a, now, rnd, ev) {
    const d = Object.hasOwn(BUILD, a.t) ? BUILD[a.t] : no('Bina bulunamadı.');
    if (!Number.isInteger(a.i) || s.lots[a.i] !== null) no('Bu arsa dolu.');
    if (levelOf(s.xp) < d.lv) no(`Bunun için ${d.lv}. seviye olmalısın.`);
    if (countOf(s, a.t) >= d.count) no('Bu binadan daha fazla kuramazsın.');
    pay(s, { coins: buildCost(s, a.t) });
    bankAll(s, now);
    s.lots[a.i] = a.t === 'dorm' || a.t === 'snack' ? { t: a.t, l: 1, at: now, bank: 0 } : { t: a.t, l: 1 };
    addXp(s, 25, ev);
  },
  upgrade(s, a, now, rnd, ev) {
    const b = lotAt(s, a.i);
    if (b.l >= BUILD[b.t].max) no('Bu bina en yüksek seviyede.');
    pay(s, { coins: upCost(b) }); bankAll(s, now); b.l++; addXp(s, 25 * b.l, ev);
  },
  expand(s, a, now, rnd, ev) {
    if (s.lots.length >= 24) no('Kasaba sınırına ulaştın.');
    pay(s, { coins: lotCost(s) }); s.lots.push(null, null, null, null); addXp(s, 40, ev);
  },
  house(s, a, now) {
    const i = freeIdol(s, a.u);
    if (a.i !== -1) {
      const b = lotAt(s, a.i, 'dorm');
      if (i.h !== a.i && s.idols.filter((x) => x.h === a.i).length >= dormCap(b)) no('Bu yurt dolu.');
    }
    bankAll(s, now); i.h = a.i;
  },
  buyEgg(s, a) {
    const e = Object.hasOwn(EGGS, a.t) ? EGGS[a.t] : no('Yumurta bulunamadı.');
    if (e.hidden) no('Bu yumurta satılık değil.');
    if (s.eggs.length >= 30) no('Yumurta sepetin dolu.');
    if (e.pick && !Object.hasOwn(GROUP, a.g ?? '')) no('Önce bir grup seç.');
    pay(s, eggCost(s, a.t)); if (e.coins) s.shop.eggs++;
    s.eggs.push({ u: s.n++, t: a.t, ...(e.pick ? { g: [a.g] } : {}) });
  },
  shop(s, a, now) {
    const deal = dealsOf(now, s).find((x) => x.id === a.id), x = deal ?? (Object.hasOwn(STALL, a.id ?? '') ? STALL[a.id] : no('Bu ürün rafta yok.')), n = s.shop.b[a.id] ?? 0;
    if (n >= (deal ? 1 : x.limit ?? Infinity)) no('Bu ürün bugünlük tükendi. Yarın yeniden gelir.');
    if (x.egg && s.eggs.length >= 30) no('Yumurta sepetin dolu.');
    pay(s, { coins: x.coins }); gain(s, { ...x.get, egg: x.egg }); s.shop.b[a.id] = n + 1;
    if (x.ticket) for (const g in s.mini.left) s.mini.left[g]++;
  },
  decor(s, a, now, rnd, ev) {
    const d = Object.hasOwn(DECOR, a.id ?? '') ? DECOR[a.id] : no('Süsleme bulunamadı.'), l = s.decor[a.id] ?? 0;
    if (levelOf(s.xp) < d.lv) no(`Bunun için ${d.lv}. seviye olmalısın.`);
    if (l >= DECOR_MAX) no('Bu süsleme en yüksek seviyede.');
    pay(s, { coins: decorCost(s, a.id) }); bankAll(s, now); s.decor[a.id] = l + 1; addXp(s, 30 * (l + 1), ev);
  },
  incubate(s, a, now) {
    const e = s.eggs.find((x) => x.u === a.u && !x.end) ?? no('Yumurta bulunamadı.');
    if (s.eggs.filter((x) => x.end).length >= slots(s)) no('Kuluçka yuvaları dolu.');
    e.end = now + EGGS[e.t].time * (festOf(now).id === 'kiraz' ? 0.7 : 1);
  },
  skipEgg(s, a, now) {
    const e = s.eggs.find((x) => x.u === a.u && x.end > now) ?? no('Bu yumurta zaten hazır.');
    pay(s, { stars: skipCost(e.end - now) }); e.end = now;
  },
  hatch(s, a, now, rnd, ev) {
    const e = s.eggs.find((x) => x.u === a.u && x.end) ?? no('Yumurta bulunamadı.');
    if (e.end > now + 1500) no('Yumurta henüz hazır değil.');
    let r = roll(e.o ?? EGGS[e.t].odds, rnd);
    if (r < 2 && s.pity >= 11) r = 2;
    s.pity = r >= 2 ? 0 : s.pity + 1;
    // İlk iki yumurta farklı idol versin; keyif kaçmasın.
    let k = pick(poolOf(e), rnd);
    if (s.st.hatched < 3 && poolOf(e).some((x) => !s.disc[x])) while (s.disc[k]) k = pick(poolOf(e), rnd);
    s.eggs = s.eggs.filter((x) => x !== e);
    const idol = giveIdol(s, { k, r }, now);
    s.st.hatched++; fest(s, 10); quest(s, 'hatch'); addXp(s, 15 * (r + 1) + (idol.isNew ? 10 : 0), ev);
    ev.push({ e: 'hatch', idol, egg: e.t });
  },
  feed(s, a, now, rnd, ev) {
    const i = idolBy(s, a.u);
    if (i.l >= RAR[i.r].max) no('En yüksek seviyede. Aynı karttan 3 tane birleştirip versiyonunu yükselt.');
    pay(s, { snacks: feedCost(i) }); bankAll(s, now); i.l++;
    quest(s, 'feed'); addXp(s, 3, ev);
  },
  care(s, a, now) {
    if (s.care.on) no('Bugünkü bakım zaten yapıldı.');
    pay(s, { coins: careCost(s) }); bankAll(s, now); s.care.on = 1;
  },
  train(s, a, now, rnd, ev) {
    const i = idolBy(s, a.u); if ((i.p ?? 0) >= TRAIN_MAX) no('Ustalığı en yüksek seviyede.');
    pay(s, { coins: trainCost(i) }); bankAll(s, now); i.p = (i.p ?? 0) + 1; addXp(s, 10 * (i.r + 1), ev);
  },
  merge(s, a, now, rnd, ev) {
    const i = freeIdol(s, a.u);
    if (i.r >= 3) no('Bu kart zaten en üst versiyonda.');
    const same = s.idols.filter((x) => x !== i && x.k === i.k && x.r === i.r && !busy(s, x)).sort((x, y) => x.l - y.l).slice(0, 2);
    if (same.length < 2) no('Birleştirmek için aynı versiyondan 3 kart gerekiyor.');
    bankAll(s, now);
    s.idols = s.idols.filter((x) => !same.includes(x));
    i.r++; i.l = Math.max(i.l, ...same.map((x) => x.l)); const p = Math.max(i.p ?? 0, ...same.map((x) => x.p ?? 0)); if (p) i.p = p;
    s.disc[i.k] = Math.max(s.disc[i.k], i.r + 1);
    if (i.r === 3) s.st.legends++;
    addXp(s, 40 * i.r, ev); ev.push({ e: 'merge', idol: { ...i } });
  },
  farewell(s, a, now) {
    const c = takeIdol(s, a.u, now);
    gain(s, { coins: Math.round(RAR[c.r].inc * 15 * (1 + c.l / 5)) });
  },
  claimSet(s, a, now, rnd, ev) {
    if (!Object.hasOwn(GROUP, a.g)) no('Grup bulunamadı.');
    const f = setInfo(s, a.g), cur = s.sets[a.g] ?? 0, gold = cur === 1;
    if (cur === 2) no('Bu grubun bütün ödüllerini aldın.');
    if ((gold ? f.gold : f.have) < f.total) no('Grup henüz tamamlanmadı.');
    bankAll(s, now); s.sets[a.g] = cur + 1;
    const r = setReward(a.g, gold); gain(s, r); addXp(s, gold ? 400 : 120, ev);
    ev.push({ e: 'set', g: a.g, gold, r });
  },
  studioStart(s, a, now) {
    const b = building(s, 'studio') ?? no('Önce stüdyoyu kur.');
    if (s.studio) no('Stüdyo şu an dolu.');
    if (a.a === a.b) no('İki farklı idol seç.');
    const x = freeIdol(s, a.a), y = freeIdol(s, a.b);
    if (x.k === y.k) no('İki farklı idol seç.');
    pay(s, { coins: 800 }); bankAll(s, now);
    s.studio = { ids: [x.u, y.u], end: now + ([4, 10, 25, 50][Math.max(x.r, y.r)] * 60e3) / (1 + 0.25 * (b.l - 1)) };
  },
  studioDone(s, a, now, rnd, ev) {
    if (!s.studio || s.studio.end > now + 1500) no('Proje henüz bitmedi.');
    const [x, y] = s.studio.ids.map((u) => idolBy(s, u)), p = x.r + y.r;
    bankAll(s, now); s.studio = null;
    s.eggs.push({ u: s.n++, t: 'proje', g: [...new Set([IDOLS[x.k].group, IDOLS[y.k].group])], o: [Math.max(5, 45 - 7 * p), 38, 14 + 4 * p, 3 + 2 * p] });
    addXp(s, 20, ev); ev.push({ e: 'egg', t: 'proje' });
  },
  tourStart(s, a, now) {
    const t = TOURS[a.t] ?? no('Turne bulunamadı.');
    if (levelOf(s.xp) < t.lv) no(`Bu turne ${t.lv}. seviyede açılır.`);
    if (s.tour) no('Zaten devam eden bir turne var.');
    if (!Array.isArray(a.ids) || new Set(a.ids).size !== 3) no('Turne için 3 idol seç.');
    const xs = a.ids.map((u) => freeIdol(s, u));
    const coins = tourPay(s, a.t, xs, now);
    bankAll(s, now);
    s.tour = { t: a.t, ids: [...a.ids], end: now + t.time, coins, stars: t.stars };
  },
  tourDone(s, a, now, rnd, ev) {
    if (!s.tour || s.tour.end > now + 1500) no('Turne henüz bitmedi.');
    const { stars, t } = s.tour, r = { coins: tourCoins(s), stars };
    bankAll(s, now); s.tour = null;
    if (t > 0 && rnd() < 0.35 * t) r.egg = 'sahne';
    gain(s, r); s.st.tours++; fest(s, 10 + 10 * t); addXp(s, 15 + 25 * t, ev); ev.push({ e: 'reward', title: 'Turne bitti', r });
  },
  concertStart(s, a, now) {
    if (!building(s, 'stage')) no('Önce Konser Alanı kur.');
    if (!s.idols.length) no('Sahneye çıkacak idolün yok.');
    if (s.concert.next > now) no('Sahne hazırlanıyor, biraz bekle.');
    const lv = level(s, 'concert', a); pay(s, { coins: entry(s, 'concert', lv) }); s.concert = { start: now, next: now + 25e3, lv };
  },
  concertEnd(s, a, now, rnd, ev) {
    if (!s.concert.start || now - s.concert.start < 24e3) no('Konser geçerli sayılmadı.');
    const q = Math.min(1, Math.max(0, Number(a.acc) || 0)), lv = s.concert.lv ?? 1; s.concert = { start: 0, next: now + 60e3 };
    s.st.concerts++; quest(s, 'concert'); finish(s, 'concert', lv, q, now, ev); if (s.mini.left.concert > 0) s.mini.left.concert--;
  },
  /* Turun bütün soruları baştan hazırlanır; cevaplar tek pakette gönderilebilir. */
  quizNext(s, a, now) {
    if (s.mini.quiz) return;
    const rnd = dice(s, 'quiz', now), lv = level(s, 'quiz', a), used = new Set(), q = []; useTurn(s, 'quiz'); pay(s, { coins: entry(s, 'quiz', lv) });
    for (let i = 0; q.length < 10 && i < 99; i++) { const x = question(s, rnd, lv), id = x.kind + (x.t ?? x.k ?? x.g); if (!used.has(id)) { used.add(id); q.push(x); } }
    s.mini.quiz = { lv, q, n: 0, ok: 0 };
  },
  quizAnswer(s, a, now, rnd, ev) {
    const m = s.mini.quiz ?? no('Soru bulunamadı.'), q = m.q[m.n], ok = a.n === q.ans;
    m.n++; m.ok += ok; if (ok) { s.st.quiz++; quest(s, 'quiz'); }
    const end = m.n === m.q.length; ev.push({ e: 'quiz', ok, q, n: a.n, end }); if (end) { s.mini.quiz = null; finish(s, 'quiz', m.lv, m.ok / m.q.length, now, ev, { ok: m.ok, of: m.q.length }); }
  },
  login(s, a, now, rnd, ev) {
    const d = dayOf(now);
    if (s.login.day === d) no('Bugünkü hediyeni aldın.');
    const streak = s.login.day === d - 1 ? s.login.streak + 1 : 1;
    s.login = { day: d, streak };
    const r = worth(s, DAILY[(streak - 1) % 7]); gain(s, r); ev.push({ e: 'reward', title: `${streak}. gün hediyesi`, r });
  },
  claimQuest(s, a) {
    if (s.q.c[a.k]) no('Bu ödülü aldın.');
    if (a.k === 'all') {
      if (!Object.keys(QUESTS).every((k) => s.q.c[k])) no('Önce bütün görev ödüllerini al.');
      gain(s, { stars: 10 });
    } else {
      const q = Object.hasOwn(QUESTS, a.k) ? QUESTS[a.k] : no('Görev bulunamadı.');
      if ((s.q.p[a.k] ?? 0) < q.t) no('Görev henüz bitmedi.');
      gain(s, worth(s, { coins: q.coins }));
    }
    s.q.c[a.k] = 1;
  },
  claimAch(s, a) {
    const x = ACHS.find((y) => y.id === a.id) ?? no('Başarım bulunamadı.');
    if (s.ach[x.id]) no('Bu ödülü aldın.');
    if (stat(s, x.stat) < x.t) no('Başarım henüz tamamlanmadı.');
    s.ach[x.id] = 1; gain(s, { stars: x.stars });
  },
  npcTrade(s, a, now, rnd, ev) {
    const o = s.npc.offers[a.n];
    if (!o || o.done) no('Bu teklif artık yok.');
    const mine = s.idols.filter((i) => i.k === o.want.k && i.r === o.want.r && !busy(s, i)).sort((x, y) => x.l - y.l)[0] ?? no('İstenen kart sende yok.');
    takeIdol(s, mine.u, now); o.done = 1; countTrade(s);
    addXp(s, 15, ev); ev.push({ e: 'hatch', idol: giveIdol(s, o.give, now), trade: true });
  },
  /* Kart Eşleştirme ve Işık Yağmuru tarayıcıda oynanır; süre ve günlük hak burada denetlenir. */
  gameStart(s, a, now) {
    if (a.g !== 'mem' && a.g !== 'catch') no('Oyun bulunamadı.');
    const lv = level(s, a.g, a); useTurn(s, a.g); pay(s, { coins: entry(s, a.g, lv) }); s.mini.run = { g: a.g, at: now, lv };
  },
  gameEnd(s, a, now, rnd, ev) {
    const g = s.mini.run ?? no('Oyun bulunamadı.'), q = Math.min(1, Math.max(0, Number(a.score) || 0));
    if (now - g.at < (q < 0.6 ? 3e3 : g.g === 'mem' ? 7e3 : 23e3)) no('Oyun geçerli sayılmadı.');
    s.mini.run = null; finish(s, g.g, g.lv, q, now, ev, g.g === 'catch' ? { snacks: Math.round((40 + 160 * q) * (1 + 0.25 * (g.lv - 1)) * gameMul(now)) } : {});
  },
  shadowNext(s, a, now) {
    if (s.mini.shadow) return;
    const rnd = dice(s, 'shadow', now), lv = level(s, 'shadow', a), q = []; useTurn(s, 'shadow'); pay(s, { coins: entry(s, 'shadow', lv) });
    while (q.length < 5) { const x = shade(rnd, lv); if (!q.some((y) => y.k === x.k)) q.push(x); }
    s.mini.shadow = { lv, q, n: 0, ok: 0 };
  },
  shadowAnswer(s, a, now, rnd, ev) {
    const m = s.mini.shadow ?? no('Soru bulunamadı.'), q = m.q[m.n], ok = q.opts[a.n] === q.k; m.n++; m.ok += ok;
    const end = m.n === m.q.length; ev.push({ e: 'shadow', ok, k: q.k, opts: q.opts, n: a.n, end }); if (end) { s.mini.shadow = null; finish(s, 'shadow', m.lv, m.ok / m.q.length, now, ev, { ok: m.ok, of: m.q.length }); }
  },
  /* Her idolün o günkü formu (Vokal, Dans, Rap) bellidir. Rakip %65 kendi formunu oynar; hamleler tur başında kurulur. */
  duelStart(s, a, now) {
    if (s.mini.duel) no('Önce devam eden düelloyu bitir.');
    if (!Array.isArray(a.ids) || new Set(a.ids).size !== 3) no('Düello için 3 idol seç.');
    const rnd = dice(s, 'duel', now), lv = level(s, 'duel', a), sg = starGroup(now).id, me = a.ids.map((u) => { const i = idolBy(s, u); return { k: i.k, r: i.r, f: formOf(i.k, now), p: Math.round(power(i) * (IDOLS[i.k].group === sg ? 1.2 : 1)) }; });
    useTurn(s, 'duel'); pay(s, { coins: entry(s, 'duel', lv) }); const mine = new Set(me.map((x) => x.k)), foe = [], z = [];
    while (foe.length < 3) { const k = pick(IDOL_KEYS, rnd), m = me[foe.length]; if (mine.has(k)) continue; mine.add(k); foe.push({ k, r: m.r, f: Math.floor(rnd() * 3), p: Math.round(m.p * (0.82 + 0.014 * lv + rnd() * (0.16 + 0.008 * lv))) }); }
    for (const x of foe) z.push([rnd() < 0.65 ? x.f : (x.f + 1 + Math.floor(rnd() * 2)) % 3, 0.93 + rnd() * 0.14, 0.93 + rnd() * 0.14]);
    s.mini.duel = { lv, me, foe, z, n: 0, w: 0 };
  },
  /* Dans vokali, rap dansı, vokal rapi yener: üstün hamle ×1,4. Kendi formunu oynayan ×1,2. */
  duelPlay(s, a, now, rnd, ev) {
    const d = s.mini.duel ?? no('Düello bulunamadı.'), i = a.i ?? d.me.findIndex((x) => x.u == null), me = d.me[i];
    if (![0, 1, 2].includes(a.m)) no('Bir hareket seç.'); if (!Number.isInteger(i) || !me || me.u != null) no('Sahneye çıkmamış bir idol seç.');
    const foe = d.foe[d.n], [f, j1, j2] = d.z[d.n], rel = (a.m - f + 3) % 3; // 1: sen üstünsün
    const x = Math.round(me.p * (rel === 1 ? 1.4 : 1) * (a.m === me.f ? 1.2 : 1) * j1), y = Math.round(foe.p * (rel === 2 ? 1.4 : 1) * (f === foe.f ? 1.2 : 1) * j2), win = x >= y;
    me.u = d.n; d.w += win; d.n++; const end = d.n === 3; ev.push({ e: 'duel', lv: d.lv, n: d.n - 1, m: a.m, f, x, y, rel, win, w: d.w, me, foe, end });
    if (end) { s.mini.duel = null; if (d.w > 1) s.st.duels = (s.st.duels ?? 0) + 1; finish(s, 'duel', d.lv, [0, 0.3, 0.8, 1][d.w], now, ev, { ok: d.w, of: 3 }); }
  },
  wheel(s, a, now, rnd, ev) {
    if (!s.mini.wheel) no('Çarkı bugün çevirdin. Yarın yine gel.');
    s.mini.wheel = 0; const n = roll(WHEEL.map((x) => x.w), rnd), { w, ...r0 } = WHEEL[n], r = worth(s, r0);
    gain(s, r); fest(s, 5); ev.push({ e: 'wheel', n, r });
  },
  claimFest(s, a) {
    const x = FEST_STEPS[a.n] ?? no('Ödül bulunamadı.');
    if (s.fest.c[a.n]) no('Bu ödülü aldın.');
    if (s.fest.p < x.p) no('Henüz yeterli etkinlik puanın yok.');
    s.fest.c[a.n] = 1; gain(s, worth(s, x.r));
  },
};
export const ACTIONS = Object.keys(A);
// Sonucu rastgele olmayan eylemler: istemci bunları sunucuyu beklemeden gösterebilir.
export const INSTANT = new Set(['collect', 'build', 'upgrade', 'expand', 'house', 'buyEgg', 'shop', 'decor', 'care', 'train', 'incubate', 'skipEgg', 'feed', 'farewell', 'claimQuest', 'claimAch', 'claimFest', 'claimSet', 'merge', 'login', 'npcTrade', 'studioStart', 'tourStart', 'concertStart', 'concertEnd', 'gameStart', 'gameEnd', 'quizNext', 'quizAnswer', 'shadowNext', 'shadowAnswer', 'duelStart', 'duelPlay']);

export function act(state, a, now, rnd = Math.random) {
  if (!a || !Object.hasOwn(A, a.type)) no('Bilinmeyen eylem.');
  const s = structuredClone(state), events = [];
  newDay(s, now, rnd);
  A[a.type](s, a, now, rnd, events);
  newDay(s, now, rnd);
  return { state: s, events };
}
