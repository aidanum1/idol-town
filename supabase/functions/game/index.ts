// Idol Town sunucusu: kuralları tarayıcıyla aynı motorla çalıştırır, sonucu veritabanına yazar.
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import { act, newState, takeIdol, giveIdol, countTrade, summary, levelOf, dayOf, question, streamGift, INSTANT, GameError } from './engine.js';
import { IDOLS, GROUP } from './data.js';
import * as kick from './kick.ts';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Max-Age': '86400', 'Content-Type': 'application/json' };
const NAME = /^[A-Za-z0-9_ÇĞİÖŞÜçğıöşü]{3,16}$/;
const no = (m: string, code?: string): never => { const e = new GameError(m) as Error & { code?: string }; e.code = code; throw e; };
const uuid = (x: unknown) => (typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x) ? x : no('İşlem bulunamadı.')) as string;
const ok = <T>(r: { data: T; error: unknown }): T => { if (r.error) throw r.error; return r.data; };
const CODES: Record<string, string> = { TRADE_LIMIT: 'En fazla 6 bekleyen teklifin olabilir.', TRADE_GONE: 'Bu teklif artık yok.', LIKE_LIMIT: 'Bugün 10 kasaba beğendin. Yarın devam edebilirsin.', GIFT_GONE: 'Bu ödülü zaten aldın.', likes_pkey: 'Bu kasabayı bugün zaten beğendin.' };

const byName = async (name: unknown) => {
  if (typeof name !== 'string' || !NAME.test(name)) no('Oyuncu bulunamadı.');
  return ok(await db.from('players').select('id,name,state,likes').eq('name_key', (name as string).toLowerCase()).maybeSingle()) ?? no('Oyuncu bulunamadı.');
};
// Durumu okur, değiştirir, sürüm çakışırsa baştan dener.
async function change(id: string, fn: (s: any, now: number, last: number) => any | Promise<any>) {
  for (let i = 0; i < 5; i++) {
    const p = ok(await db.from('players').select('name,state,ver,updated_at').eq('id', id).maybeSingle()) ?? no('Önce oyuncu adını seç.', 'noname');
    const now = Date.now(), r = await fn(p.state, now, new Date(p.updated_at).getTime()), s = r.state, m = summary(s);
    const { data, error } = await db.rpc('game_commit', { p_id: id, p_ver: p.ver, p_state: s, p_level: m.level, p_cards: m.cards, p_sets: m.sets, p_op: r.op ?? null });
    if (error) { const k = Object.keys(CODES).find((c) => error.message.includes(c)); if (k) no(CODES[k]); throw error; }
    if (data) return { ...r.out, state: s, name: p.name, id };
  }
  return no('Aynı anda çok fazla işlem yapıldı. Tekrar dene.');
}
const copy = (s: any) => structuredClone(s);

