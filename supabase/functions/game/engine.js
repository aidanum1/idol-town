// Oyun kuralları. Saf kod: hem tarayıcıda (misafir) hem sunucuda (hesaplı oyuncu) çalışır.
import { GROUPS, GROUP, IDOLS, IDOL_KEYS, RAR, EGGS, BUILD, TOURS, QUESTS, ACHS, DAILY, GAMES, WHEEL, FESTS, FEST_STEPS } from './data.js';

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
    concert: { start: 0, next: 0 }, quiz: { day: 0, left: 0, cur: null }, npc: { day: 0, offers: [] },
    st: { hatched: 0, concerts: 0, quiz: 0, trades: 0, legends: 0, tours: 0, games: 0, duels: 0, streams: 0 },
  };
}

/* ---------- hesaplar ---------- */
export const building = (s, t) => s.lots.find((x) => x?.t === t);
export const countOf = (s, t) => s.lots.filter((x) => x?.t === t).length;
export const buildCost = (s, t) => Math.round(BUILD[t].cost * BUILD[t].grow ** Math.max(0, countOf(s, t) - (t === 'dorm' || t === 'snack' ? 1 : 0)));
export const upCost = (b) => Math.round(Math.max(BUILD[b.t].cost, 800) * 2.4 ** b.l);
export const dormCap = (b) => 2 + b.l;
export const slots = (s) => 1 + (building(s, 'hatch')?.l ?? 0);
export const feedCost = (i) => 15 * i.l * (i.r + 1);
export const lotCost = (s) => Math.round(2500 * 2 ** ((s.lots.length - 8) / 4));
export const skipCost = (ms) => Math.max(1, Math.ceil(ms / 120e3));
export const boost = (s) => 1 + 0.1 * (building(s, 'shop')?.l ?? 0) + 0.03 * countOf(s, 'park')
  + Object.values(s.sets).reduce((a, v) => a + (v === 2 ? 0.1 : 0.04), 0);
export const income = (i) => RAR[i.r].inc * (1 + 0.2 * (i.l - 1));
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
export const stat = (s, k) => (k === 'found' ? Object.keys(s.disc).length : k === 'sets' ? Object.keys(s.sets).length : s.st[k] ?? 0);
export const setInfo = (s, gid) => {
  const m = GROUP[gid].members;
  return { have: m.filter((x) => s.disc[x.key]).length, gold: m.filter((x) => (s.disc[x.key] ?? 0) >= 4).length, total: m.length };
};
export const setReward = (gid, gold) => { const n = GROUP[gid].members.length; return gold ? { stars: n * 15, coins: n * 5000 } : { stars: n * 4, coins: n * 700 }; };
export const summary = (s) => ({ level: levelOf(s.xp), cards: Object.keys(s.disc).length, sets: Object.keys(s.sets).length });

