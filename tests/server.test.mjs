import test from 'node:test'; import assert from 'node:assert/strict'; import { randomUUID } from 'node:crypto';
import { start } from '../dev/server.mjs'; import { newState, giveIdol } from '../js/engine.js';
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
  await B(d, [{ a: { type: 'gameStart', g: 'catch' }, t: at() - 29e3 }]); assert.match((await B(d, [{ a: { type: 'gameEnd', score: 1 }, t: at() + 1e6 }])).fail, /geçerli/);
});
test('eski sürümün işlemi kaydı değiştirmeden yenileme uyarısı alır', async () => { const d = await player('Eski_1'), q = async () => (await S.pg.query('select ver, state from players where id=$1', [d.id])).rows[0], x = await q(), r = await d.call({ type: 'act', a: { type: 'buyEgg', t: 'caylak' } }); assert.equal(r.code, 400); assert.match(r.error, /sayfayı yenile/); assert.deepEqual(await q(), x); assert.equal((await d.call({ type: 'load' })).code, 200); });
// Kick
const link = async (p) => { const { url } = await p.call({ type: 'kickLink' }), r = await fetch(url, { redirect: 'manual' }), q = new URL(r.headers.get('location')).searchParams; return { type: 'kickFinish', code: q.get('code'), state: q.get('state') }; };
const kid = async (p) => Number((await S.pg.query('select kick_id from kick_links where player=$1', [p.id])).rows[0]?.kick_id);
const end = () => S.pg.query("update streams set ev = jsonb_set(ev, '{end}', '1'), ev_at = now() - interval '4 minutes'");
const gifts = async (p) => { await p.call({ type: 'live' }); return (await p.call({ type: 'live' })).gifts; };
test('Kick bağlantısı yalnız başlatan oyuncuya ve bir kez işler', async () => {
  const q = await link(a); assert.equal((await b.call(q)).code, 400); assert.equal((await a.call(q)).code, 200); assert.equal((await a.call(q)).code, 400); assert.equal((await b.call(await link(b))).code, 200);
  await S.pg.query("insert into kick_auth(state,player,verifier,created_at) values ('eski',$1,'x',now()-interval '11 minutes')", [c.id]); assert.equal((await c.call({ type: 'kickFinish', code: 'k5', state: 'eski' })).code, 400);
  const dup = await link(c); dup.code = 'k' + await kid(a); assert.match((await c.call(dup)).error, /başka bir oyuncuya/);
});
test('yayın yalnız canlıyken bağlanır; imzasız, eski ve tekrar olaylar işlenmez', async () => {
  S.kick.live = false; assert.equal((await a.call({ type: 'streamOn' })).code, 400); S.kick.live = true; assert.equal((await a.call({ type: 'streamOn' })).code, 200); assert.equal((await a.call({ type: 'streamOn' })).code, 200); assert.equal(S.kick.subs.length, 6);
  const A = await kid(a), B = await kid(b), hype = async () => (await a.call({ type: 'live' })).mine.hype;
  assert.equal(await S.kick.chat(A, B, 'selam', { sig: 'AAAA' }), 401); assert.equal(await S.kick.chat(A, B, 'selam', { at: '2025-01-01T00:00:00Z' }), 401); assert.equal(await hype(), 0);
  await S.kick.chat(A, B, 'selam', { id: 'm1' }); await S.kick.chat(A, B, 'selam', { id: 'm1' }); assert.equal(await hype(), 3); await S.kick.chat(A, B, 'yine'); assert.equal(await hype(), 3); await S.kick.chat(A, 777, 'yabancı'); assert.equal(await hype(), 3);
  await S.kick.send('channel.followed', { broadcaster: { user_id: A } }); assert.equal(await hype(), 8);
});
test('yayın etkinlikleri: katılım, cevap gizliliği, tek ödül, bekleme süresi', async () => {
  const A = await kid(a), B = await kid(b), slug = 'kanal' + A, pub = async () => (await (await fetch(S.base + '/functions/v1/game?yayin=' + slug)).json()).stream;
  assert.equal((await b.call({ type: 'streamEvent', kind: 'yumurta' })).code, 400);
  assert.equal((await a.call({ type: 'streamEvent', kind: 'quiz' })).code, 200); assert.equal((await a.call({ type: 'streamEvent', kind: 'quiz' })).code, 400);
  let e = (await pub()).ev; assert.equal(e.opts.length, 4); assert.equal(e.ans, undefined); assert.equal((await b.call({ type: 'live' })).streams[0].ev.ans, undefined);
  const ans = (await S.pg.query("select ev->>'ans' x from streams")).rows[0].x; await S.kick.chat(A, B, '!' + ans); await S.kick.chat(A, B, String(ans % 4 + 1)); await S.kick.chat(A, A, String(ans)); await S.kick.chat(A, 778, '9'); assert.equal((await pub()).ev.count, 1);
  await end(); await Promise.all([pub(), pub(), pub()]); e = (await pub()).ev; assert.equal(e.done, true); assert.equal(String(e.ans), ans);
  const g = await gifts(b); assert.equal(g.length, 1); assert.deepEqual(g[0].r, { coins: 1200, stars: 2 }); assert.equal((await gifts(a)).length, 0);
  const s0 = (await b.call({ type: 'load' })).state, r = await Promise.all([1, 2, 3].map(() => b.call({ type: 'gift', id: g[0].id }))); assert.deepEqual(r.map((x) => x.code).sort(), [200, 400, 400]); assert.equal((await a.call({ type: 'gift', id: g[0].id })).code, 400);
  const s1 = (await b.call({ type: 'load' })).state; assert.equal(s1.stars - s0.stars, 2); assert.equal(s1.st.streams, 1);
});
test('yumurta günde bir kez verilir; dalga ve oylama sonuçlanır', async () => {
  const A = await kid(a), B = await kid(b);
  for (const want of [{ egg: 'yayin' }, { coins: 800 }]) { assert.equal((await a.call({ type: 'streamEvent', kind: 'yumurta' })).code, 200); await S.kick.chat(A, B, '!YUMURTA'); await end(); assert.deepEqual((await gifts(b)).at(-1).r, want); }
  assert.equal((await a.call({ type: 'streamEvent', kind: 'dalga', goal: 7 })).code, 400); await a.call({ type: 'streamEvent', kind: 'dalga', goal: 5 }); await S.kick.chat(A, B, '!IŞIK'); for (let i = 0; i < 4; i++) await S.kick.chat(A, 800 + i, '!isik'); await end(); assert.deepEqual((await gifts(b)).at(-1).r, { coins: 1500, stars: 3 });
  assert.equal((await a.call({ type: 'streamEvent', kind: 'oylama', x: 'bts.v', y: 'bts.v' })).code, 400); await a.call({ type: 'streamEvent', kind: 'oylama', x: 'bts.v', y: 'ive.rei' }); await S.kick.chat(A, B, '2'); await S.kick.chat(A, 801, '3'); await end(); assert.deepEqual((await gifts(b)).at(-1).r, { coins: 600, stars: 2 }); assert.equal((await S.pg.query('select 1 from stream_joins')).rows.length, 0);
});
test('heyecan çubuğu dolunca sohbettekiler ödül alır; günlük sınır aşılmaz', async () => {
  const A = await kid(a), n = (await gifts(b)).length; await S.kick.send('channel.subscription.gifts', { broadcaster: { user_id: A }, giftees: Array(9).fill({}) }); await S.kick.send('channel.subscription.new', { broadcaster: { user_id: A } }); const m = (await a.call({ type: 'live' })).mine; assert.equal(m.lv, 1); assert.equal((await gifts(b)).length, n + 1);
  for (let i = 0; i < 30; i++) await S.pg.query("select public.stream_give($1,'x','{\"coins\":1}')", [b.id]); assert.equal(Number((await S.pg.query('select count(*) n from stream_rewards where player=$1', [b.id])).rows[0].n), 12);
});
test('yayın bitince bağlantı kapanır ve abonelik silinir', async () => { const A = await kid(a); await S.kick.send('livestream.status.updated', { broadcaster: { user_id: A }, is_live: false }); assert.equal(S.kick.subs.length, 0); assert.equal((await b.call({ type: 'live' })).streams.length, 0); assert.equal((await a.call({ type: 'streamEvent', kind: 'yumurta' })).code, 400); assert.equal((await a.call({ type: 'kickUnlink' })).code, 200); assert.equal((await S.pg.query('select 1 from streams')).rows.length, 0); });
test('tarayıcı rolü Kick tablolarına ve işlevlerine erişemez', async () => { for (const role of ['anon', 'authenticated']) for (const q of [...['kick_links', 'kick_auth', 'streams', 'stream_viewers', 'stream_joins', 'stream_rewards', 'kick_seen'].map((t) => 'select * from public.' + t), "select public.stream_public('x')", "select public.stream_finish(null)", "select public.kick_clean()", "select public.stream_give(null,'x','{}')", "select public.stream_start(null,'{}')", "select public.kick_ingest('a','chat',1,1,null,1)"]) { await S.pg.exec('set role ' + role); await assert.rejects(S.pg.query(q), /permission denied/, q); await S.pg.exec('reset role'); } });
test('hesap silinince bütün kayıtlar gider', async () => { assert.equal((await c.call({ type: 'deleteAccount' })).code, 200); assert.equal((await S.pg.query('select 1 from players where id=$1', [c.id])).rows.length, 0); });