const R: Record<string, (id: string, b: any) => Promise<any>> = {
  async create(id, b) {
    if (typeof b.name !== 'string' || !NAME.test(b.name)) no('Oyuncu adı 3-16 karakter olmalı: harf, rakam ve alt çizgi.');
    const state = act(newState(Date.now()), { type: 'sync' }, Date.now()).state;
    const { error } = await db.from('players').insert({ id, name: b.name, state });
    if (error?.message.includes('name_key')) no('Bu oyuncu adı alınmış. Başka bir ad dene.', 'noname');
    if (error && !error.message.includes('players_pkey')) throw error;
    return R.load(id, b);
  },
  load: (id) => change(id, (s, now) => ({ state: act(s, { type: 'sync' }, now).state })),
  // Toplu gönderimden önceki sürüm: açık kalan eski sayfalar yenilensin.
  act: async () => no('Oyun güncellendi. Devam etmek için sayfayı yenile.', 'old'),
  // Birden çok eylemi tek istekte işler. Hata çıkarsa o ana kadarkiler kaydedilir, kalanı atlanır.
  batch(id, b) {
    if (typeof b.id !== 'string' || !b.id || b.id.length > 40 || !Array.isArray(b.list) || !b.list.length || b.list.length > 50) no('İşlem bulunamadı.');
    return change(id, (s0, now, last) => {
      if (s0.b?.includes(b.id)) return { state: s0, out: { dup: true, events: [] } }; // yeniden gönderilen paket
      // Oyuncunun saati yalnızca son kayıttan sonrası ve en çok 30 saniye öncesi için kabul edilir;
      // sonucu sunucuda belirlenen eylemler hep sunucu saatiyle işlenir.
      let s = s0, t = Math.min(now, Math.max(last, now - 30e3)), done = 0, fail: string | undefined; const events: any[] = [];
      for (const x of b.list) {
        const quick = INSTANT.has(x?.a?.type); t = quick ? Math.min(now, Math.max(t, Number(x.t) || now)) : now;
        try { const r = act(s, x?.a, t); s = r.state; done++; if (!quick) events.push(...r.events); } catch (e) { if (!(e instanceof GameError)) throw e; fail = e.message; break; }
      }
      return { state: { ...s, b: [...(s.b ?? []).slice(-4), b.id] }, out: { events, done, fail } };
    });
  },
  async trades(id) {
    const q = 'id,give,want_k,want_r,status,got,to_player,owner_p:players!trades_owner_fkey(name),to_p:players!trades_to_player_fkey(name)';
    const [open, mine] = await Promise.all([
      db.from('trades').select(q).eq('status', 'open').neq('owner', id).or(`to_player.is.null,to_player.eq.${id}`).order('created_at', { ascending: false }).limit(60),
      db.from('trades').select(q).eq('owner', id).in('status', ['open', 'done']).order('created_at', { ascending: false }),
    ]);
    const f = (x: any) => ({ id: x.id, give: x.give, want_k: x.want_k, want_r: x.want_r, status: x.status, got: x.got, owner_name: x.owner_p?.name, to_name: x.to_p?.name, to_me: x.to_player === id });
    return { open: (ok(open) as any[]).map(f).sort((a, b) => +b.to_me - +a.to_me), mine: (ok(mine) as any[]).map(f) };
  },
  async tradeCreate(id, b) {
    if (!Object.hasOwn(IDOLS, String(b.k)) || ![0, 1, 2, 3].includes(b.r)) no('İstediğin kartı seç.');
    const to = b.to ? (await byName(b.to)).id : null; if (to === id) no('Kendine teklif gönderemezsin.');
    return change(id, (s0, now) => { const s = copy(s0); if (levelOf(s.xp) < 3) no('Oyuncularla takas 3. seviyede açılır.'); const give = takeIdol(s, b.u, now); return { state: s, op: { op: 'create', give, k: b.k, r: b.r, to } }; });
  },
  async tradeAccept(id, b) {
    const t: any = ok(await db.from('trades').select('*').eq('id', uuid(b.id)).eq('status', 'open').maybeSingle()) ?? no('Bu teklif artık yok.');
    return change(id, (s0, now) => {
      const s = copy(s0); if (levelOf(s.xp) < 3) no('Oyuncularla takas 3. seviyede açılır.');
      const x = s.idols.filter((i: any) => i.k === t.want_k && i.r === t.want_r && !s.tour?.ids.includes(i.u) && !s.studio?.ids.includes(i.u)).sort((a: any, c: any) => a.l - c.l)[0] ?? no('İstenen kart sende yok.');
      const got = takeIdol(s, x.u, now), idol = giveIdol(s, t.give, now); countTrade(s);
      return { state: s, op: { op: 'accept', id: t.id, got }, out: { idol } };
    });
  },
  async tradeCancel(id, b) {
    const t: any = ok(await db.from('trades').select('*').eq('id', uuid(b.id)).eq('owner', id).eq('status', 'open').maybeSingle()) ?? no('Bu teklif artık yok.');
    return change(id, (s0, now) => { const s = copy(s0); giveIdol(s, t.give, now); return { state: s, op: { op: 'cancel', id: t.id } }; });
  },
  async tradeClaim(id, b) {
    const t: any = ok(await db.from('trades').select('*').eq('id', uuid(b.id)).eq('owner', id).eq('status', 'done').maybeSingle()) ?? no('Bu teklif artık yok.');
    return change(id, (s0, now) => { const s = copy(s0), idol = giveIdol(s, t.got, now); countTrade(s); return { state: s, op: { op: 'claim', id: t.id }, out: { idol } }; });
  },
  async friends(id) { const x: any[] = ok(await db.from('friends').select('p:players!friends_friend_fkey(name,level,cards,sets,likes)').eq('player', id).limit(100)) as any; return { friends: x.map((y) => y.p) }; },
  async friendAdd(id, b) {
    const f = await byName(b.name); if (f.id === id) no('Kendini ekleyemezsin.');
    const { count } = await db.from('friends').select('*', { count: 'exact', head: true }).eq('player', id); if ((count ?? 0) >= 100) no('Arkadaş listen dolu.');
    const { error } = await db.from('friends').upsert({ player: id, friend: f.id }); if (error) throw error; return {};
  },
  async visit(_id, b) { const p = await byName(b.name), s = p.state; return { name: p.name, town: { lots: s.lots, idols: s.idols, sets: s.sets, tour: s.tour, studio: s.studio, eggs: [] } }; },
  async like(id, b) { const p = await byName(b.name); if (p.id === id) no('Kendi kasabanı beğenemezsin.'); return change(id, (s0, now) => { const s = copy(s0); s.coins += 150; return { state: s, op: { op: 'like', to: p.id, day: dayOf(now) } }; }); },
  async board() { return { board: ok(await db.from('players').select('name,level,cards,sets,likes').order('cards', { ascending: false }).order('sets', { ascending: false }).order('level', { ascending: false }).limit(50)) }; },
  /* ---------- Kick yayınları ---------- */
  async live(id) {
    const [link, mine, gifts, on] = await Promise.all([
      db.from('kick_links').select('kick_name').eq('player', id).maybeSingle(), db.from('streams').select('slug').eq('owner', id).maybeSingle(),
      db.from('stream_rewards').select('id,label,r').eq('player', id).eq('claimed', false).order('id', { ascending: true }).limit(50),
      db.from('streams').select('slug').eq('on_air', true).order('seen_at', { ascending: false }).limit(12),
    ]);
    const l: any = ok(link), m: any = ok(mine), slugs = [...new Set([...(m ? [m.slug] : []), ...(ok(on) as any[]).map((x) => x.slug)])];
    const pub = async (p_slug: string) => ok(await db.rpc('stream_public', { p_slug }));
    const all: any[] = await Promise.all(slugs.map(pub));
    return { ready: kick.ready(), link: l?.kick_name ?? null, mine: m ? all[0] : null, streams: all.filter((x) => x?.on_air && x.slug !== m?.slug), gifts: ok(gifts) };
  },
  async kickLink(id) {
    if (!kick.ready()) no('Kick bağlantısı henüz açılmadı.');
    if (!ok(await db.from('players').select('id').eq('id', id).maybeSingle())) no('Önce oyuncu adını seç.', 'noname');
    const { error: e } = await db.rpc('kick_clean', {}); if (e) throw e;
    const a = await kick.authorize(), { error } = await db.from('kick_auth').insert({ state: a.state, player: id, verifier: a.verifier }); if (error) throw error;
    return { url: a.url };
  },
  async kickFinish(id, b) {
    if (typeof b.code !== 'string' || typeof b.state !== 'string' || b.code.length > 1000) no('Kick bağlantısı tamamlanamadı.');
    // Kaydı silerek okur: aynı bağlantı ikinci kez kullanılamaz.
    const a: any = ok(await db.from('kick_auth').delete().eq('state', b.state).eq('player', id).select('verifier,created_at').maybeSingle());
    if (!a || Date.now() - Date.parse(a.created_at) > 10 * 60e3) no('Kick bağlantısının süresi doldu. Yeniden dene.');
    let u; try { u = await kick.whoIs(b.code, a.verifier); } catch (e) { console.error(e); no('Kick hesabın doğrulanamadı. Yeniden dene.'); }
    const { error } = await db.from('kick_links').insert({ player: id, kick_id: u!.id, kick_name: u!.name });
    if (error) no(error.message.includes('kick_id') ? 'Bu Kick hesabı başka bir oyuncuya bağlı.' : 'Zaten bağlı bir Kick hesabın var.');
    return { link: u!.name };
  },
  async kickUnlink(id) {
    await R.streamOff(id, {}); const { error } = await db.from('kick_links').delete().eq('player', id); if (error) throw error; return {};
  },
  async streamOn(id) {
    const l: any = ok(await db.from('kick_links').select('kick_id,kick_name').eq('player', id).maybeSingle()) ?? no('Önce Kick hesabını bağla.');
    try {
      const c = await kick.channel(l.kick_id); if (!c) no('Kick kanalın bulunamadı.'); if (!c!.live) no('Kanalın şu an yayında görünmüyor. Kick yayınını başlatıp tekrar dene.');
      const row = { owner: id, kick_id: l.kick_id, slug: c!.slug, name: l.kick_name, on_air: true, seen_at: new Date().toISOString() };
      const { error } = await db.from('streams').upsert(row, { onConflict: 'owner' }); if (error) throw error;
      await kick.subscribe(l.kick_id);
    } catch (e) { if (e instanceof GameError) throw e; console.error(e); await db.from('streams').update({ on_air: false }).eq('owner', id); no('Kick yayınına bağlanılamadı. Biraz sonra tekrar dene.'); }
    return {};
  },
  async streamOff(id) {
    const s: any = ok(await db.from('streams').select('kick_id').eq('owner', id).maybeSingle()); if (!s) return {};
    const { error } = await db.from('streams').update({ on_air: false }).eq('owner', id); if (error) throw error;
    if (kick.ready()) try { await kick.unsubscribe(s.kick_id); } catch (e) { console.error(e); }
    return {};
  },
  async streamEvent(id, b) {
    const s: any = ok(await db.from('streams').select('kick_id,on_air').eq('owner', id).maybeSingle()); if (!s?.on_air) no('Önce yayınını oyuna bağla.');
    const e: any = { id: crypto.randomUUID(), kind: b.kind }, name = (k: string) => `${IDOLS[k].name} (${GROUP[IDOLS[k].group].name})`; let sec = 60;
    if (b.kind === 'dalga') { if (![5, 10, 25, 50, 100].includes(b.goal)) no('Bir hedef seç.'); Object.assign(e, { title: 'Lightstick Dalgası', goal: b.goal }); sec = 120; }
    else if (b.kind === 'yumurta') e.title = 'Yumurta Yağmuru';
    else if (b.kind === 'quiz') {
      const q = question(null, Math.random), g = q.kind === 'group';
      Object.assign(e, { title: 'Sohbet Quizi', q: g ? `${IDOLS[q.k].name} hangi grupta?` : `Hangisi ${GROUP[q.g].name} üyesi değil?`, opts: q.opts.map((o: string) => (g ? GROUP[o].name : IDOLS[o].name)), ...(g ? { k: q.k } : {}), ans: q.ans + 1 });
    } else if (b.kind === 'oylama') {
      if (![b.x, b.y].every((k) => typeof k === 'string' && Object.hasOwn(IDOLS, k)) || b.x === b.y) no('İki farklı idol seç.');
      Object.assign(e, { title: 'Bias Oylaması', ids: [b.x, b.y], opts: [name(b.x), name(b.y)] }); sec = 90;
    } else no('Etkinlik bulunamadı.');
    try { const c = await kick.channel(s.kick_id); if (!c?.live) { await R.streamOff(id, {}); no('Yayının bittiği için bağlantı kapatıldı.'); } } catch (x) { if (x instanceof GameError) throw x; console.error(x); no('Kick yayınına ulaşılamadı. Tekrar dene.'); }
    e.end = Date.now() + sec * 1000;
    const r = ok(await db.rpc('stream_start', { p_owner: id, p_ev: e }));
    if (r !== 'OK') no(({ OFF: 'Önce yayınını oyuna bağla.', BUSY: 'Devam eden bir etkinlik var.', WAIT: 'İki etkinlik arasında 3 dakika olmalı.' } as Record<string, string>)[r as string]);
    return {};
  },
  async gift(id, b) {
    if (!Number.isSafeInteger(b.id)) no('Ödül bulunamadı.');
    const g: any = ok(await db.from('stream_rewards').select('id,label,r').eq('id', b.id).eq('player', id).eq('claimed', false).maybeSingle()) ?? no('Bu ödülü zaten aldın.');
    return change(id, (s0, now) => { const s = copy(s0); streamGift(s, g.r, now); return { state: s, op: { op: 'gift', id: g.id }, out: { r: g.r, label: g.label } }; });
  },
  async deleteAccount(id) { await R.streamOff(id, {}); const { error } = await db.auth.admin.deleteUser(id); if (error) throw error; return {}; },
};

