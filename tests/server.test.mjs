import test from 'node:test'; import assert from 'node:assert/strict'; import { randomUUID } from 'node:crypto';
import { start } from '../dev/server.mjs'; import { act, newState, giveIdol, sumOf } from '../js/engine.js';
const S = await start(4199); test.after(() => S.close());
const player = async (name) => { const r = await (await fetch(S.base + '/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: name + '@ornek.test', password: randomUUID() }) })).json(); const call = async (b) => { const q = await fetch(S.base + '/functions/v1/game', { method: 'POST', headers: { Authorization: 'Bearer ' + r.access_token }, body: JSON.stringify(b) }); return { ...(await q.json()), code: q.status }; }; return { id: r.user.id, call, first: await call({ type: 'create', name }) }; };
/** Testte gerekli kartı ve seviyeyi doğrudan veritabanına yazar. */
const give = async (p, k, r = 0) => { const s = (await S.pg.query('select state from players where id=$1', [p.id])).rows[0].state; s.xp = 5000; const i = giveIdol(s, { k, r, l: 1 }, Date.now()); await S.pg.query('update players set state=$1 where id=$2', [JSON.stringify(s), p.id]); return i?.u ?? s.idols.at(-1).u; };
const count = async (p, k) => (await p.call({ type: 'load' })).state.idols.filter((i) => i.k === k).length;
const a = await player('Ayse_1'), b = await player('Mert_2'), c = await player('Can_3');
test('hesap açılır, ad benzersizdir, oturumsuz istek reddedilir', async () => { assert.equal(a.first.code, 200); const x = await player('ayse_1'); assert.equal(x.first.code, 400); assert.equal((await fetch(S.base + '/functions/v1/game', { method: 'POST', body: '{"type":"load"}' })).status, 401); assert.equal((await a.call({ type: 'yok' })).code, 400); });
test('takas kartı kopyalamaz ve kaybetmez; tek kişi kabul edebilir', async () => {
  const u = await give(a, 'bts.v'); await give(b, 'aespa.karina'); await give(c, 'aespa.karina');
  const n = [await count(a, 'bts.v'), await count(b, 'bts.v'), await count(a, 'aespa.karina'), await count(b, 'aespa.karina')];
  const t = await a.call({ type: 'tradeCreate', u, k: 'aespa.karina', r: 0 }); assert.equal(t.code, 200, t.error); assert.equal(await count(a, 'bts.v'), n[0] - 1);
  const { open } = await b.call({ type: 'trades' }); assert.equal(open.length, 1); assert.equal(open[0].owner_name, 'Ayse_1'); const id = open[0].id;
  assert.equal((await a.call({ type: 'tradeAccept', id })).code, 400);
  const r = await Promise.all([b.call({ type: 'tradeAccept', id }), c.call({ type: 'tradeAccept', id })]); assert.deepEqual(r.map((x) => x.code).sort(), [200, 400]);
  const cl = await Promise.all([a.call({ type: 'tradeClaim', id }), a.call({ type: 'tradeClaim', id })]); assert.deepEqual(cl.map((x) => x.code).sort(), [200, 400]);
  assert.equal(await count(a, 'aespa.karina'), n[2] + 1); assert.equal((await count(b, 'bts.v')) + (await count(c, 'bts.v')), 1);
});
test('iptal kartı geri verir, bir kez', async () => { const u = await give(a, 'skz.felix'); await a.call({ type: 'tradeCreate', u, k: 'bts.rm', r: 1, to: 'Mert_2' }); assert.equal((await c.call({ type: 'trades' })).open.length, 0); const { open } = await b.call({ type: 'trades' }); assert.equal(open[0].to_me, true); const r = await Promise.all([1, 2].map(() => a.call({ type: 'tradeCancel', id: open[0].id }))); assert.deepEqual(r.map((x) => x.code).sort(), [200, 400]); assert.equal(await count(a, 'skz.felix'), 1); });
test('arkadaş, ziyaret, beğeni ve sıralama', async () => { assert.equal((await a.call({ type: 'friendAdd', name: 'mert_2' })).code, 200); assert.equal((await a.call({ type: 'friends' })).friends[0].name, 'Mert_2'); const v = await a.call({ type: 'visit', name: 'Mert_2' }); assert.ok(v.town.lots); assert.equal(v.town.coins, undefined); assert.equal((await a.call({ type: 'like', name: 'Mert_2' })).code, 200); assert.equal((await a.call({ type: 'like', name: 'Mert_2' })).code, 400); assert.equal((await a.call({ type: 'like', name: 'Ayse_1' })).code, 400); const { board } = await a.call({ type: 'board' }); assert.equal(board.find((x) => x.name === 'Mert_2').likes, 1); assert.equal(board[0].state, undefined); });
test('tarayıcı rolü tablolara ve kayıt işlevine erişemez', async () => { for (const role of ['anon', 'authenticated']) for (const q of ['select * from public.players', 'select * from public.trades', `select public.game_commit('${a.id}',1,'{}',1,1,1,null)`]) { await S.pg.exec('set role ' + role); await assert.rejects(S.pg.query(q), /permission denied/); await S.pg.exec('reset role'); } });
const at = () => Date.now(), B = (p, list, id = randomUUID()) => p.call({ type: 'batch', id, list });
test('toplu işlem: hepsi tek istekte, hata olunca öncekiler kalır', async () => {
  const d = await player('Toplu_1'), v = async () => (await S.pg.query('select ver from players where id=$1', [d.id])).rows[0].ver, v0 = await v();
  const r = await B(d, [{ a: { type: 'incubate', u: 1 }, t: at() }, { a: { type: 'buyEgg', t: 'caylak' }, t: at() }, { a: { type: 'wheel' }, t: at() }]); assert.equal(r.code, 200, r.error); assert.equal(r.done, 3); assert.equal(r.events[0].e, 'wheel'); assert.equal(await v(), v0 + 1); assert.ok(r.state.eggs.find((e) => e.u === 1).end);
  const f = await B(d, [{ a: { type: 'buyEgg', t: 'caylak' }, t: at() }, { a: { type: 'expand' }, t: at() }, { a: { type: 'buyEgg', t: 'caylak' }, t: at() }]); assert.equal(f.done, 1); assert.match(f.fail, /Işığın/); assert.equal(f.state.eggs.length, r.state.eggs.length + 1);
  for (const x of [{}, { id: 'a' }, { id: 'a', list: [] }, { id: 'a', list: Array(51).fill({ a: { type: 'sync' } }) }]) assert.equal((await d.call({ type: 'batch', ...x })).code, 400); assert.ok((await B(d, [null, { a: null }])).fail);
});
test('yeniden gönderilen paket ikinci kez işlenmez', async () => { const d = await player('Tekrar_1'), id = randomUUID(), L = [{ a: { type: 'buyEgg', t: 'caylak' }, t: at() }], r = await Promise.all([B(d, L, id), B(d, L, id), B(d, L, id)]); assert.equal(r.filter((x) => x.dup).length, 2); assert.equal((await d.call({ type: 'load' })).state.eggs.length, 3); });
test('oyuncu saatiyle hile yapılamaz', async () => {
  const d = await player('Saat_1'); await give(d, 'bts.v', 3); await d.call({ type: 'load' }); const s0 = (await d.call({ type: 'load' })).state, u = s0.idols[0].u;
  for (let i = 0; i < 12; i++) await B(d, [{ a: { type: 'house', u, i: 0 }, t: 1 }]); let s = (await d.call({ type: 'load' })).state; assert.ok(s.lots[0].bank < 30, 'geçmiş saat üretim kazandırmaz: ' + s.lots[0].bank);
  await B(d, [{ a: { type: 'house', u, i: 0 }, t: at() + 1e12 }]); s = (await d.call({ type: 'load' })).state; assert.ok(s.lots[0].at <= at() && s.lots[0].bank < 30);
  await B(d, [{ a: { type: 'gameStart', g: 'catch' }, t: at() }]); assert.match((await B(d, [{ a: { type: 'gameEnd', score: 1 }, t: at() + 1e6 }])).fail, /geçerli/);
});
test('eski sürümün işlemi kaydı değiştirmeden yenileme uyarısı alır', async () => { const d = await player('Eski_1'), q = async () => (await S.pg.query('select ver, state from players where id=$1', [d.id])).rows[0], x = await q(), r = await d.call({ type: 'act', a: { type: 'buyEgg', t: 'caylak' } }); assert.equal(r.code, 400); assert.match(r.error, /sayfayı yenile/); assert.deepEqual(await q(), x); assert.equal((await d.call({ type: 'load' })).code, 200); });
test('aynı sonuca varan pakette kayıt geri gönderilmez, farklıysa gönderilir', async () => {
  const d = await player('Hafif_1'), s = (await d.call({ type: 'load' })).state, t = at(), a = { type: 'buyEgg', t: 'caylak' }, mine = act(s, a, t).state;
  const ok = await d.call({ type: 'batch', id: randomUUID(), sum: sumOf(mine), list: [{ a, t }] }); assert.equal(ok.same, true); assert.equal(ok.state, undefined); assert.equal(ok.done, 1);
  const no = await d.call({ type: 'batch', id: randomUUID(), sum: 1, list: [{ a, t: at() }] }); assert.equal(no.same, undefined); assert.equal(no.state.eggs.length, s.eggs.length + 2);
});
test('yayın uçları kapalıdır', async () => { for (const type of ['live', 'kickLink', 'streamOn', 'gift']) assert.equal((await a.call({ type })).code, 400); assert.equal((await fetch(S.base + '/functions/v1/game?yayin=x')).status, 405); });
test('hesap silinince bütün kayıtlar gider', async () => { assert.equal((await c.call({ type: 'deleteAccount' })).code, 200); assert.equal((await S.pg.query('select 1 from players where id=$1', [c.id])).rows.length, 0); });

test('kumaş verisi beş ayrı RGBA katmanıyla yerel sunucudan okunur', async () => {
  const result = await fetch(S.base + '/assets/fabrics.bin');
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('content-type'), 'application/octet-stream');
  const bytes = new Uint8Array(await result.arrayBuffer());
  const size = 256 * 256 * 4;
  assert.equal(bytes.length, size * 5);
  for (let i = 0; i < 5; i++) {
    const layer = bytes.subarray(i * size, (i + 1) * size);
    for (let channel = 0; channel < 4; channel++) {
      assert.ok(layer.some((value, j) => j % 4 === channel && value !== layer[channel]));
    }
    if (i) assert.notDeepEqual(layer, bytes.subarray((i - 1) * size, i * size));
  }
});
