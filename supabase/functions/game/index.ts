// Idol Town sunucusu: kuralları tarayıcıyla aynı motorla çalıştırır, sonucu veritabanına yazar.
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import { act, newState, takeIdol, giveIdol, countTrade, summary, levelOf, dayOf, sumOf, INSTANT, GameError } from './engine.js';
import { IDOLS } from './data.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Max-Age': '86400', 'Content-Type': 'application/json' };
const NAME = /^[A-Za-z0-9_ÇĞİÖŞÜçğıöşü]{3,16}$/;
const no = (m: string, code?: string): never => { const e = new GameError(m) as Error & { code?: string }; e.code = code; throw e; };
const uuid = (x: unknown) => (typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x) ? x : no('İşlem bulunamadı.')) as string;
const ok = <T>(r: { data: T; error: unknown }): T => { if (r.error) throw r.error; return r.data; };
const CODES: Record<string, string> = { TRADE_LIMIT: 'En fazla 6 bekleyen teklifin olabilir.', TRADE_GONE: 'Bu teklif artık yok.', LIKE_LIMIT: 'Bugün 10 kasaba beğendin. Yarın devam edebilirsin.', likes_pkey: 'Bu kasabayı bugün zaten beğendin.' };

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
    if (data) return r.same ? { ...r.out, same: true } : { ...r.out, state: s, name: p.name, id };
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
      // Oyuncunun saati yalnızca son kayıttan sonrası ve en çok 90 saniye öncesi için kabul edilir;
      // sonucu sunucuda belirlenen eylemler hep sunucu saatiyle işlenir.
      let s = s0, t = Math.min(now, Math.max(last, now - 90e3)), done = 0, fail: string | undefined; const events: any[] = [];
      for (const x of b.list) {
        const quick = INSTANT.has(x?.a?.type); t = quick ? Math.min(now, Math.max(t, Number(x.t) || now)) : now;
        try { const r = act(s, x?.a, t); s = r.state; done++; if (!quick) events.push(...r.events); } catch (e) { if (!(e instanceof GameError)) throw e; fail = e.message; break; }
      }
      // İstemci aynı sonuca vardıysa kayıt geri gönderilmez: ücretsiz planın veri kotası korunur.
      return { state: { ...s, b: [...(s.b ?? []).slice(-4), b.id] }, same: !fail && b.sum === sumOf(s), out: { events, done, fail } };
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
  async visit(_id, b) { const p = await byName(b.name), s = p.state; return { name: p.name, town: { lots: s.lots, idols: s.idols, sets: s.sets, tour: s.tour, studio: s.studio, decor: s.decor, eggs: [] } }; },
  async like(id, b) { const p = await byName(b.name); if (p.id === id) no('Kendi kasabanı beğenemezsin.'); return change(id, (s0, now) => { const s = copy(s0); s.coins += 150; return { state: s, op: { op: 'like', to: p.id, day: dayOf(now) } }; }); },
  async board() { return { board: ok(await db.from('players').select('name,level,cards,sets,likes').order('cards', { ascending: false }).order('sets', { ascending: false }).order('level', { ascending: false }).limit(50)) }; },
  async deleteAccount(id) { const { error } = await db.auth.admin.deleteUser(id); if (error) throw error; return {}; },
};

Deno.serve(async (req) => {
  const send = (o: unknown, status = 200) => new Response(JSON.stringify({ ...(o as object), now: Date.now() }), { status, headers: H });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  try {
    if (req.method !== 'POST') return send({ error: 'Bilinmeyen işlem.' }, 405);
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