// Kick'ten gelen imzalı olaylar
async function hook(req: Request) {
  const raw = await req.text(); if (raw.length > 200000 || !kick.ready()) return new Response('', { status: 400 });
  if (!(await kick.signed(req.headers, raw))) return new Response('', { status: 401 });
  const t = req.headers.get('Kick-Event-Type') ?? '', b = JSON.parse(raw), ch = b.broadcaster?.user_id; if (!Number.isSafeInteger(ch)) return new Response('ok');
  if (t === 'livestream.status.updated') { if (b.is_live === false) { const s: any = ok(await db.from('streams').select('owner').eq('kick_id', ch).maybeSingle()); if (s) await R.streamOff(s.owner, {}); } return new Response('ok'); }
  const kind = t === 'chat.message.sent' ? 'chat' : t === 'channel.followed' ? 'follow' : t.startsWith('channel.subscription.') ? 'sub' : null; if (!kind) return new Response('ok');
  const user = kind === 'chat' ? b.sender?.user_id : 0;
  const { error } = await db.rpc('kick_ingest', { p_msg: req.headers.get('Kick-Event-Message-Id'), p_type: kind, p_channel: ch, p_user: Number.isSafeInteger(user) ? user : 0, p_cmd: kind === 'chat' ? kick.command(b.content) : null, p_n: Array.isArray(b.giftees) ? b.giftees.length : 1 });
  if (error) throw error; return new Response('ok');
}

