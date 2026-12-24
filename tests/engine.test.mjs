import test from 'node:test';
import assert from 'node:assert/strict';
import { act, newState, takeIdol, giveIdol, setInfo, slots, question, weekEnd, weekOf, dayOf, festOf, lightHour, starGroup, streamGift, INSTANT, GameError } from '../js/engine.js';
import { IDOLS, GROUP, GROUPS, IDOL_KEYS, EGGS, WHEEL, FESTS, FEST_STEPS, GAMES } from '../js/data.js';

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
  assert.equal(act(s, { type: 'concertEnd', acc: 1e9 }, T + 27000).events.find((e) => e.e === 'concert').acc, 1);
});
test('hatalı ve kötü niyetli girdiler durumu bozmaz', () => {
  const s = rich(); for (const a of [null, {}, { type: '__proto__' }, { type: 'constructor' }, { type: 'build', t: 'toString', i: 3 }, { type: 'build', t: 'dorm', i: 99 }, { type: 'build', t: 'dorm', i: '3' }, { type: 'collect', i: -1 }, { type: 'buyEgg', t: 'proje' }, { type: 'buyEgg', t: 'fandom', g: 'constructor' }, { type: 'tourStart', t: 0, ids: [1, 1, 1] }, { type: 'house', u: 9, i: 0 }, { type: 'claimQuest', k: 'constructor' }]) assert.throws(() => act(s, a, T), GameError, JSON.stringify(a));
});
test('quiz tek doğru cevap içerir', () => {
  for (let n = 0; n < 300; n++) { const q = go(newState(T), { type: 'quizNext' }).quiz.cur; if (q.kind === 'group') { const nm = IDOLS[q.k].name; assert.equal(q.opts.filter((g) => GROUP[g].members.some((m) => m.name === nm)).length, 1); } else assert.equal(q.opts.filter((k) => IDOLS[k].group !== q.g).length, 1); }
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
  for (let n = 0; n < 200; n++) { const s = go(fresh(), { type: 'shadowNext' }), q = s.mini.shadow; assert.equal(new Set(q.opts.map((k) => IDOLS[k].name)).size, 4); const i = q.opts.indexOf(q.k); assert.ok(go(s, { type: 'shadowAnswer', n: i }).coins > s.coins); assert.equal(go(s, { type: 'shadowAnswer', n: (i + 1) % 4 }).coins, s.coins); }
});
test('düello üç raunt sürer; ipucunu yenen hareket kazanma şansını artırır', () => {
  let wins = [0, 0]; for (let n = 0; n < 600; n++) { let s = fresh(); for (const k of ['bts.v', 'ive.rei', 'txt.soobin']) give(s, k, 1, 5); s = go(s, { type: 'duelStart', ids: s.idols.map((i) => i.u) }); assert.throws(() => go(s, { type: 'duelStart', ids: s.idols.map((i) => i.u) }), GameError); let e; for (let r = 0; r < 3; r++) { const x = act(s, { type: 'duelPlay', m: (s.mini.duel.tip + (n % 2 ? 1 : 2)) % 3 }, T); s = x.state; e = x.events.find((y) => y.e === 'duel'); } assert.equal(e.end, true); assert.equal(s.mini.duel, null); wins[n % 2] += e.ok; }
  assert.ok(wins[1] > wins[0] + 60, wins.join()); assert.throws(() => go(fresh(), { type: 'duelStart', ids: [1, 1, 2] }), GameError); assert.throws(() => go(fresh(), { type: 'duelPlay', m: 1 }), GameError);
});
test('çark günde bir kez döner', () => { const s = go(fresh(), { type: 'wheel' }); assert.throws(() => go(s, { type: 'wheel' }), GameError); assert.doesNotThrow(() => go(s, { type: 'wheel' }, T + 864e5)); WHEEL.forEach((w) => assert.ok(!w.egg || EGGS[w.egg])); });
test('etkinlik ödülü puanla açılır, bir kez alınır, hafta değişince sıfırlanır', () => { const s = fresh(); assert.throws(() => go(s, { type: 'claimFest', n: 0 }), GameError); s.fest.p = 9999; let x = s; for (let n = 0; n < FEST_STEPS.length; n++) x = go(x, { type: 'claimFest', n }); assert.equal(x.eggs.at(-1).t, 'fest'); assert.throws(() => go(x, { type: 'claimFest', n: 0 }), GameError); assert.throws(() => go(x, { type: 'claimFest', n: 'constructor' }), GameError); assert.equal(go(x, { type: 'sync' }, T + 7 * 864e5).fest.p, 0); });
test('yayın ödülü oyuncu eylemi olarak çağrılamaz', () => { for (const type of ['streamGift', 'gift']) assert.throws(() => go(fresh(), { type, r: { stars: 9 } }), GameError); const s = fresh(); streamGift(s, { egg: 'yayin' }, T); assert.equal(s.eggs.at(-1).t, 'yayin'); assert.equal(s.st.streams, 1); });
test('cevapla birlikte sıradaki soru gelir, hak bitince gelmez', () => { for (const [ans, nx, cur, left] of [['quizAnswer', 'quizNext', (s) => s.quiz.cur, (s) => s.quiz.left], ['shadowAnswer', 'shadowNext', (s) => s.mini.shadow, (s) => s.mini.left.shadow]]) { let s = go(fresh(), { type: nx }), n = 0; while (cur(s)) { const l = left(s); s = go(s, { type: ans, n: 0, next: true }); n++; assert.equal(left(s), Math.max(0, l - 1)); } assert.equal(n, ans === 'quizAnswer' ? 10 : 8); } });
