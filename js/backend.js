// Kayıt katmanı: misafir kaydı tarayıcıda, hesaplı kayıt Supabase'de tutulur.
import { act, newState, sumOf, INSTANT, GameError } from './engine.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const online = !!(SUPABASE_URL && SUPABASE_KEY);
const LS = 'it.guest';
let sb, offset = 0, queue = Promise.resolve(), pend = [], timer = 0, tok = null;
const WAIT = 45e3; // sonucu belli işlemler en çok bu kadar bekletilip tek istekte gönderilir
/** Arka planda gelen durum ve hatalar için: main.js doldurur. */
export const hooks = { paint() {}, fail() {} };
export const game = { mode: null, name: '', state: null, id: null };
export const now = () => Date.now() + offset;

const client = async () => (sb ??= (await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/+esm')).createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { detectSessionInUrl: false } }));
const trAuth = (e) => {
  const m = e.message || '';
  if (/already registered|already been registered/i.test(m)) return 'Bu e-posta zaten kayıtlı. Giriş yapmayı dene.';
  if (/invalid login/i.test(m)) return 'E-posta ya da şifre yanlış.';
  if (/password/i.test(m)) return 'Şifre en az 8 karakter olmalı.';
  if (/rate limit|too many/i.test(m)) return 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.';
  if (/invalid.*email|email.*invalid/i.test(m)) return 'Bu e-posta adresi geçerli görünmüyor.';
  if (/not confirmed/i.test(m)) return 'Önce e-postana gelen bağlantıyla hesabını onayla.';
  return 'Bağlantı kurulamadı. Biraz sonra tekrar dene.';
};

async function token() {
  if (!tok || tok.end < Date.now() + 60e3) { const { data: { session } } = await (await client()).auth.getSession(); tok = session && { t: session.access_token, end: (session.expires_at ?? 0) * 1000 }; }
  if (!tok) throw new GameError('Oturumun kapanmış. Yeniden giriş yap.');
  return tok.t;
}
export async function call(body) {
  const t = await token(); let res, out;
  try {
    // keepalive: sekme kapanırken de istek tamamlansın
    res = await fetch(`${SUPABASE_URL}/functions/v1/game`, { method: 'POST', keepalive: body.type === 'batch', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${t}` }, body: JSON.stringify(body) });
    out = await res.json();
  } catch { const e = new GameError('Sunucuya ulaşılamadı. Bağlantını kontrol et.'); e.net = true; throw e; }
  if (out.now) offset = out.now - Date.now();
  if (!res.ok) { if (res.status === 401) tok = null; const e = new GameError(out.error || 'Beklenmeyen bir hata oldu.'); e.code = out.code; throw e; }
  return out;
}
const adopt = (o) => { game.state = o.state; if (o.name) game.name = o.name; if (o.id) game.id = o.id; };

export async function boot() {
  if (online) {
    try {
      const { data: { session } } = await (await client()).auth.getSession();
      if (session) { game.mode = 'cloud'; adopt(await call({ type: 'load' })); return true; }
    } catch (e) { game.mode = null; if (e.code === 'noname') return 'noname'; if (!localStorage.getItem(LS)) throw e; }
  }
  if (localStorage.getItem(LS)) { startGuest(); return true; }
  return false;
}
export function startGuest() {
  game.mode = 'guest'; game.name = 'Misafir';
  try { game.state = JSON.parse(localStorage.getItem(LS)); } catch { game.state = null; }
  game.state = act(game.state ?? newState(now()), { type: 'sync' }, now()).state;
  saveGuest();
}
const saveGuest = () => localStorage.setItem(LS, JSON.stringify(game.state));

export async function signUp(email, password, name) {
  const c = await client();
  const { data, error } = await c.auth.signUp({ email, password });
  if (error) throw new GameError(trAuth(error));
  if (!data.session) throw new GameError('Hesabın açıldı. E-postandaki bağlantıyı onaylayıp giriş yap.');
  await createPlayer(name);
}
export async function createPlayer(name) { adopt(await call({ type: 'create', name })); game.mode = 'cloud'; }
export async function signIn(email, password) {
  const { error } = await (await client()).auth.signInWithPassword({ email, password });
  if (error) throw new GameError(trAuth(error));
  adopt(await call({ type: 'load' })); game.mode = 'cloud';
}
export async function signOut() { await flush(); await (await client()).auth.signOut({ scope: 'local' }); location.reload(); }
export async function deleteAccount() { await flush(); await call({ type: 'deleteAccount' }); await signOut(); }

/** Sunucudaki durumu alır, henüz gönderilmemiş işlemleri üstüne yeniden uygular. */
function rebase(o) {
  adopt(o);
  for (const p of pend) if (!p.res) try { game.state = act(game.state, p.a, p.t).state; } catch { /* sunucu bildirir */ }
}
async function sendAll() {
  clearTimeout(timer); timer = 0;
  while (pend.length) {
    const cut = pend.findIndex((p) => p.res), list = pend.splice(0, Math.min(50, cut < 0 ? pend.length : cut + 1)), last = list.at(-1), id = crypto.randomUUID(), sum = !last.res && !pend.length ? sumOf(game.state) : undefined;
    let o, err;
    for (const ms of [0, 1500, 4000]) {
      if (ms) await new Promise((r) => setTimeout(r, ms));
      try { o = await call({ type: 'batch', id, sum, list: list.map(({ a, t }) => ({ a, t })) }); err = null; break; } catch (e) { err = e; if (!e.net) break; }
    }
    if (o) { if (!o.same) rebase(o); if (o.fail) err = new GameError(o.fail); else if (o.dup && last.res) err = new GameError('Bağlantı bir an koptu ama işlemin kaydedildi.'); }
    else try { rebase(await call({ type: 'load' })); } catch { /* bağlantı yok */ }
    hooks.paint();
    if (last.res) err ? last.rej(err) : last.res(o.events); else if (err) hooks.fail(err);
  }
}
/** Bekleyen işlemleri hemen gönderir. */
export const flush = () => { const job = queue.then(sendAll); queue = job.catch(() => {}); return job; };
globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden && pend.length) flush(); });

/** Bir oyun eylemi uygular. Olayları döndürür, hata olursa GameError fırlatır. */
export async function doAct(a, onChange) {
  const t = now();
  if (game.mode === 'guest') { const r = act(game.state, a, t); game.state = r.state; saveGuest(); onChange(); return r.events; }
  if (INSTANT.has(a.type)) {
    const r = act(game.state, a, t); // kural hatası varsa sunucuya hiç gitme
    game.state = r.state; pend.push({ a, t }); onChange();
    if (pend.length >= 40) flush(); else timer ||= setTimeout(flush, WAIT);
    return r.events;
  }
  return new Promise((res, rej) => { pend.push({ a, t, res, rej }); flush(); });
}
/** Takas, arkadaş ve sıralama gibi sunucu işlemleri. */
export async function social(body, onChange) {
  if (pend.length) flush();
  const job = queue.then(() => call(body));
  queue = job.catch(() => {});
  const o = await job;
  if (o.state) { rebase(o); onChange?.(); }
  return o;
}
