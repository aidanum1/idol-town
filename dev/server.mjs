// Yerel deneme sunucusu: gerçek SQL şemasını ve gerçek "game" işlevini bellek içi Postgres'te çalıştırır.
// Yalnızca geliştirme içindir. Veriler kapanınca silinir.  Kullanım: npm run local -> http://localhost:4174
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { randomUUID, generateKeyPairSync, sign } from 'node:crypto'; import { pathToFileURL, fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild'; import { PGlite } from '@electric-sql/pglite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function start(port = 4174) {
  const pg = new PGlite(); await pg.exec('create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); grant usage on schema public to anon, authenticated, service_role;');
  for (const f of fs.readdirSync(path.join(ROOT, 'supabase/migrations')).sort()) await pg.exec(fs.readFileSync(path.join(ROOT, 'supabase/migrations', f), 'utf8'));
  const users = new Map(), tokens = new Map();
  class Q { // PostgREST'in bu projede kullanılan küçük kısmı
    constructor(t) { this.t = t; this.w = []; this.a = []; this.o = []; this.op = 'select'; this.q = '*'; }
    p(v) { this.a.push(v !== null && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v); return '$' + this.a.length; }
    select(q, o) { this.q = q; this.opt = o; return this; } insert(r) { this.op = 'insert'; this.r = r; return this; } upsert(r, o) { this.op = 'upsert'; this.r = r; this.c = o?.onConflict; return this; } update(r) { this.op = 'update'; this.r = r; return this; } delete() { this.op = 'delete'; return this; }
    eq(c, v) { this.w.push(`t.${c} = ${this.p(v)}`); return this; } neq(c, v) { this.w.push(`t.${c} <> ${this.p(v)}`); return this; } in(c, v) { this.w.push(`t.${c} = any(${this.p(v)})`); return this; }
    or(s) { this.w.push('(' + s.split(',').map((x) => { const [c, o, v] = x.split('.'); return o === 'is' ? `t.${c} is null` : `t.${c} = ${this.p(v)}`; }).join(' or ') + ')'); return this; }
    order(c, o) { this.o.push(`t.${c} ${o?.ascending === false ? 'desc' : 'asc'}`); return this; } limit(n) { this.n = n; return this; } maybeSingle() { this.one = true; return this; }
    async run() {
      if (this.op === 'update' || this.op === 'delete') {
        const set = this.op === 'update' ? Object.keys(this.r).map((x) => `${x} = ${this.p(this.r[x])}`) : 0, W = ' where ' + this.w.join(' and ');
        const { rows } = await pg.query(`${set ? `update public.${this.t} t set ${set}` : `delete from public.${this.t} t`}${W}${this.q !== '*' ? ' returning ' + this.q : ''}`, this.a); return { data: this.one ? rows[0] ?? null : rows };
      }
      if (this.op !== 'select') { const k = Object.keys(this.r); await pg.query(`insert into public.${this.t}(${k}) values (${k.map((x) => this.p(this.r[x]))}) ${this.op !== 'upsert' ? '' : this.c ? `on conflict (${this.c}) do update set ${k.map((x) => `${x} = excluded.${x}`)}` : 'on conflict do nothing'}`, this.a); return { data: null }; }
      const W = this.w.length ? ' where ' + this.w.join(' and ') : '';
      if (this.opt?.head) return { data: null, count: Number((await pg.query(`select count(*) n from public.${this.t} t${W}`, this.a)).rows[0].n) };
      const cols = this.q.match(/[^,(]+(\([^)]*\))?/g).map((c) => { const m = c.match(/^(\w+):(\w+)!(\w+)\((.*)\)$/); if (!m) return 't.' + c; const fk = m[3].replace(this.t + '_', '').replace('_fkey', ''); return `(select json_build_object(${m[4].split(',').map((x) => `'${x}', e.${x}`)}) from public.${m[2]} e where e.id = t.${fk}) as ${m[1]}`; });
      const { rows } = await pg.query(`select ${cols} from public.${this.t} t${W}${this.o.length ? ' order by ' + this.o : ''}${this.n ? ' limit ' + this.n : ''}`, this.a);
      return { data: this.one ? rows[0] ?? null : rows };
    }
    then(a, b) { return this.run().catch((e) => ({ data: null, error: { message: e.message } })).then((r) => ({ error: null, ...r })).then(a, b); }
  }
  globalThis.__db = { from: (t) => new Q(t), async rpc(f, a) { const k = Object.keys(a); try { const r = await pg.query(`select public.${f}(${k.map((x, i) => `${x} => $${i + 1}`)}) v`, k.map((x) => (a[x] && typeof a[x] === 'object' ? JSON.stringify(a[x]) : a[x]))); return { data: r.rows[0].v, error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } },
    auth: { getUser: async (t) => ({ data: { user: tokens.get(t) ?? null } }), admin: { async deleteUser(id) { await pg.query('delete from auth.users where id = $1', [id]); for (const [k, u] of users) if (u.id === id) users.delete(k); for (const [k, u] of tokens) if (u.id === id) tokens.delete(k); return { error: null }; } } } };
  // Sahte Kick: hesap bağlama, kanal durumu, abonelik ve imzalı olaylar
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), kick = { next: 1001, live: true, subs: [], names: {} };
  const ENV = { SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'x', KICK_CLIENT_ID: 'yerel', KICK_CLIENT_SECRET: 'yerel', KICK_ID_URL: `http://localhost:${port}/kick`, KICK_API_URL: `http://localhost:${port}/kick`, SITE_URL: `http://localhost:${port}/` };
  kick.send = async (type, body, o = {}) => { const raw = JSON.stringify(body), id = o.id ?? randomUUID(), at = o.at ?? new Date().toISOString(); return (await fetch(`http://localhost:${port}/functions/v1/game`, { method: 'POST', body: raw, headers: { 'Kick-Event-Type': type, 'Kick-Event-Message-Id': id, 'Kick-Event-Message-Timestamp': at, 'Kick-Event-Signature': o.sig ?? sign('sha256', Buffer.from(`${id}.${at}.${raw}`), privateKey).toString('base64') } })).status; };
  kick.chat = (ch, user, content, o) => kick.send('chat.message.sent', { broadcaster: { user_id: ch }, sender: { user_id: user }, content }, o);
  let handler; globalThis.Deno = { env: { get: (k) => ENV[k] }, serve: (h) => { handler = h; } };
  const dir = path.join(ROOT, 'supabase/functions/game'), url = (f) => JSON.stringify(pathToFileURL(path.join(dir, f)).href);
  const src = transformSync(fs.readFileSync(path.join(dir, 'index.ts'), 'utf8'), { loader: 'ts' }).code.replace(/import \{ createClient \}.*\n/, 'const createClient = () => globalThis.__db;\n').replace('"./engine.js"', url('engine.js')).replace('"./data.js"', url('data.js')).replace('"./kick.ts"', '"./kick.mjs"');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'idol-')), 'game.mjs'); fs.writeFileSync(tmp, src); fs.writeFileSync(path.join(path.dirname(tmp), 'kick.mjs'), transformSync(fs.readFileSync(path.join(dir, 'kick.ts'), 'utf8'), { loader: 'ts' }).code); await import(pathToFileURL(tmp).href);
  const base = `http://localhost:${port}`, types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
  const srv = http.createServer(async (q, s) => {
    const u = new URL(q.url, base), body = await new Promise((r) => { let b = ''; q.on('data', (c) => (b += c)).on('end', () => r(b)); });
    const j = (o, c = 200) => { s.writeHead(c, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); }, tok = (q.headers.authorization ?? '').replace('Bearer ', '');
    try {
      if (u.pathname.startsWith('/auth/v1/')) {
        const p = u.pathname.slice(9), b = body ? JSON.parse(body) : {}, give = (x) => { const t = [{ alg: 'none' }, { sub: x.id, exp: Math.floor(Date.now() / 1e3) + 3600, n: randomUUID() }].map((y) => Buffer.from(JSON.stringify(y)).toString('base64url')).join('.') + '.x', user = { id: x.id, email: x.email, aud: 'authenticated' }; tokens.set(t, user); return j({ access_token: t, token_type: 'bearer', expires_in: 3600, refresh_token: randomUUID(), user }); };
        if (p === 'signup') { if (users.has(b.email)) return j({ msg: 'User already registered' }, 422); const x = { id: randomUUID(), ...b }; users.set(b.email, x); await pg.query('insert into auth.users values ($1)', [x.id]); return give(x); }
        if (p === 'token') { const x = users.get(b.email); return x && x.password === b.password ? give(x) : j({ msg: 'Invalid login credentials' }, 400); }
        if (p === 'logout') { tokens.delete(tok); s.writeHead(204); return s.end(); }
        return tokens.has(tok) ? j(tokens.get(tok)) : j({ msg: 'yok' }, 401);
      }
      if (u.pathname.startsWith('/kick/')) {
        const p = u.pathname.slice(5), id = +(tok.replace('k', '')) || 0;
        if (p === '/oauth/authorize') { const x = u.searchParams, r = new URL(x.get('redirect_uri')); r.searchParams.set('code', 'k' + kick.next++); r.searchParams.set('state', x.get('state')); s.writeHead(302, { Location: r.href }); return s.end(); }
        if (p === '/oauth/token') { const x = new URLSearchParams(body); return j({ access_token: x.get('code') ?? 'app', expires_in: 3600 }); }
        if (p === '/public/v1/users') return j({ data: [{ user_id: id, name: kick.names[id] ?? 'izleyici' + id }] });
        if (p === '/public/v1/channels') { const c = +u.searchParams.get('broadcaster_user_id'); return j({ data: [{ broadcaster_user_id: c, slug: 'kanal' + c, stream: { is_live: kick.live } }] }); }
        if (p === '/public/v1/public-key') return j({ data: { public_key: publicKey.export({ type: 'spki', format: 'pem' }) } });
        if (p === '/public/v1/events/subscriptions') { if (q.method === 'GET') return j({ data: kick.subs.filter((x) => x.b === +u.searchParams.get('broadcaster_user_id')) }); if (q.method === 'DELETE') { const d = u.searchParams.getAll('id'); kick.subs = kick.subs.filter((x) => !d.includes(x.id)); s.writeHead(204); return s.end(); } const b = JSON.parse(body); return j({ data: b.events.map((e) => { const x = { id: randomUUID(), b: b.broadcaster_user_id, name: e.name }; kick.subs.push(x); return { name: e.name, version: 1, subscription_id: x.id }; }) }); }
        if (p === '/dene') { const b = JSON.parse(body); return j({ status: await kick.send(b.type, b.body) }); } // tarayıcıdan deneme olayı
      }
      if (u.pathname === '/functions/v1/game') { const r = await handler(new Request(u.href, { method: q.method, headers: q.headers, body: q.method === 'POST' ? body : undefined })); s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(await r.text()); }
      if (u.pathname === '/js/config.js') { s.writeHead(200, { 'Content-Type': 'text/javascript' }); return s.end(`export const SUPABASE_URL='${base}';export const SUPABASE_KEY='yerel';`); }
      const f = path.join(ROOT, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)); if (!/^(index\.html|yayin\.html|style\.css|js[\\/][\w-]+\.js)$/.test(path.relative(ROOT, f)) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': types[path.extname(f)] }); s.end(fs.readFileSync(f));
    } catch (e) { console.error(e); j({ error: 'yerel hata' }, 500); }
  });
  await new Promise((r) => srv.listen(port, '127.0.0.1', r));
  return { base, pg, kick, close: async () => { srv.close(); srv.closeAllConnections(); await pg.close(); } };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) { const { base } = await start(); console.log(base); }
