-- Idol Town şeması. Bütün yazma işlemleri "game" fonksiyonundan geçer;
-- tarayıcıdaki anahtarla tablolara doğrudan erişilemez.
create table public.players (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (name ~ '^[A-Za-z0-9_ÇĞİÖŞÜçğıöşü]{3,16}$'),
  name_key text generated always as (lower(name)) stored unique,
  state jsonb not null, ver integer not null default 1,
  level integer not null default 1, cards integer not null default 0, sets integer not null default 0, likes integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index players_rank on public.players (cards desc, sets desc, level desc);
create table public.trades (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.players(id) on delete cascade,
  give jsonb not null, want_k text not null, want_r smallint not null check (want_r between 0 and 3),
  to_player uuid references public.players(id) on delete cascade,
  status text not null default 'open' check (status in ('open','done','claimed','cancelled')),
  taken_by uuid references public.players(id) on delete set null, got jsonb, created_at timestamptz not null default now()
);
create index trades_open on public.trades (created_at desc) where status = 'open';
create index trades_owner on public.trades (owner, status);
create index trades_to on public.trades (to_player);
create index trades_taken on public.trades (taken_by);
create table public.friends (player uuid references public.players(id) on delete cascade, friend uuid references public.players(id) on delete cascade, primary key (player, friend), check (player <> friend));
create index friends_friend on public.friends (friend);
create table public.likes (player uuid references public.players(id) on delete cascade, target uuid references public.players(id) on delete cascade, day integer not null, primary key (player, target, day), check (player <> target));
create index likes_target on public.likes (target);

alter table public.players enable row level security;
alter table public.trades enable row level security;
alter table public.friends enable row level security;
alter table public.likes enable row level security;
revoke all on public.players, public.trades, public.friends, public.likes from anon, authenticated;
grant all on public.players, public.trades, public.friends, public.likes to service_role;

-- Oyuncu kaydını ve varsa takas/beğeni işlemini tek seferde yazar.
-- Kayıt bu arada değiştiyse false döner, takas kapıldıysa hata verip her şeyi geri alır.
create function public.game_commit(p_id uuid, p_ver integer, p_state jsonb, p_level integer, p_cards integer, p_sets integer, p_op jsonb default null)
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
    else raise exception 'BAD_OP';
  end case;
  return true;
end $$;
revoke all on function public.game_commit(uuid, integer, jsonb, integer, integer, integer, jsonb) from public, anon, authenticated;
grant execute on function public.game_commit(uuid, integer, jsonb, integer, integer, integer, jsonb) to service_role;
