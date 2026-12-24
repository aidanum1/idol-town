-- Kick yayın bağlantısı. Kick jetonu saklanmaz; yalnızca doğrulanmış Kick kullanıcı numarası ve adı tutulur.
create table public.kick_links (player uuid primary key references public.players(id) on delete cascade, kick_id bigint not null unique, kick_name text not null, linked_at timestamptz not null default now());
create table public.kick_auth (state text primary key, player uuid not null references public.players(id) on delete cascade, verifier text not null, created_at timestamptz not null default now());
create index kick_auth_player on public.kick_auth (player);
create table public.streams (
  owner uuid primary key references public.kick_links(player) on delete cascade, kick_id bigint not null unique, slug text not null unique, name text not null,
  on_air boolean not null default false, hype integer not null default 0, lv integer not null default 0, day integer not null default 0,
  ev jsonb, ev_at timestamptz, seen_at timestamptz not null default now()
);
create table public.stream_viewers (owner uuid references public.streams(owner) on delete cascade, player uuid references public.players(id) on delete cascade, last_at timestamptz not null default now(), hype_at timestamptz not null default now(), primary key (owner, player));
create index stream_viewers_player on public.stream_viewers (player);
create table public.stream_joins (ev uuid, owner uuid not null references public.streams(owner) on delete cascade, kick_id bigint, pick smallint not null default 0, primary key (ev, kick_id));
create index stream_joins_owner on public.stream_joins (owner);
create table public.stream_rewards (id bigint generated always as identity primary key, player uuid not null references public.players(id) on delete cascade, label text not null, r jsonb not null, day integer not null, claimed boolean not null default false, created_at timestamptz not null default now());
create index stream_rewards_player on public.stream_rewards (player, day);
create table public.kick_seen (id text primary key, at timestamptz not null default now());

do $$ declare t text; begin
  foreach t in array array['kick_links','kick_auth','streams','stream_viewers','stream_joins','stream_rewards','kick_seen'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

create function public.tr_day() returns integer language sql stable set search_path = '' as $$ select floor((extract(epoch from now()) + 10800) / 86400)::integer $$;

-- Ödül yazar. Bir oyuncu günde en fazla 12 yayın ödülü ve 1 yumurta alabilir.
create function public.stream_give(p_player uuid, p_label text, p_r jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare d integer := public.tr_day(); n integer; r jsonb := p_r;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_player::text, 7));
  select count(*) into n from public.stream_rewards where player = p_player and day = d;
  if n >= 12 then return; end if;
  if r ? 'egg' and exists (select 1 from public.stream_rewards x where x.player = p_player and x.day = d and x.r ? 'egg') then r := '{"coins":800}'; end if;
  insert into public.stream_rewards(player, label, r, day) values (p_player, p_label, r, d);
end $$;

-- Süresi dolan etkinliği bir kez sonuçlandırır. Yayıncının kendisi ödül almaz.
create function public.stream_finish(p_owner uuid) returns void language plpgsql security definer set search_path = '' as $$
declare e jsonb; k text; n integer; v jsonb; w integer; x record; r jsonb;
begin
  select ev into e from public.streams where owner = p_owner for update;
  if e is null or (e->>'done')::boolean or (e->>'end')::numeric > extract(epoch from clock_timestamp()) * 1000 then return; end if;
  k := e->>'kind';
  select count(*) into n from public.stream_joins where ev = (e->>'id')::uuid;
  select jsonb_agg((select count(*) from public.stream_joins j where j.ev = (e->>'id')::uuid and j.pick = g) order by g) into v from generate_series(1, 4) g;
  if k = 'oylama' then w := case when (v->>0)::integer = (v->>1)::integer then 0 when (v->>0)::integer > (v->>1)::integer then 1 else 2 end; end if;
  for x in select l.player, j.pick from public.stream_joins j join public.kick_links l on l.kick_id = j.kick_id where j.ev = (e->>'id')::uuid and l.player <> p_owner order by l.player loop
    r := case k
      when 'dalga' then case when n >= (e->>'goal')::integer then '{"coins":1500,"stars":3}'::jsonb else '{"coins":400}'::jsonb end
      when 'yumurta' then '{"egg":"yayin"}'::jsonb
      when 'quiz' then case when x.pick = (e->>'ans')::integer then '{"coins":1200,"stars":2}'::jsonb else '{"coins":200}'::jsonb end
      else case when x.pick = w then '{"coins":600,"stars":2}'::jsonb else '{"coins":600}'::jsonb end end;
    perform public.stream_give(x.player, e->>'title', r);
  end loop;
  update public.streams set ev = e || jsonb_build_object('done', true, 'count', n, 'votes', v, 'win', w) where owner = p_owner;
  delete from public.stream_joins where owner = p_owner;
