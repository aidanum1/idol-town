// Kayıt katmanı: misafir kaydı tarayıcıda, hesaplı kayıt Supabase'de tutulur.
import { act, newState, INSTANT, GameError } from './engine.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const online = !!(SUPABASE_URL && SUPABASE_KEY);
const LS = 'it.guest';
let sb, offset = 0, queue = Promise.resolve(), waiting = 0;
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

export async function call(body) {
  const c = await client();
  const { data: { session } } = await c.auth.getSession();
  if (!session) throw new GameError('Oturumun kapanmış. Yeniden giriş yap.');
  let res, out;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/game`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(body) });
    out = await res.json();
  } catch { throw new GameError('Sunucuya ulaşılamadı. Bağlantını kontrol et.'); }
  if (out.now) offset = out.now - Date.now();
  if (!res.ok) { const e = new GameError(out.error || 'Beklenmeyen bir hata oldu.'); e.code = out.code; throw e; }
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
export async function signOut() { await (await client()).auth.signOut({ scope: 'local' }); location.reload(); }
export async function deleteAccount() { await call({ type: 'deleteAccount' }); await signOut(); }

/** Bir oyun eylemi uygular. Olayları döndürür, hata olursa GameError fırlatır. */
export async function doAct(a, onChange) {
  if (game.mode === 'guest') {
    const r = act(game.state, a, now());
    game.state = r.state; saveGuest(); onChange(); return r.events;
  }
  let instant = false, early = [];
  if (INSTANT.has(a.type)) {
    const r = act(game.state, a, now()); // kural hatası varsa sunucuya hiç gitme
    game.state = r.state; early = r.events; instant = true; onChange();
  }
  waiting++;
  const job = queue.then(() => call({ type: 'act', a }));
  queue = job.catch(() => {});
  try {
    const o = await job; waiting--;
    if (!waiting) { adopt(o); onChange(); }
    return instant ? early : o.events;
  } catch (e) {
    waiting--;
    if (!waiting) { try { adopt(await call({ type: 'load' })); onChange(); } catch { /* bağlantı yok */ } }
    throw e;
  }
}
/** Takas, arkadaş ve sıralama gibi sunucu işlemleri. */
export async function social(body, onChange) {
  const job = queue.then(() => call(body));
  queue = job.catch(() => {});
  const o = await job;
  if (o.state) { adopt(o); onChange?.(); }
  return o;
}