/* ---------- yardımcılar ---------- */
const bankAll = (s, now) => s.lots.forEach((b, i) => { if (b && b.at != null) { b.bank = pending(s, i, now); b.at = now; } });
const pay = (s, { coins = 0, snacks = 0, stars = 0 }) => {
  if (s.coins < coins) no('Işığın yetmiyor. Yurtlardan topla ya da konser ver.');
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
  return { k: i.k, r: i.r, l: i.l };
}
export function giveIdol(s, c, now) {
  bankAll(s, now);
  const h = s.lots.findIndex((b, x) => b?.t === 'dorm' && s.idols.filter((i) => i.h === x).length < dormCap(b));
  const i = { u: s.n++, k: c.k, r: c.r, l: c.l ?? 1, h };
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
export function question(s, rnd) {
  const m = IDOLS[pick(IDOL_KEYS, rnd)];
  if (rnd() < 0.5 || GROUP[m.group].members.length < 3) { // iki üyeli grupta "hangisi üye değil" için şık yetmez
    const others = GROUPS.filter((g) => g.id !== m.group && !g.members.some((x) => x.name === m.name));
    const opts = [m.group];
    while (opts.length < 4) { const g = pick(others, rnd).id; if (!opts.includes(g)) opts.push(g); }
    opts.sort(() => rnd() - 0.5);
    return { kind: 'group', k: m.key, opts, ans: opts.indexOf(m.group) };
  }
  const g = GROUP[m.group], names = g.members.map((x) => x.name);
  const out = pick(IDOL_KEYS.filter((k) => IDOLS[k].group !== g.id && !names.includes(IDOLS[k].name)), rnd);
  const opts = [out];
  while (opts.length < 4) { const k = pick(g.members, rnd).key; if (!opts.includes(k)) opts.push(k); }
  opts.sort(() => rnd() - 0.5);
  return { kind: 'odd', g: g.id, opts, ans: opts.indexOf(out) };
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
const played = (s, ev, xp) => { s.st.games = (s.st.games ?? 0) + 1; quest(s, 'mini'); addXp(s, xp, ev); };
const useTurn = (s, g) => { if (s.mini.left[g] < 1) no('Bu oyunun bugünkü hakları bitti. Yarın yenilenir.'); s.mini.left[g]--; };
export const power = (i) => (i.r + 1) * 20 + i.l * 2;
/** Yayın ödülünü kayda işler. Yalnızca sunucu çağırır. */
export function streamGift(s, r, now) { newDay(s, now, Math.random); gain(s, r); s.st.streams = (s.st.streams ?? 0) + 1; fest(s, 10); }

function newDay(s, now, rnd) {
  const d = dayOf(now);
  if (s.mini?.day !== d) s.mini = { day: d, left: { ...GAMES }, wheel: 1, run: null, shadow: null, duel: null };
  if (s.fest?.w !== weekOf(now)) s.fest = { w: weekOf(now), p: 0, c: {} };
  if (s.q.day !== d) s.q = { day: d, p: {}, c: {} };
  if (s.quiz.day !== d) s.quiz = { day: d, left: 10, cur: null };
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
    pay(s, { coins: e.coins, stars: e.stars });
    s.eggs.push({ u: s.n++, t: a.t, ...(e.pick ? { g: [a.g] } : {}) });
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
  merge(s, a, now, rnd, ev) {
    const i = freeIdol(s, a.u);
    if (i.r >= 3) no('Bu kart zaten en üst versiyonda.');
    const same = s.idols.filter((x) => x !== i && x.k === i.k && x.r === i.r && !busy(s, x)).sort((x, y) => x.l - y.l).slice(0, 2);
    if (same.length < 2) no('Birleştirmek için aynı versiyondan 3 kart gerekiyor.');
    bankAll(s, now);
    s.idols = s.idols.filter((x) => !same.includes(x));
    i.r++; i.l = Math.max(i.l, ...same.map((x) => x.l));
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
    if (s.tour) no('Zaten devam eden bir turne var.');
    if (!Array.isArray(a.ids) || new Set(a.ids).size !== 3) no('Turne için 3 idol seç.');
    const xs = a.ids.map((u) => freeIdol(s, u));
    const same = new Set(xs.map((i) => IDOLS[i.k].group)).size === 1;
    const coins = Math.round(xs.reduce((n, i) => n + income(i), 0) * (t.time / 60e3) * t.k * (same ? 1.5 : 1) * (festOf(now).id === 'odul' ? 1.5 : 1)) + 150;
    bankAll(s, now);
    s.tour = { t: a.t, ids: [...a.ids], end: now + t.time, coins, stars: t.stars };
  },
  tourDone(s, a, now, rnd, ev) {
    if (!s.tour || s.tour.end > now + 1500) no('Turne henüz bitmedi.');
    const { coins, stars, t } = s.tour, r = { coins, stars };
    bankAll(s, now); s.tour = null;
    if (t > 0 && rnd() < 0.35 * t) r.egg = 'sahne';
    gain(s, r); s.st.tours++; fest(s, 10 + 10 * t); addXp(s, 15 + 25 * t, ev); ev.push({ e: 'reward', title: 'Turne bitti', r });
  },
  concertStart(s, a, now) {
    if (!building(s, 'stage')) no('Önce Konser Alanı kur.');
    if (!s.idols.length) no('Sahneye çıkacak idolün yok.');
    if (s.concert.next > now) no('Sahne hazırlanıyor, biraz bekle.');
    s.concert = { start: now, next: now + 25e3 };
  },
  concertEnd(s, a, now, rnd, ev) {
    if (!s.concert.start || now - s.concert.start < 24e3) no('Konser geçerli sayılmadı.');
    const acc = Math.min(1, Math.max(0, Number(a.acc) || 0));
    s.concert = { start: 0, next: now + 90e3 };
    const r = { coins: Math.round((80 + 520 * acc) * (1 + 0.35 * (building(s, 'stage').l - 1)) * boost(s) * (festOf(now).id === 'comeback' ? 2 : 1)), stars: acc >= 0.9 ? 1 : 0 };
    gain(s, r); s.st.concerts++; fest(s, 5 + Math.round(10 * acc)); quest(s, 'concert'); addXp(s, 5 + Math.round(15 * acc), ev);
    ev.push({ e: 'concert', acc, r });
  },
  quizNext(s, a, now, rnd) {
    if (s.quiz.cur) return;
    if (s.quiz.left < 1) no('Bugünkü sorular bitti. Yarın 10 yeni soru var.');
    s.quiz.left--; s.quiz.cur = question(s, rnd);
  },
  quizAnswer(s, a, now, rnd, ev) {
    const q = s.quiz.cur ?? no('Soru bulunamadı.');
    const ok = a.n === q.ans; s.quiz.cur = null;
    if (ok) { gain(s, { coins: 120 }); s.st.quiz++; fest(s, 2); quest(s, 'quiz'); addXp(s, 4, ev); }
    ev.push({ e: 'quiz', ok, q, n: a.n });
    if (a.next && s.quiz.left > 0) A.quizNext(s, a, now, rnd); // sıradaki soru aynı istekle gelsin
  },
  login(s, a, now, rnd, ev) {
    const d = dayOf(now);
    if (s.login.day === d) no('Bugünkü hediyeni aldın.');
    const streak = s.login.day === d - 1 ? s.login.streak + 1 : 1;
    s.login = { day: d, streak };
    const r = DAILY[(streak - 1) % 7]; gain(s, r); ev.push({ e: 'reward', title: `${streak}. gün hediyesi`, r });
  },
  claimQuest(s, a) {
    if (s.q.c[a.k]) no('Bu ödülü aldın.');
    if (a.k === 'all') {
      if (!Object.keys(QUESTS).every((k) => s.q.c[k])) no('Önce bütün görev ödüllerini al.');
      gain(s, { stars: 10 });
    } else {
      const q = Object.hasOwn(QUESTS, a.k) ? QUESTS[a.k] : no('Görev bulunamadı.');
      if ((s.q.p[a.k] ?? 0) < q.t) no('Görev henüz bitmedi.');
      gain(s, { coins: q.coins });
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
  /* Hafıza ve Yakala tarayıcıda oynanır; süre ve günlük hak burada denetlenir. */
  gameStart(s, a, now) {
    if (a.g !== 'mem' && a.g !== 'catch') no('Oyun bulunamadı.');
    useTurn(s, a.g); s.mini.run = { g: a.g, at: now };
  },
  gameEnd(s, a, now, rnd, ev) {
    const g = s.mini.run ?? no('Oyun bulunamadı.');
    if (now - g.at < (g.g === 'mem' ? 7e3 : 23e3)) no('Oyun geçerli sayılmadı.');
    const q = Math.min(1, Math.max(0, Number(a.score) || 0)), m = gameMul(now); s.mini.run = null;
    const r = g.g === 'mem' ? { coins: Math.round((150 + 450 * q) * m), stars: q >= 0.9 ? 1 : 0 } : { snacks: Math.round((60 + 240 * q) * m), coins: Math.round(200 * q * m) };
    gain(s, r); fest(s, 4 + Math.round(6 * q)); played(s, ev, 4 + Math.round(8 * q)); ev.push({ e: 'game', g: g.g, q, r });
  },
  shadowNext(s, a, now, rnd) {
    if (s.mini.shadow) return;
    useTurn(s, 'shadow');
    const k = pick(IDOL_KEYS, rnd), opts = [k], used = new Set([IDOLS[k].name]);
    while (opts.length < 4) { const x = pick(IDOL_KEYS, rnd); if (!used.has(IDOLS[x].name)) { used.add(IDOLS[x].name); opts.push(x); } }
    opts.sort(() => rnd() - 0.5); s.mini.shadow = { k, opts };
  },
  shadowAnswer(s, a, now, rnd, ev) {
    const q = s.mini.shadow ?? no('Soru bulunamadı.'), ok = q.opts[a.n] === q.k, r = { coins: ok ? 180 * gameMul(now) : 0 };
    s.mini.shadow = null; if (ok) { gain(s, r); fest(s, 3); }
    played(s, ev, ok ? 5 : 1); ev.push({ e: 'shadow', ok, k: q.k, opts: q.opts, n: a.n, r });
    if (a.next && s.mini.left.shadow > 0) A.shadowNext(s, a, now, rnd);
  },
  duelStart(s, a, now, rnd) {
    if (s.mini.duel) no('Önce devam eden düelloyu bitir.');
    if (!Array.isArray(a.ids) || new Set(a.ids).size !== 3) no('Düello için 3 idol seç.');
    const sg = starGroup(now).id, me = a.ids.map((u) => { const i = idolBy(s, u); return { k: i.k, r: i.r, p: Math.round(power(i) * (IDOLS[i.k].group === sg ? 1.2 : 1)) }; });
    useTurn(s, 'duel'); const mine = new Set(me.map((x) => x.k)), foe = [];
    while (foe.length < 3) { const k = pick(IDOL_KEYS, rnd), m = me[foe.length]; if (mine.has(k)) continue; mine.add(k); foe.push({ k, r: m.r, p: Math.round(m.p * (0.85 + rnd() * 0.3)) }); }
    s.mini.duel = { me, foe, n: 0, w: 0, tip: Math.floor(rnd() * 3) };
  },
  /* Rakip %60 ipucundaki hareketi yapar. Dans vokali, rap dansı, vokal rapi yener. */
  duelPlay(s, a, now, rnd, ev) {
    const d = s.mini.duel ?? no('Düello bulunamadı.');
    if (![0, 1, 2].includes(a.m)) no('Bir hareket seç.');
    const f = rnd() < 0.6 ? d.tip : (d.tip + 1 + Math.floor(rnd() * 2)) % 3, rel = (a.m - f + 3) % 3; // 1: sen üstünsün
    const roll2 = (p, up) => Math.round(p * (up ? 1.4 : 1) * (0.9 + rnd() * 0.2)), x = roll2(d.me[d.n].p, rel === 1), y = roll2(d.foe[d.n].p, rel === 2), win = x >= y;
    d.w += win; d.n++; d.tip = Math.floor(rnd() * 3);
    const o = { e: 'duel', n: d.n - 1, m: a.m, f, x, y, win, w: d.w, me: d.me, foe: d.foe };
    if (d.n === 3) {
      const ok = d.w >= 2, r = { coins: (ok ? 500 : 120) * gameMul(now), stars: ok ? 1 : 0 };
      s.mini.duel = null; gain(s, r); if (ok) s.st.duels = (s.st.duels ?? 0) + 1;
      fest(s, ok ? 12 : 5); played(s, ev, ok ? 14 : 5); Object.assign(o, { end: true, ok, r });
    }
    ev.push(o);
  },
  wheel(s, a, now, rnd, ev) {
    if (!s.mini.wheel) no('Çarkı bugün çevirdin. Yarın yine gel.');
    s.mini.wheel = 0; const n = roll(WHEEL.map((x) => x.w), rnd), { w, ...r } = WHEEL[n];
    gain(s, r); fest(s, 5); ev.push({ e: 'wheel', n, r });
  },
  claimFest(s, a) {
    const x = FEST_STEPS[a.n] ?? no('Ödül bulunamadı.');
    if (s.fest.c[a.n]) no('Bu ödülü aldın.');
    if (s.fest.p < x.p) no('Henüz yeterli etkinlik puanın yok.');
    s.fest.c[a.n] = 1; gain(s, x.r);
  },
};
export const ACTIONS = Object.keys(A);
// Sonucu rastgele olmayan eylemler: istemci bunları sunucuyu beklemeden gösterebilir.
export const INSTANT = new Set(['collect', 'build', 'upgrade', 'expand', 'house', 'buyEgg', 'incubate', 'skipEgg', 'feed', 'farewell', 'claimQuest', 'claimAch', 'claimFest', 'studioStart', 'tourStart']);

export function act(state, a, now, rnd = Math.random) {
  if (!a || !Object.hasOwn(A, a.type)) no('Bilinmeyen eylem.');
  const s = structuredClone(state), events = [];
  newDay(s, now, rnd);
  A[a.type](s, a, now, rnd, events);
  newDay(s, now, rnd);
  return { state: s, events };
}