end $$;

-- Yeni etkinlik başlatır. Arada en az 3 dakika olmalı.
create function public.stream_start(p_owner uuid, p_ev jsonb) returns text language plpgsql security definer set search_path = '' as $$
declare s public.streams;
begin
  perform public.stream_finish(p_owner);
  select * into s from public.streams where owner = p_owner for update;
  if not found or not s.on_air then return 'OFF'; end if;
  if s.ev is not null and not coalesce((s.ev->>'done')::boolean, false) then return 'BUSY'; end if;
  if s.ev_at > now() - interval '3 minutes' then return 'WAIT'; end if;
  update public.streams set ev = p_ev, ev_at = now(), seen_at = now() where owner = p_owner;
  return 'OK';
end $$;

-- Doğrulanmış bir Kick olayını işler. Aynı mesaj ikinci kez gelirse yok sayılır.
create function public.kick_ingest(p_msg text, p_type text, p_channel bigint, p_user bigint, p_cmd text, p_n integer) returns void language plpgsql security definer set search_path = '' as $$
declare s public.streams; pl uuid; add integer := 0; e jsonb; k text; pk smallint; x record; r jsonb;
begin
  insert into public.kick_seen(id) values (p_msg) on conflict do nothing;
  if not found then return; end if;
  select * into s from public.streams where kick_id = p_channel and on_air for update;
  if not found then return; end if;
  if s.day <> public.tr_day() then s.day := public.tr_day(); s.hype := 0; s.lv := 0; end if;
  if p_type = 'chat' then
    select player into pl from public.kick_links where kick_id = p_user;
    if pl is not null and pl <> s.owner then
      insert into public.stream_viewers as sv (owner, player) values (s.owner, pl) on conflict (owner, player) do nothing;
      if found then add := 3; else
        update public.stream_viewers set hype_at = now() where owner = s.owner and player = pl and hype_at < now() - interval '30 seconds';
        if found then add := 1; end if;
        update public.stream_viewers set last_at = now() where owner = s.owner and player = pl;
      end if;
    end if;
    e := s.ev; k := e->>'kind';
    if e is not null and not coalesce((e->>'done')::boolean, false) and (e->>'end')::numeric > extract(epoch from clock_timestamp()) * 1000 and p_user <> s.kick_id then
      pk := case when k = 'dalga' and p_cmd = 'isik' then 0 when k = 'yumurta' and p_cmd = 'yumurta' then 0
        when k = 'quiz' and p_cmd in ('1','2','3','4') then p_cmd::smallint when k = 'oylama' and p_cmd in ('1','2') then p_cmd::smallint end;
      if pk is not null then insert into public.stream_joins(ev, owner, kick_id, pick) values ((e->>'id')::uuid, s.owner, p_user, pk) on conflict do nothing; end if;
    end if;
  elsif p_type = 'follow' then add := 5;
  elsif p_type = 'sub' then add := least(50, 10 * greatest(1, p_n));
  end if;
  s.hype := s.hype + add;
  -- Heyecan dolunca son 10 dakikada yazan herkes aynı ödülü alır.
  if s.lv < 5 and s.hype >= 60 + 40 * s.lv then
    s.hype := 0; s.lv := s.lv + 1;
    r := (array['{"coins":1000}','{"snacks":1000}','{"stars":5}','{"coins":3000}','{"egg":"yayin"}']::jsonb[])[s.lv];
    for x in select player from public.stream_viewers where owner = s.owner and last_at > now() - interval '10 minutes' order by player loop
      perform public.stream_give(x.player, 'Yayın Heyecanı ' || s.lv || '. seviye', r);
    end loop;
  end if;
  update public.streams set hype = s.hype, lv = s.lv, day = s.day, seen_at = now() where owner = s.owner;
