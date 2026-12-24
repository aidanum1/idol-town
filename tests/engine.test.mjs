import test from 'node:test';
import assert from 'node:assert/strict';
import { act, newState, takeIdol, giveIdol, setInfo, slots, question, GameError } from '../js/engine.js';
import { IDOLS, GROUP, GROUPS, IDOL_KEYS, EGGS } from '../js/data.js';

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
