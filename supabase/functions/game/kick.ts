// Kick'in resmi API'si: hesap bağlama, yayın olaylarına abonelik ve imza denetimi.
const env = (k: string, d = '') => Deno.env.get(k) || d;
const ID = env('KICK_ID_URL', 'https://id.kick.com'), API = env('KICK_API_URL', 'https://api.kick.com') + '/public/v1';
export const SITE = env('SITE_URL', 'https://aidanum1.github.io/idol-town/');
export const ready = () => !!(env('KICK_CLIENT_ID') && env('KICK_CLIENT_SECRET'));
const EVENTS = ['chat.message.sent', 'channel.followed', 'channel.subscription.new', 'channel.subscription.renewal', 'channel.subscription.gifts', 'livestream.status.updated'];

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const b64url = (b: Uint8Array) => b64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = (n: number) => b64url(crypto.getRandomValues(new Uint8Array(n)));

async function api(path: string, token: string, init: RequestInit = {}) {
  const r = await fetch(API + path, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Kick ${path.split('?')[0]} ${r.status}`);
  return r.status === 204 ? null : (await r.json()).data;
}
async function token(body: Record<string, string>) {
  const r = await fetch(ID + '/oauth/token', { method: 'POST', body: new URLSearchParams({ client_id: env('KICK_CLIENT_ID'), client_secret: env('KICK_CLIENT_SECRET'), ...body }), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Kick token ${r.status}`);
  return await r.json();
}
let app: { t: string; end: number } | null = null;
async function appToken() {
  if (!app || app.end < Date.now()) { const x = await token({ grant_type: 'client_credentials' }); app = { t: x.access_token, end: Date.now() + (Number(x.expires_in) || 600) * 1000 - 60e3 }; }
  return app.t;
}

/** Kick izin sayfasının adresi. Yalnızca kullanıcı adını okuma izni istenir. */
export async function authorize() {
  const state = rand(24), verifier = rand(48), hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const q = new URLSearchParams({ response_type: 'code', client_id: env('KICK_CLIENT_ID'), redirect_uri: SITE, scope: 'user:read', code_challenge: b64url(hash), code_challenge_method: 'S256', state });
  return { state, verifier, url: `${ID}/oauth/authorize?${q}` };
}
/** İzin kodunu kullanıcı bilgisine çevirir. Jeton burada kullanılır ve atılır. */
export async function whoIs(code: string, verifier: string): Promise<{ id: number; name: string }> {
  const t = await token({ grant_type: 'authorization_code', redirect_uri: SITE, code, code_verifier: verifier });
  const [u] = await api('/users', t.access_token);
  if (!Number.isSafeInteger(u?.user_id)) throw new Error('Kick kullanıcısı okunamadı');
  return { id: u.user_id, name: String(u.name).slice(0, 40) };
}
export async function channel(id: number): Promise<{ slug: string; live: boolean } | null> {
  const [c] = (await api(`/channels?broadcaster_user_id=${id}`, await appToken())) ?? [];
  return c?.slug ? { slug: String(c.slug).toLowerCase(), live: !!c.stream?.is_live } : null;
}
export async function unsubscribe(id: number) {
  const t = await appToken(), xs = (await api(`/events/subscriptions?broadcaster_user_id=${id}`, t)) ?? [];
  if (xs.length) await api('/events/subscriptions?' + xs.map((x: { id: string }) => 'id=' + encodeURIComponent(x.id)).join('&'), t, { method: 'DELETE' });
}
export async function subscribe(id: number) {
  await unsubscribe(id);
  const xs = await api('/events/subscriptions', await appToken(), { method: 'POST', body: JSON.stringify({ broadcaster_user_id: id, method: 'webhook', events: EVENTS.map((name) => ({ name, version: 1 })) }) });
  const bad = (xs ?? []).filter((x: { error?: string }) => x.error);
  if (bad.some((x: { name: string }) => x.name === 'chat.message.sent')) throw new Error('Kick aboneliği: ' + bad[0].error);
}

let key: { k: CryptoKey; at: number } | null = null;
async function publicKey(fresh = false) {
  if (!key || Date.now() - key.at > (fresh ? 60e3 : 3600e3)) {
    const r = await fetch(API + '/public-key', { signal: AbortSignal.timeout(8000) }), pem = (await r.json()).data.public_key as string;
    const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
    key = { k: await crypto.subtle.importKey('spki', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']), at: Date.now() };
  }
  return key.k;
}
export async function signed(h: Headers, raw: string) {
  const id = h.get('Kick-Event-Message-Id'), at = h.get('Kick-Event-Message-Timestamp'), sig = h.get('Kick-Event-Signature');
  if (!id || !at || !sig || !(Math.abs(Date.now() - Date.parse(at)) < 15 * 60e3)) return false;
  let s: Uint8Array; try { s = Uint8Array.from(atob(sig), (c) => c.charCodeAt(0)); } catch { return false; }
  const data = new TextEncoder().encode(`${id}.${at}.${raw}`), ok = async (f: boolean) => crypto.subtle.verify('RSASSA-PKCS1-v1_5', await publicKey(f), s as BufferSource, data);
  return (await ok(false)) || (await ok(true)); // anahtar değiştiyse bir kez yenile
}
/** Sohbet mesajını komuta çevirir: !ışık, !yumurta ya da 1-4. */
export function command(text: unknown) {
  const m = String(text ?? '').trim().slice(0, 60).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's');
  return /^!?([1-4])$/.exec(m)?.[1] ?? /^!(isik|yumurta)(\s|$)/.exec(m)?.[1] ?? null;
}