end $$;

-- Herkesin görebileceği yayın durumu. Quiz cevabı süre bitmeden gönderilmez.
create function public.stream_public(p_slug text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.streams; e jsonb; o uuid;
begin
  select owner into o from public.streams where slug = p_slug;
  if o is null then return null; end if;
  perform public.stream_finish(o);
  select * into s from public.streams where owner = o; e := s.ev;
  if e is not null and not coalesce((e->>'done')::boolean, false) then
    e := (e - 'ans') || jsonb_build_object('count', (select count(*) from public.stream_joins where ev = (e->>'id')::uuid),
      'votes', case when e->>'kind' = 'oylama' then (select jsonb_agg((select count(*) from public.stream_joins j where j.ev = (e->>'id')::uuid and j.pick = g) order by g) from generate_series(1, 2) g) end);
  end if;
  return jsonb_build_object('slug', s.slug, 'name', s.name, 'on_air', s.on_air, 'lv', case when s.day = public.tr_day() then s.lv else 0 end, 'hype', case when s.day = public.tr_day() then s.hype else 0 end,
    'goal', 60 + 40 * least(s.lv, 4), 'ev', e, 'next', case when s.ev_at is null then 0 else extract(epoch from s.ev_at) * 1000 + 180000 end);
end $$;

-- Eskiyen kayıtları temizler.
create function public.kick_clean() returns void language sql security definer set search_path = '' as $$
  delete from public.kick_seen where at < now() - interval '1 day';
  delete from public.kick_auth where created_at < now() - interval '15 minutes';
  delete from public.stream_rewards where claimed and day < public.tr_day() - 7;
$$;

create or replace function public.game_commit(p_id uuid, p_ver integer, p_state jsonb, p_level integer, p_cards integer, p_sets integer, p_op jsonb default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  update public.players set state = p_state, ver = ver + 1, level = p_level, cards = p_cards, sets = p_sets, updated_at = now() where id = p_id and ver = p_ver;
  if not found then return false; end if;
  if p_op is null then return true; end if;
  case p_op->>'op'
    when 'create' then
      select count(*) into n from public.trades where owner = p_id and status in ('open','done');
      if n >= 6 then raise exception 'TRADE_LIMIT'; end if;
      insert into public.trades(owner, give, want_k, want_r, to_player) values (p_id, p_op->'give', p_op->>'k', (p_op->>'r')::smallint, (p_op->>'to')::uuid);
    when 'accept' then
      update public.trades set status = 'done', taken_by = p_id, got = p_op->'got' where id = (p_op->>'id')::uuid and status = 'open' and owner <> p_id and (to_player is null or to_player = p_id);
      if not found then raise exception 'TRADE_GONE'; end if;
    when 'cancel' then
      update public.trades set status = 'cancelled' where id = (p_op->>'id')::uuid and status = 'open' and owner = p_id;
      if not found then raise exception 'TRADE_GONE'; end if;
    when 'claim' then
      update public.trades set status = 'claimed' where id = (p_op->>'id')::uuid and status = 'done' and owner = p_id;
      if not found then raise exception 'TRADE_GONE'; end if;
    when 'like' then
      select count(*) into n from public.likes where player = p_id and day = (p_op->>'day')::integer;
      if n >= 10 then raise exception 'LIKE_LIMIT'; end if;
      insert into public.likes(player, target, day) values (p_id, (p_op->>'to')::uuid, (p_op->>'day')::integer);
      update public.players set likes = likes + 1 where id = (p_op->>'to')::uuid;
    when 'gift' then
      update public.stream_rewards set claimed = true where id = (p_op->>'id')::bigint and player = p_id and not claimed;
      if not found then raise exception 'GIFT_GONE'; end if;
    else raise exception 'BAD_OP';
  end case;
  return true;
end $$;

do $$ declare f text; begin
  foreach f in array array['tr_day()','stream_give(uuid,text,jsonb)','stream_finish(uuid)','stream_start(uuid,jsonb)','kick_ingest(text,text,bigint,bigint,text,integer)','stream_public(text)','kick_clean()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; execute 'grant execute on function public.' || f || ' to service_role';
  end loop;
end $$;
