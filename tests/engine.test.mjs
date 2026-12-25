import test from 'node:test';
import { ERAS } from '../js/donem.js';
import assert from 'node:assert/strict';
import { act, newState, takeIdol, giveIdol, setInfo, slots, question, weekEnd, weekOf, dayOf, festOf, lightHour, starGroup, sumOf, payout, openLv, needLv, starsOf, formOf, prize, INSTANT, GameError } from '../js/engine.js';
import { IDOLS, GROUP, GROUPS, IDOL_KEYS, EGGS, WHEEL, FESTS, FEST_STEPS, GAMES, GAME, LEVELS } from '../js/data.js';

const T = 1.8e12;
const rich = () => ({ ...newState(T), coins: 1e9, snacks: 1e9, stars: 1e5, xp: 1e5 });
const go = (s, a, t = T) => act(s, a, t).state;
const give = (s, k, r = 0, l = 1) => giveIdol(s, { k, r, l }, T);

test('kimlikler benzersiz ve bütün üyelerin grubu var', () => {
  assert.equal(new Set(GROUPS.flatMap((g) => g.members.map((m) => m.key))).size, GROUPS.reduce((n, g) => n + g.members.length, 0));
  for (const k of IDOL_KEYS) assert.ok(GROUP[IDOLS[k].group]);
});
test('yumurta: süre dolmadan açılmaz, dolunca idol verir', () => {
  let s = go(newState(T), { type: 'incubate', u: 1 });
  assert.throws(() => act(s, { type: 'hatch', u: 1 }, T + 5000), GameError);
  s = go(s, { type: 'hatch', u: 1 }, T + 20000);
  assert.equal(s.idols.length, 1); assert.equal(s.eggs.length, 1); assert.equal(s.idols[0].h, 0);
});
test('yuva sınırı ve garanti çalışır', () => {
  let s = rich();
  for (let i = 0; i < 3; i++) s = go(s, { type: 'buyEgg', t: 'caylak' });
  const us = s.eggs.map((e) => e.u); for (let i = 0; i < slots(s); i++) s = go(s, { type: 'incubate', u: us[i] });
  assert.throws(() => go(s, { type: 'incubate', u: us[slots(s)] }), GameError);
  s.pity = 11; s = act(s, { type: 'hatch', u: us[0] }, T + 1e6, () => 0.01).state;
  assert.equal(s.idols[0].r, 2); assert.equal(s.pity, 0);
});
test('fandom yumurtası seçilen gruptan çıkar', () => {
  let s = rich(); s.st.hatched = 9;
  for (let i = 0; i < 25; i++) { s = go(s, { type: 'buyEgg', t: 'fandom', g: 'aespa' }); const u = s.eggs.at(-1).u; s = go(s, { type: 'incubate', u }); s = go(s, { type: 'hatch', u }, T + EGGS.fandom.time); assert.equal(IDOLS[s.idols.at(-1).k].group, 'aespa'); }
  for (const m of GROUP.aespa.members) s.disc[m.key] = 1; // ödül testi şansa bağlı olmasın
  assert.equal(setInfo(s, 'aespa').have, 4);
  const r = go(s, { type: 'claimSet', g: 'aespa' }); assert.ok(r.stars > s.stars); assert.throws(() => go(r, { type: 'claimSet', g: 'aespa' }), GameError);
});
test('üretim birikir, sınırı aşmaz, iki kez toplanmaz', () => {
  const s = newState(T); give(s, 'bts.jin');
  const a = go(s, { type: 'collect', i: 0 }, T + 3600e3), b = go(s, { type: 'collect', i: 0 }, T + 1e10);
  assert.equal(a.coins - s.coins, 720); assert.equal(b.coins - s.coins, 720 * 4);
  assert.throws(() => go(a, { type: 'collect', i: 0 }, T + 3600e3), GameError);
});
test('3 aynı kart birleşir; meşgul kart takas edilemez', () => {
  let s = rich(); for (let i = 0; i < 3; i++) give(s, 'ive.rei', 0, i + 1);
  const m = go(s, { type: 'merge', u: s.idols[0].u }); assert.equal(m.idols.length, 1); assert.deepEqual([m.idols[0].r, m.idols[0].l], [1, 3]);
  s = go(s, { type: 'tourStart', t: 0, ids: s.idols.map((i) => i.u) }); assert.throws(() => takeIdol(s, s.idols[0].u, T), GameError);
  s = go(s, { type: 'tourDone' }, T + 3e5 + 1); assert.equal(s.tour, null);
});
test('stüdyo iki gruptan yumurta verir', () => {
  let s = rich(); const a = give(s, 'bts.v'), b = give(s, 'txt.soobin');
  s = go(s, { type: 'build', t: 'studio', i: 3 }); s = go(s, { type: 'studioStart', a: a.u, b: b.u }); s = go(s, { type: 'studioDone' }, T + 1e7);
  assert.deepEqual(s.eggs.at(-1).g, ['bts', 'txt']);
});
test('konser süresinden önce bitirilemez, puan sınırlıdır', () => {
  let s = rich(); give(s, 'bts.v'); s = go(s, { type: 'build', t: 'stage', i: 3 }); s = go(s, { type: 'concertStart' });
  assert.throws(() => go(s, { type: 'concertEnd', acc: 1 }, T + 5000), GameError);
  assert.equal(act(s, { type: 'concertEnd', acc: 1e9 }, T + 27000).events.find((e) => e.e === 'game').q, 1);
});
test('hatalı ve kötü niyetli girdiler durumu bozmaz', () => {
  const s = rich(); for (const a of [null, {}, { type: '__proto__' }, { type: 'constructor' }, { type: 'build', t: 'toString', i: 3 }, { type: 'build', t: 'dorm', i: 99 }, { type: 'build', t: 'dorm', i: '3' }, { type: 'collect', i: -1 }, { type: 'buyEgg', t: 'proje' }, { type: 'buyEgg', t: 'fandom', g: 'constructor' }, { type: 'tourStart', t: 0, ids: [1, 1, 1] }, { type: 'house', u: 9, i: 0 }, { type: 'claimQuest', k: 'constructor' }]) assert.throws(() => act(s, a, T), GameError, JSON.stringify(a));
});
test('quiz tek doğru cevap içerir', () => {
  for (let n = 0; n < 200; n++) { const l = 1 + (n % LEVELS), qs = go({ ...newState(T), xp: 1e6 + n, coins: 1e6, gl: { quiz: Array(19).fill(1) } }, { type: 'quizNext', lv: l }).mini.quiz.q; assert.equal(qs.length, 10); for (const q of qs) { assert.equal(new Set(q.opts).size, 4);
    if (q.kind === 'group') { const nm = IDOLS[q.k].name; assert.equal(q.opts.filter((g) => GROUP[g].members.some((m) => m.name === nm)).length, 1); assert.equal(q.opts[q.ans], IDOLS[q.k].group); }
    else if (q.kind === 'song') { const own = q.opts.filter((g) => ERAS[g].some((e) => e.title.split(' · ')[0] === q.t)); assert.deepEqual(own, [q.opts[q.ans]]); }
    else { assert.equal(q.opts.filter((k) => IDOLS[k].group !== q.g).length, 1); assert.notEqual(IDOLS[q.opts[q.ans]].group, q.g); } } }
});
test('quiz her idol için, iki üyeli gruplarda da soru üretir', () => {
  IDOL_KEYS.forEach((k, i) => { for (const half of [0.1, 0.9]) { let n = 0, x = i * 7 + 1; const rnd = () => { n++; if (n > 5000) throw new Error('sonsuz döngü: ' + k); if (n === 1) return (i + 0.5) / IDOL_KEYS.length; if (n === 2) return half; return (x = (x * 16807) % 2147483647) / 2147483647; }; const q = question(newState(T), rnd); assert.equal(new Set(q.opts).size, 4, k); assert.ok(q.ans >= 0); } });
});
test('tamamlanmış grubun fandom yumurtası ilk açılışta takılmaz', () => {
  let s = rich(); for (const m of GROUP.tvxq.members) give(s, m.key); s = go(s, { type: 'buyEgg', t: 'fandom', g: 'tvxq' }); const u = s.eggs.at(-1).u; s = go(s, { type: 'incubate', u });
  let n = 0; s = act(s, { type: 'hatch', u }, T + EGGS.fandom.time, () => { if (++n > 5000) throw new Error('sonsuz döngü'); return Math.random(); }).state; assert.equal(IDOLS[s.idols.at(-1).k].group, 'tvxq');
});
test('LNGSHOT dört üyesiyle oyunda', () => assert.deepEqual(GROUP.lngshot.members.map((m) => m.name), ['Ohyul', 'Ryul', 'Woojin', 'Louis']));
const fresh = () => go(rich(), { type: 'sync' });
test('eski kayıtlar yeni alanları kendiliğinden kazanır', () => { const s = rich(); delete s.st.games; const x = go(s, { type: 'sync' }); assert.equal(x.mini.left.mem, GAMES.mem); assert.equal(x.fest.p, 0); });
test('hafta pazartesi Türkiye saatiyle başlar, dört etkinlik sırayla döner', () => {
  const sun = Date.parse('2026-12-27T20:59:59Z'), mon = Date.parse('2026-12-27T21:00:00Z'); assert.equal(weekOf(mon), weekOf(sun) + 1); assert.equal(weekEnd(sun), mon); assert.equal(weekEnd(mon), mon + 7 * 864e5);
  assert.equal(new Set([0, 1, 2, 3].map((i) => festOf(mon + i * 7 * 864e5).id)).size, 4); assert.equal(lightHour(Date.parse('2026-12-25T17:00:00Z')), true); assert.equal(lightHour(Date.parse('2026-12-25T19:00:00Z')), false); assert.ok(starGroup(mon));
});
test('hafıza ve yakala: süre, tek sonuç, puan sınırı ve günlük hak', () => {
  for (const [g, ms] of [['mem', 7000], ['catch', 23000]]) {
    let s = fresh(); assert.throws(() => go(s, { type: 'gameEnd', score: 1 }), GameError); s = go(s, { type: 'gameStart', g }); assert.throws(() => go(s, { type: 'gameEnd', score: 1 }, T + ms - 1), GameError);
    const r = act(s, { type: 'gameEnd', score: 1e9 }, T + ms); assert.equal(r.events.find((e) => e.e === 'game').q, 1); assert.throws(() => go(r.state, { type: 'gameEnd', score: 1 }, T + ms), GameError);
    s = fresh(); for (let i = 0; i < GAMES[g]; i++) s = go(s, { type: 'gameStart', g }); assert.throws(() => go(s, { type: 'gameStart', g }), GameError); assert.doesNotThrow(() => go(s, { type: 'gameStart', g }, T + 864e5));
  }
  assert.throws(() => go(fresh(), { type: 'gameStart', g: 'duel' }), GameError);
});
test('gölge: dört farklı ad, yalnız doğru cevap kazandırır', () => {
  for (let n = 0; n < 200; n++) { const l = 1 + (n % LEVELS); let s = go({ ...fresh(), xp: 1e6 + n, gl: { shadow: Array(19).fill(1) } }, { type: 'shadowNext', lv: l }); const c = s.coins, qs = s.mini.shadow.q; assert.equal(qs.length, 5); for (const q of qs) { assert.equal(new Set(q.opts.map((k) => IDOLS[k].name)).size, 4); assert.ok(q.opts.includes(q.k)); }
    const bad = n % 2; for (const q of qs) s = go(s, { type: 'shadowAnswer', n: (q.opts.indexOf(q.k) + bad) % 4 }); assert.equal(s.mini.shadow, null); assert.equal(s.coins - c, payout(s, 'shadow', l, bad ? 0 : 1, T)); }
});
test('düello üç raunt sürer; ipucunu yenen hareket kazanma şansını artırır', () => {
  let wins = [0, 0]; for (let n = 0; n < 600; n++) { let s = { ...fresh(), xp: fresh().xp + n }; for (const k of ['bts.v', 'ive.rei', 'txt.soobin']) give(s, k, 1, 5); s = go(s, { type: 'duelStart', ids: s.idols.map((i) => i.u) }); assert.throws(() => go(s, { type: 'duelStart', ids: s.idols.map((i) => i.u) }), GameError); let e; for (let r = 0; r < 3; r++) { const x = act(s, { type: 'duelPlay', m: (s.mini.duel.foe[r].f + (n % 2 ? 1 : 2)) % 3, i: 2 - r }, T); if (r < 2) assert.throws(() => go(x.state, { type: 'duelPlay', m: 0, i: 2 - r }), GameError); s = x.state; e = x.events.find((y) => y.e === 'duel'); } assert.equal(e.end, true); assert.equal(s.mini.duel, null); wins[n % 2] += e.w > 1; }
  assert.ok(wins[1] > wins[0] + 60, wins.join()); assert.throws(() => go(fresh(), { type: 'duelStart', ids: [1, 1, 2] }), GameError); assert.throws(() => go(fresh(), { type: 'duelPlay', m: 1 }), GameError);
});
test('çark günde bir kez döner', () => { const s = go(fresh(), { type: 'wheel' }); assert.throws(() => go(s, { type: 'wheel' }), GameError); assert.doesNotThrow(() => go(s, { type: 'wheel' }, T + 864e5)); WHEEL.forEach((w) => assert.ok(!w.egg || EGGS[w.egg])); });
test('etkinlik ödülü puanla açılır, bir kez alınır, hafta değişince sıfırlanır', () => { const s = fresh(); assert.throws(() => go(s, { type: 'claimFest', n: 0 }), GameError); s.fest.p = 9999; let x = s; for (let n = 0; n < FEST_STEPS.length; n++) x = go(x, { type: 'claimFest', n }); assert.equal(x.eggs.at(-1).t, 'fest'); assert.throws(() => go(x, { type: 'claimFest', n: 0 }), GameError); assert.throws(() => go(x, { type: 'claimFest', n: 'constructor' }), GameError); assert.equal(go(x, { type: 'sync' }, T + 7 * 864e5).fest.p, 0); });
test('oyun seviyeleri sırayla açılır, üst seviye daha çok kazandırır', () => {
  let s = { ...fresh(), coins: 1e6, xp: 0 }; const play = (s, lv, score, t = T) => go(go(s, { type: 'gameStart', g: 'mem', lv }, t), { type: 'gameEnd', score }, t + 30e3);
  for (const lv of [0, 2, 1.5, '1', 21, null === 0]) assert.throws(() => go(s, { type: 'gameStart', g: 'mem', lv }), GameError);
  s.xp = 1e6; const a = play(s, 1, 0.5); assert.equal(openLv(a, 'mem'), 1); assert.ok(a.coins < s.coins); assert.equal(a.stars, prize(s, 0) + s.stars);
  const b = play(a, 1, 0.8); assert.equal(openLv(b, 'mem'), 2); assert.ok(b.coins > a.coins); assert.equal(b.stars - a.stars, 2); assert.deepEqual(b.gl.mem, [2]);
  const c = play(b, 1, 0.8); assert.equal(c.stars, b.stars, 'aynı yıldız ikinci kez ödenmez'); const d = play(c, 2, 1); assert.deepEqual(d.gl.mem, [2, 3]); assert.equal(d.stars - c.stars, 3);
  for (const g in GAME) for (let l = 1; l < LEVELS; l++) { const net = (l, q) => payout(s, g, l, q, T) - ten(GAME[g].fee * 1.2 ** (l - 1)); assert.ok(net(l + 1, 1) > net(l, 1) && net(l, 0.6) > 0 && net(l, 0.59) < 0, g + l); }
  s.xp = 0; s.gl = { mem: [3, 3, 3] }; assert.equal(openLv(s, 'mem'), 1); assert.equal(needLv(2), 3); assert.deepEqual([0.59, 0.6, 0.8, 0.95].map(starsOf), [0, 1, 2, 3]);
});
test('günün konserleri bitince ücret de ödül de azalır', () => { let s = { ...fresh(), coins: 1e5, xp: 0 }; s.lots[3] = { t: 'stage', l: 1 }; give(s, 'bts.v'); let t = T; const got = []; for (let i = 0; i < GAME.concert.left + 2; i++) { const c = s.coins; s = go(s, { type: 'concertStart', lv: 1 }, t); s = go(s, { type: 'concertEnd', acc: 0.94 }, t + 27e3); got.push(s.coins - c); t += 120e3; } assert.ok(got.at(-1) > 0 && got.at(-1) < got[1] * 0.45, got.join()); });
test('kayıt özeti alan sırasından etkilenmez, içerikten etkilenir', () => { const s = fresh(), r = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(s).reverse()))); assert.equal(sumOf(s), sumOf({ ...r, b: ['x'] })); assert.notEqual(sumOf(s), sumOf({ ...s, coins: s.coins + 1 })); });
test('yarım kalan eski oyunlar ve quiz kaydı yeni düzene geçer', () => { const s = fresh(); s.quiz = { day: 1, left: 10, cur: null }; delete s.gl; s.mini = { ...s.mini, left: { mem: 5, catch: 5, shadow: 8, duel: 3 }, duel: { tip: 1 }, shadow: { k: 'bts.v' } }; const x = go(s, { type: 'sync' }); assert.equal(x.quiz, undefined); assert.equal(x.mini.duel, null); assert.equal(x.mini.left.quiz, GAMES.quiz); assert.deepEqual(x.gl, {}); });
test('formlar gün boyu sabittir', () => { assert.equal(formOf('bts.v', T), formOf('bts.v', T + 1)); const n = [0, 0, 0]; for (const k of IDOL_KEYS) n[formOf(k, T)]++; assert.ok(Math.min(...n) > 90, n.join()); });
test('soru turu yarıda kalırsa kaldığı yerden sürer, bitince kapanır', () => { for (const [ans, nx, k, len] of [['quizAnswer', 'quizNext', 'quiz', 10], ['shadowAnswer', 'shadowNext', 'shadow', 5]]) { let s = go(fresh(), { type: nx }), n = 0; const left = s.mini.left[k], c = s.coins; s = go(s, { type: nx }); assert.equal(s.mini.left[k], left); assert.equal(s.coins, c); while (s.mini[k]) { s = go(s, { type: ans, n: 0 }); n++; } assert.equal(n, len); assert.throws(() => go(s, { type: ans, n: 0 }), GameError); } });