Deno.serve(async (req) => {
  const send = (o: unknown, status = 200) => new Response(JSON.stringify({ ...(o as object), now: Date.now() }), { status, headers: H });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  try {
    if (req.headers.has('Kick-Event-Type')) return await hook(req);
    if (req.method === 'GET') { // yayın katmanı (OBS) için herkese açık durum
      const k = new URL(req.url).searchParams.get('yayin') ?? ''; if (!/^[\w-]{1,40}$/.test(k)) return send({ error: 'Yayın bulunamadı.' }, 404);
      const s = ok(await db.rpc('stream_public', { p_slug: k.toLowerCase() })); return s ? send({ stream: s }) : send({ error: 'Yayın bulunamadı.' }, 404);
    }
    const jwt = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
    const { data: { user } } = await db.auth.getUser(jwt);
    if (!user) return send({ error: 'Oturumun kapanmış. Yeniden giriş yap.', code: 'auth' }, 401);
    const raw = await req.text(); if (raw.length > 8000) return send({ error: 'İstek çok büyük.' }, 413);
    const b = JSON.parse(raw); if (!b || !Object.hasOwn(R, b.type)) return send({ error: 'Bilinmeyen işlem.' }, 400);
    return send(await R[b.type](user.id, b));
  } catch (e) {
    if (e instanceof GameError) return send({ error: e.message, code: (e as { code?: string }).code }, 400);
    console.error(e); return send({ error: 'Sunucuda bir sorun oluştu. Tekrar dene.' }, 500);
  }
});