/* ---------- giriş ücreti, bakım, ustalık ve market ---------- */
const ten = (n) => Math.max(1, Math.round(n / 10) * 10);
const { entry, careCost, trainCost, income: incomeOf, eggCost, dealsOf, decorCost, boost: boostOf } = await import('../js/engine.js');
const { TRAIN_MAX, DECOR_MAX } = await import('../js/data.js');
const DAY = 864e5, plain = (o = {}) => ({ ...newState(T), ...o });
test('oyunlar yalnızca girişte ücret alır, kötü sonuç ışık götürmez', () => {
  let s = act(plain(), { type: 'quizNext' }, T).state; assert.equal(s.coins, 1500 - entry(plain(), 'quiz')); let c = s.coins;
  for (let i = 0; i < 9; i++) { s = act(s, { type: 'quizAnswer', n: (s.mini.quiz.q[i].ans + 1) % 4 }, T).state; assert.equal(s.coins, c); }
  for (const g of ['mem', 'catch']) { s = act(plain(), { type: 'gameStart', g }, T).state; assert.equal(s.coins, 1500 - entry(plain(), g)); assert.ok(act(s, { type: 'gameEnd', score: 0.3 }, T + 30e3).state.coins > s.coins); }
  s = act(plain(), { type: 'shadowNext' }, T).state; assert.equal(s.coins, 1500 - entry(plain(), 'shadow'));
  const k = plain({ coins: 5000 }); k.lots[3] = { t: 'stage', l: 1 }; giveIdol(k, { k: 'bts.v', r: 0 }, T); s = act(k, { type: 'concertStart' }, T).state; assert.equal(s.coins, 5000 - entry(k, 'concert')); assert.ok(act(s, { type: 'concertEnd', acc: 0.3 }, T + 25e3).state.coins > s.coins);
  for (const a of [{ type: 'quizNext' }, { type: 'gameStart', g: 'mem' }, { type: 'shadowNext' }]) assert.throws(() => act(plain({ coins: 10 }), a, T), GameError);
});
test('ışık yetmeyince hak da gitmez', () => { const s = act(plain({ coins: 10 }), { type: 'sync' }, T).state; try { act(s, { type: 'gameStart', g: 'mem' }, T); } catch { /* beklenen */ } assert.equal(s.mini.left.mem, GAMES.mem); assert.equal(s.coins, 10); });
test('düello ligi: ücret peşin alınır, kaybedince başka ışık gitmez', () => {
  const s = plain({ coins: 1e5, xp: 1e6 }); for (const k of ['bts.v', 'ive.rei', 'txt.soobin']) giveIdol(s, { k, r: 1, l: 5 }, T); const ids = s.idols.map((i) => i.u);
  assert.throws(() => act({ ...s, xp: 0 }, { type: 'duelStart', ids, lv: 2 }, T), GameError); assert.throws(() => act({ ...s, coins: 10 }, { type: 'duelStart', ids, lv: 1 }, T), GameError);
  const seen = new Set(); for (let n = 0; n < 80; n++) { let x = act({ ...s, xp: s.xp + n }, { type: 'duelStart', ids, lv: 1 }, T).state, r; assert.equal(x.coins, 1e5 - entry(s, 'duel', 1)); for (let i = 0; i < 3; i++) { r = act(x, { type: 'duelPlay', m: 0 }, T); x = r.state; } const e = r.events.find((y) => y.e === 'game'); seen.add(e.ok > 1); assert.equal(x.coins > 1e5, e.ok > 1); } assert.equal(seen.size, 2);
});
test('köy bakımı isteğe bağlıdır, geliri gün sonuna kadar artırır', () => {
  const s = act(plain({ coins: 9000 }), { type: 'sync' }, T).state; assert.equal(act(s, { type: 'sync' }, T + 9 * DAY).state.coins, 9000);
  const a = act(s, { type: 'care' }, T).state; assert.equal(a.coins, 9000 - careCost(s)); assert.ok(Math.abs(boostOf(a) - boostOf(s) - 0.15) < 1e-9); assert.throws(() => act(a, { type: 'care' }, T), GameError); assert.ok(Math.abs(boostOf(act(a, { type: 'sync' }, T + DAY).state) - boostOf(s)) < 1e-9);
});
test('ustalık geliri artırır, birleşince ve takasta kaybolmaz', () => {
  let s = plain({ coins: 1e9 }); for (let i = 0; i < 3; i++) giveIdol(s, { k: 'bts.v', r: 0 }, T); const u = s.idols[1].u, c = trainCost(s.idols[1]), inc = incomeOf(s.idols[1]);
  s = act(s, { type: 'train', u }, T).state; assert.equal(s.coins, 1e9 - c); assert.ok(incomeOf(s.idols[1]) > inc); const m = act(s, { type: 'merge', u: s.idols[0].u }, T).state; assert.equal(m.idols[0].p, 1);
  for (let i = 1; i < TRAIN_MAX; i++) s = act(s, { type: 'train', u }, T).state; assert.throws(() => act(s, { type: 'train', u }, T), GameError); assert.throws(() => act(s, { type: 'train', u: 999 }, T), GameError);
});
test('market: günlük sınır, fırsat, artan yumurta fiyatı ve süslemeler', () => {
  let s = plain({ coins: 1e7, xp: 1e6 }); s = act(s, { type: 'shop', id: 'yildiz' }, T).state; s = act(s, { type: 'shop', id: 'yildiz' }, T).state; assert.equal(s.stars, 30); assert.throws(() => act(s, { type: 'shop', id: 'yildiz' }, T), GameError); assert.throws(() => act(s, { type: 'shop', id: 'toString' }, T), GameError);
  assert.equal(act(s, { type: 'shop', id: 'yildiz' }, T + DAY).state.stars, 35); const d = dealsOf(T, s)[0]; s = act(s, { type: 'shop', id: 'deal0' }, T).state; assert.equal(s.eggs.at(-1).t, d.egg); assert.throws(() => act(s, { type: 'shop', id: 'deal0' }, T), GameError);
  const p = eggCost(s, 'caylak').coins; for (let i = 0; i < 8; i++) s = act(s, { type: 'buyEgg', t: 'caylak' }, T).state; assert.ok(eggCost(s, 'caylak').coins > p); assert.equal(eggCost(act(s, { type: 'sync' }, T + DAY).state, 'caylak').coins, p);
  const left = { ...s.mini.left }; s = act(s, { type: 'shop', id: 'bilet' }, T).state; assert.equal(s.mini.left.duel, left.duel + 1);
  const b = boostOf(s), c = decorCost(s, 'fener'); s = act(s, { type: 'decor', id: 'fener' }, T).state; assert.ok(Math.abs(boostOf(s) - b - 0.01) < 1e-9); assert.equal(decorCost(s, 'fener'), c * 4); s.coins = 1e12; for (let i = 1; i < DECOR_MAX; i++) s = act(s, { type: 'decor', id: 'fener' }, T).state; assert.throws(() => act(s, { type: 'decor', id: 'fener' }, T), GameError); assert.throws(() => act(s, { type: 'decor', id: 'constructor' }, T), GameError);
});

test('turne ödülü ölçülü kalır, eski kuralla başlamış turne de sınırlanır', async () => {
  const E = await import('../js/engine.js'), { IDOL_KEYS, TOURS } = await import('../js/data.js'), now = 1.8e12, s = E.newState(now);
  s.xp = 1e6; const xs = IDOL_KEYS.slice(0, 3).map((k) => ({ k, r: 3, l: 40, p: 10 }));
  assert.ok(E.tourPay(s, 2, xs, now) <= E.prize(s, TOURS[2].pay * 4));
  s.xp = 0; s.tour = { t: 2, ids: [], end: now - 1, coins: 212000, stars: 8 };
  const r = E.act(s, { type: 'tourDone' }, now, () => 0.9); assert.equal(r.events.find((e) => e.title === 'Turne bitti').r.coins, 10000);
});
