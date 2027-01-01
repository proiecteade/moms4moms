-- Provocări (/provocari)
-- Tabelele stau în schema privată `provocari`, care nu e expusă prin API. Tot accesul trece prin
-- funcțiile public.prov_*, care verifică auth.uid(). „Azi” = ziua din România.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create schema if not exists provocari;
revoke all on schema provocari from public;

create table provocari.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  photo text,                                  -- calea din bucketul provocari-poze; null = inițiala
  muted boolean not null default false,        -- fără notificări de la fete
  seen bigint not null default 0,              -- ultimul mesaj văzut în zona de notificări
  created_at timestamptz not null default now()
);

create table provocari.challenges (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  name text not null check (char_length(name) between 3 and 60),
  days int not null check (days between 3 and 100),
  start_date date not null,
  freq text not null default 'daily' check (freq in ('daily','weekly3')),
  category text not null default 'mine' check (category in ('food','home','mine')),
  visibility text not null default 'link' check (visibility in ('link','public')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')), -- contează doar pentru 'public'
  creator_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on provocari.challenges (creator_id);

create table provocari.members (
  challenge_id uuid not null references provocari.challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined date not null,
  reminder time,
  primary key (challenge_id, user_id)
);
create index on provocari.members (user_id);

create table provocari.checkins (
  challenge_id uuid not null,
  user_id uuid not null,
  day date not null,
  primary key (challenge_id, user_id, day),
  foreign key (challenge_id, user_id) references provocari.members(challenge_id, user_id) on delete cascade
);

create table provocari.cheers (
  id bigint generated always as identity primary key,
  challenge_id uuid not null references provocari.challenges(id) on delete cascade,
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('cheer','congrats')),
  msg int check (msg between 1 and 4),          -- mesaj gata făcut
  text text check (char_length(text) between 1 and 120), -- sau scris de ea
  check (num_nonnulls(msg, text) = 1),
  created_at timestamptz not null default now(),
  unique (from_user, to_user, day)              -- un mesaj pe zi de la o persoană la alta
);
create index on provocari.cheers (to_user, day);
create index on provocari.cheers (challenge_id);

create table provocari.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index on provocari.push_subs (user_id);

create table provocari.outbox (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  url text not null default '/provocari',
  dedupe text not null unique,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index on provocari.outbox (user_id);
create index on provocari.outbox (created_at) where sent_at is null;

create table provocari.secrets (k text primary key, v text not null);  -- generate automat, nu se copiază nicăieri
insert into provocari.secrets values ('hook', encode(extensions.gen_random_bytes(24), 'hex'));

alter table provocari.profiles enable row level security;
alter table provocari.challenges enable row level security;
alter table provocari.members enable row level security;
alter table provocari.checkins enable row level security;
alter table provocari.cheers enable row level security;
alter table provocari.push_subs enable row level security;
alter table provocari.outbox enable row level security;
alter table provocari.secrets enable row level security;

-- ===== Ajutoare =====
create function provocari.today() returns date language sql stable set search_path = ''
as $$ select (now() at time zone 'Europe/Bucharest')::date $$;

create function provocari.daytime() returns boolean language sql stable set search_path = ''
as $$ select (now() at time zone 'Europe/Bucharest')::time between time '08:00' and time '22:00' $$;

create function provocari.zile(n bigint) returns text language sql immutable set search_path = ''
as $$ select case when n = 1 then 'o zi' when n = 0 or n % 100 between 1 and 19 then n || ' zile' else n || ' de zile' end $$;

create function provocari.uid() returns uuid language plpgsql stable set search_path = ''
as $$ begin
  if auth.uid() is null then raise exception 'not_logged_in' using errcode = '28000'; end if;
  return auth.uid();
end $$;

-- profilul se face singur la prima folosire: prenume + inițiala numelui
create function provocari.ensure_profile(u uuid) returns void language plpgsql set search_path = ''
as $$
declare full_name text; w text[];
begin
  if exists (select 1 from provocari.profiles where user_id = u) then return; end if;
  select trim(coalesce(a.raw_user_meta_data ->> 'full_name', a.raw_user_meta_data ->> 'name', '')) into full_name from auth.users a where a.id = u;
  w := regexp_split_to_array(coalesce(full_name, ''), '\s+');
  insert into provocari.profiles (user_id, name)
  values (u, case when coalesce(w[1], '') = '' then 'Fără nume'
                  when array_length(w, 1) > 1 then left(w[1], 24) || ' ' || left(w[array_length(w, 1)], 1) || '.'
                  else left(w[1], 30) end)
  on conflict do nothing;
end $$;

create function provocari.notify(u uuid, t text, b text, key text, link text default '/provocari') returns void
language sql set search_path = ''
as $$ insert into provocari.outbox (user_id, title, body, dedupe, url)
      select u, t, b, key, link where exists (select 1 from provocari.push_subs s where s.user_id = u)
      on conflict (dedupe) do nothing $$;

-- ===== Ce vede aplicația =====
create function public.prov_state() returns jsonb language plpgsql security definer set search_path = ''
as $$
declare u uuid := provocari.uid(); t date := provocari.today(); r jsonb;
begin
  perform provocari.ensure_profile(u);
  select jsonb_build_object(
    'today', t,
    'vapid', (select v from provocari.secrets where k = 'vapid_public'),
    'me', (select jsonb_build_object('id', u, 'name', p.name, 'photo', p.photo, 'muted', p.muted, 'admin', public.is_admin()) from provocari.profiles p where p.user_id = u),
    'challenges', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'code', c.code, 'name', c.name, 'days', c.days, 'start', c.start_date, 'freq', c.freq,
        'visibility', c.visibility, 'status', c.status, 'mine', c.creator_id = u,
        'reminder', to_char(m.reminder, 'HH24:MI'),
        'members', (
          select jsonb_agg(jsonb_build_object('id', mm.user_id, 'name', p.name, 'photo', p.photo, 'joined', mm.joined,
              'done', coalesce((select jsonb_agg(k.day order by k.day) from provocari.checkins k where k.challenge_id = c.id and k.user_id = mm.user_id), '[]'::jsonb))
            order by mm.joined, p.name)
          from provocari.members mm join provocari.profiles p on p.user_id = mm.user_id where mm.challenge_id = c.id)
      ) order by c.start_date, c.created_at)
      from provocari.members m join provocari.challenges c on c.id = m.challenge_id
      where m.user_id = u and c.start_date + c.days > t - 60), '[]'::jsonb),
    'sent', coalesce((select jsonb_agg(h.to_user) from provocari.cheers h where h.from_user = u and h.day = t), '[]'::jsonb),
    'received', coalesce((select jsonb_agg(jsonb_build_object('id', h.from_user, 'name', p.name, 'photo', p.photo, 'kind', h.kind, 'msg', h.msg, 'text', h.text) order by h.id desc)
      from provocari.cheers h join provocari.profiles p on p.user_id = h.from_user where h.to_user = u and h.day = t), '[]'::jsonb), -- doar pentru pagini rămase deschise dinainte de „inbox”
    'inbox', coalesce((select jsonb_agg(to_jsonb(x) - 'key' order by x.key desc) from (
      select h.id as key, h.from_user as id, p.name, p.photo, h.kind, h.msg, h.text, h.day, c.name as challenge, h.id > me.seen as new
      from provocari.cheers h join provocari.profiles p on p.user_id = h.from_user join provocari.challenges c on c.id = h.challenge_id
        join provocari.profiles me on me.user_id = u
      where h.to_user = u and h.day > t - 30 order by h.id desc limit 60) x), '[]'::jsonb),
    'discover', coalesce((select jsonb_agg(jsonb_build_object('code', c.code, 'name', c.name, 'days', c.days, 'start', c.start_date, 'freq', c.freq, 'category', c.category,
        'count', (select count(*) from provocari.members x where x.challenge_id = c.id),
        'people', (select jsonb_agg(jsonb_build_object('id', y.user_id, 'name', y.name, 'photo', y.photo)) from (
          select x.user_id, p.name, p.photo from provocari.members x join provocari.profiles p on p.user_id = x.user_id where x.challenge_id = c.id order by x.joined, p.name limit 50) y)) order by c.start_date desc)
      from provocari.challenges c where c.visibility = 'public' and c.status = 'approved' and c.start_date + c.days > t
        and not exists (select 1 from provocari.members x where x.challenge_id = c.id and x.user_id = u)), '[]'::jsonb),
    'pending', case when public.is_admin() then coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'days', c.days, 'start', c.start_date, 'by', p.name) order by c.created_at)
      from provocari.challenges c left join provocari.profiles p on p.user_id = c.creator_id
      where c.visibility = 'public' and c.status = 'pending' and c.start_date + c.days > t), '[]'::jsonb) end
  ) into r;
  return r;
end $$;

-- previzualizarea unei invitații (merge și fără cont): doar datele provocării, fără oameni
create function public.prov_preview(p_code text) returns jsonb language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('code', c.code, 'name', c.name, 'days', c.days, 'start', c.start_date, 'freq', c.freq,
        'count', (select count(*) from provocari.members x where x.challenge_id = c.id), 'ended', c.start_date + c.days <= provocari.today())
      from provocari.challenges c where c.code = p_code $$;

-- ===== Acțiuni =====
-- lista de pe prima pagină, și fără cont: doar datele provocărilor, fără oameni
create function public.prov_public() returns jsonb language sql stable security definer set search_path = ''
as $$ select coalesce(jsonb_agg(to_jsonb(x) order by x.count desc, x.start desc), '[]'::jsonb) from (
        select c.code, c.name, c.days, c.start_date as start, c.freq, c.category, (select count(*) from provocari.members m where m.challenge_id = c.id) as count
        from provocari.challenges c where c.visibility = 'public' and c.status = 'approved' and c.start_date + c.days > provocari.today()
        order by count desc, c.start_date desc limit 6) x $$;

create function public.prov_create(p_name text, p_days int, p_start date, p_freq text, p_category text, p_visibility text, p_reminder time)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare u uuid := provocari.uid(); t date := provocari.today(); c provocari.challenges;
begin
  if p_start < t or p_start > t + 60 then raise exception 'bad_start'; end if;
  if (select count(*) from provocari.challenges where creator_id = u and created_at > now() - interval '1 day') >= 10 then raise exception 'too_many'; end if;
  perform provocari.ensure_profile(u);
  insert into provocari.challenges (name, days, start_date, freq, category, visibility, status, creator_id)
  values (trim(regexp_replace(p_name, '\s+', ' ', 'g')), p_days, p_start, p_freq, p_category, 'public', 'approved', u)  -- toate sunt deschise tuturor; p_visibility a rămas pentru pagini vechi
  returning * into c;
  insert into provocari.members values (c.id, u, t, p_reminder);
  return jsonb_build_object('id', c.id, 'code', c.code);
end $$;

create function public.prov_join(p_code text, p_reminder time default '20:30') returns uuid
language plpgsql security definer set search_path = ''
as $$
declare u uuid := provocari.uid(); t date := provocari.today(); c provocari.challenges;
begin
  select * into c from provocari.challenges where code = p_code for update;
  if not found then raise exception 'not_found'; end if;
  if c.start_date + c.days <= t then raise exception 'ended'; end if;
  if (select count(*) from provocari.members where challenge_id = c.id) >= 200 then raise exception 'full'; end if;
  perform provocari.ensure_profile(u);
  insert into provocari.members values (c.id, u, t, p_reminder) on conflict do nothing;
  return c.id;
end $$;

-- ieșirea șterge bifele proprii; când pleacă ultima persoană dispare și provocarea
create function public.prov_leave(p_id uuid) returns void language plpgsql security definer set search_path = ''
as $$
begin
  delete from provocari.members where challenge_id = p_id and user_id = provocari.uid();
  if not found then raise exception 'not_member'; end if;
  delete from provocari.challenges c where c.id = p_id and not exists (select 1 from provocari.members m where m.challenge_id = p_id);
end $$;

-- se poate bifa azi sau ieri (dacă ai uitat)
create function public.prov_check(p_id uuid, p_day date, p_on boolean) returns void language plpgsql security definer set search_path = ''
as $$
declare u uuid := provocari.uid(); t date := provocari.today(); c provocari.challenges; streak int; total int;
begin
  select ch.* into c from provocari.challenges ch join provocari.members m on m.challenge_id = ch.id and m.user_id = u where ch.id = p_id;
  if not found then raise exception 'not_member'; end if;
  if p_day not in (t, t - 1) or p_day < c.start_date or p_day >= c.start_date + c.days then raise exception 'bad_day'; end if;
  if not p_on then
    delete from provocari.checkins where challenge_id = p_id and user_id = u and day = p_day;
    return;
  end if;
  insert into provocari.checkins values (p_id, u, p_day) on conflict do nothing;
  if p_day <> t or c.freq <> 'daily' then return; end if;

  select count(*) into streak from (
    select k.day, row_number() over (order by k.day desc) as rn from provocari.checkins k where k.challenge_id = p_id and k.user_id = u and k.day <= t) s
  where s.day = t - (s.rn - 1)::int;
  if streak > 0 and streak % 7 = 0 then
    perform provocari.notify(u, c.name, streak || ' zile la rând. Fetele sunt mândre de tine!', 'streak:' || p_id || ':' || u || ':' || t);
  end if;

  select count(*) into total from provocari.members where challenge_id = p_id;
  if total > 1 and provocari.daytime() and total = (select count(*) from provocari.checkins where challenge_id = p_id and day = t) then
    perform provocari.notify(m.user_id, c.name, total || ' din ' || total || '! Toate fetele au bifat azi.', 'all:' || p_id || ':' || m.user_id || ':' || t)
    from provocari.members m join provocari.profiles p on p.user_id = m.user_id where m.challenge_id = p_id and not p.muted;
  end if;
end $$;

-- încurajare sau felicitare: serverul decide care, după bifa persoanei
create function public.prov_seen() returns void language plpgsql security definer set search_path = ''
as $$ declare u uuid := provocari.uid(); begin
  update provocari.profiles set seen = greatest(seen, coalesce((select max(id) from provocari.cheers where to_user = u), 0)) where user_id = u;
end $$;

create function public.prov_cheer(p_id uuid, p_to uuid, p_msg int default null, p_text text default null) returns text language plpgsql security definer set search_path = ''
as $$
declare u uuid := provocari.uid(); t date := provocari.today(); v_kind text; me text; texts text[]; n int;
  v_text text := nullif(trim(regexp_replace(p_text, '[[:space:][:cntrl:]]+', ' ', 'g')), '');
begin
  if char_length(v_text) > 120 or (v_text is null and p_msg is null) then raise exception 'bad_text'; end if;
  if u = p_to or (select count(*) from provocari.members where challenge_id = p_id and user_id in (u, p_to)) <> 2 then raise exception 'not_member'; end if;
  if not exists (select 1 from provocari.challenges where id = p_id and t between start_date and start_date + days - 1) then raise exception 'bad_day'; end if;
  v_kind := case when exists (select 1 from provocari.checkins where challenge_id = p_id and user_id = p_to and day = t) then 'congrats' else 'cheer' end;
  insert into provocari.cheers (challenge_id, from_user, to_user, day, kind, msg, text) values (p_id, u, p_to, t, v_kind, case when v_text is null then p_msg end, v_text) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 1 and provocari.daytime() and not (select muted from provocari.profiles where user_id = p_to) then
    select name into me from provocari.profiles where user_id = u;
    texts := case v_kind when 'cheer'
      then array['Mai e timp azi. Hai că poți!', 'Îți țin pumnii pentru azi.', 'Suntem cu tine. Te așteptăm la bifă.', 'Zi grea? Mâine mergem mai departe împreună.']
      else array['Bravo! Încă o zi reușită.', 'Ce bine îți iese!', 'Mă motivezi și pe mine.', 'Felicitări! Ținem ritmul împreună.'] end;
    perform provocari.notify(p_to, me || case v_kind when 'cheer' then ' te încurajează' else ' te felicită' end, coalesce(v_text, texts[p_msg]), 'cheer:' || u || ':' || p_to || ':' || t, '/provocari?notificari=1');
  end if;
  return v_kind;
end $$;

create function public.prov_profile(p_name text, p_photo text, p_muted boolean) returns void language plpgsql security definer set search_path = ''
as $$
declare u uuid := provocari.uid();
begin
  if p_photo is not null and p_photo !~ ('^' || u || '/[A-Za-z0-9-]+\.(jpg|png|webp)$') then raise exception 'bad_photo'; end if;
  perform provocari.ensure_profile(u);
  update provocari.profiles set name = trim(p_name), photo = p_photo, muted = p_muted where user_id = u;
end $$;

create function public.prov_reminder(p_id uuid, p_time time) returns void language plpgsql security definer set search_path = ''
as $$ begin update provocari.members set reminder = p_time where challenge_id = p_id and user_id = provocari.uid(); end $$;

create function public.prov_push_save(p_endpoint text, p_p256dh text, p_auth text) returns void language plpgsql security definer set search_path = ''
as $$
declare u uuid := provocari.uid();
begin
  if length(p_endpoint) > 1000 or p_endpoint !~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
     or length(p_p256dh) > 200 or length(p_auth) > 100 then raise exception 'bad_endpoint'; end if;
  insert into provocari.push_subs (endpoint, user_id, p256dh, auth) values (p_endpoint, u, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

create function public.prov_push_delete(p_endpoint text) returns void language plpgsql security definer set search_path = ''
as $$ begin delete from provocari.push_subs where endpoint = p_endpoint and user_id = provocari.uid(); end $$;

create function public.prov_moderate(p_id uuid, p_ok boolean) returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  update provocari.challenges set status = case when p_ok then 'approved' else 'rejected' end where id = p_id;
end $$;

-- ===== Doar pentru funcția care trimite notificările (service_role) =====
create function public.prov_push_keys(p_public text default null, p_private text default null) returns jsonb language plpgsql security definer set search_path = ''
as $$ begin
  if p_public is not null and p_private is not null and not exists (select 1 from provocari.secrets where k = 'vapid_public') then
    insert into provocari.secrets values ('vapid_public', p_public), ('vapid_private', p_private);
  end if;
  return (select jsonb_object_agg(k, v) from provocari.secrets);
end $$;

create function public.prov_push_claim() returns jsonb language plpgsql security definer set search_path = ''
as $$
declare r jsonb;
begin
  with c as (
    update provocari.outbox set sent_at = now()
    where id in (select id from provocari.outbox where sent_at is null and created_at > now() - interval '2 hours' order by id limit 200 for update skip locked)
    returning *)
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'title', c.title, 'body', c.body, 'url', c.url, 'tag', split_part(c.dedupe, ':', 1) || ':' || c.id)), '[]'::jsonb)
  into r from c join provocari.push_subs s on s.user_id = c.user_id;
  return r;
end $$;

create function public.prov_push_gone(p_endpoints text[]) returns void language sql security definer set search_path = ''
as $$ delete from provocari.push_subs where endpoint = any(p_endpoints) $$;

-- ===== Trimiterea =====
create function provocari.poke() returns void language plpgsql security definer set search_path = ''
as $$ begin
  perform net.http_post(
    url := 'https://rsbccxdbupqcikwlxpiu.supabase.co/functions/v1/provocari-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', (select v from provocari.secrets where k = 'hook')),
    body := '{}'::jsonb, timeout_milliseconds := 20000);
exception when others then raise warning 'provocari.poke: %', sqlerrm;   -- o notificare pierdută nu strică bifa
end $$;

create function provocari.outbox_added() returns trigger language plpgsql set search_path = ''
as $$ begin
  if exists (select 1 from added) then perform provocari.poke(); end if;
  return null;
end $$;
create trigger outbox_added after insert on provocari.outbox referencing new table as added for each statement execute function provocari.outbox_added();

-- rulează la 5 minute: memento-uri, final de provocare, curățenie
create function provocari.tick() returns void language plpgsql security definer set search_path = ''
as $$
declare t date := provocari.today(); h time := (now() at time zone 'Europe/Bucharest')::time;
begin
  with due as (
    select m.user_id, m.reminder, c.name, c.freq, c.start_date, m.joined,
      (select count(*) from provocari.checkins k where k.challenge_id = c.id and k.user_id = m.user_id) as n,
      exists (select 1 from provocari.checkins k where k.challenge_id = c.id and k.user_id = m.user_id and k.day = t - 1) as yesterday
    from provocari.members m join provocari.challenges c on c.id = m.challenge_id
    where t between c.start_date and c.start_date + c.days - 1
      and m.reminder is not null and h >= m.reminder and h < m.reminder + interval '30 minutes'
      and not exists (select 1 from provocari.checkins k where k.challenge_id = c.id and k.user_id = m.user_id and k.day = t)
      and (c.freq = 'daily' or 3 > (select count(*) from provocari.checkins k where k.challenge_id = c.id and k.user_id = m.user_id and k.day >= date_trunc('week', t)::date))
  ), one as (
    select user_id, reminder, count(*) as cnt, min(name) as name, string_agg(name, ', ' order by name) as names, min(n) as n,
      bool_or(freq = 'daily' and not yesterday and t - 1 >= greatest(start_date, joined)) as missed
    from due group by user_id, reminder)
  insert into provocari.outbox (user_id, title, body, dedupe)
  select user_id,
    case when cnt = 1 then name else 'Cum a fost azi?' end,
    case when cnt > 1 then 'Bifează: ' || names || '.'
         when missed and n > 0 then 'O zi sărită nu strică nimic. Ai deja ' || provocari.zile(n) || case when n = 1 then ' reușită' else ' reușite' end || ', continuăm azi.'
         else 'Cum a fost azi? Bifează dintr-o atingere.' end,
    'rem:' || user_id || ':' || t || ':' || reminder
  from one where exists (select 1 from provocari.push_subs s where s.user_id = one.user_id)
  on conflict (dedupe) do nothing;

  if h >= time '09:00' and h < time '09:30' then
    insert into provocari.outbox (user_id, title, body, dedupe)
    select m.user_id, c.name, 'Ați ajuns la final! Ai strâns ' || provocari.zile(count(k.day)) || case when count(k.day) = 1 then ' reușită.' else ' reușite.' end, 'end:' || c.id || ':' || m.user_id
    from provocari.challenges c join provocari.members m on m.challenge_id = c.id
    left join provocari.checkins k on k.challenge_id = c.id and k.user_id = m.user_id
    where c.start_date + c.days = t and exists (select 1 from provocari.push_subs s where s.user_id = m.user_id)
    group by m.user_id, c.id, c.name
    on conflict (dedupe) do nothing;
  end if;

  delete from provocari.outbox where created_at < now() - interval '14 days';
end $$;

-- ===== Drepturi =====
revoke all on all functions in schema provocari from public;
revoke all on all tables in schema provocari from public;

revoke all on function public.prov_state(), public.prov_preview(text), public.prov_public(), public.prov_create(text,int,date,text,text,text,time), public.prov_join(text,time),
  public.prov_leave(uuid), public.prov_check(uuid,date,boolean), public.prov_cheer(uuid,uuid,int,text), public.prov_seen(), public.prov_profile(text,text,boolean),
  public.prov_reminder(uuid,time), public.prov_push_save(text,text,text), public.prov_push_delete(text), public.prov_moderate(uuid,boolean),
  public.prov_push_keys(text,text), public.prov_push_claim(), public.prov_push_gone(text[]) from public, anon, authenticated;
grant execute on function public.prov_state(), public.prov_create(text,int,date,text,text,text,time), public.prov_join(text,time),
  public.prov_leave(uuid), public.prov_check(uuid,date,boolean), public.prov_cheer(uuid,uuid,int,text), public.prov_seen(), public.prov_profile(text,text,boolean),
  public.prov_reminder(uuid,time), public.prov_push_save(text,text,text), public.prov_push_delete(text), public.prov_moderate(uuid,boolean) to authenticated;
grant execute on function public.prov_preview(text), public.prov_public() to anon, authenticated;
grant execute on function public.prov_push_keys(text,text), public.prov_push_claim(), public.prov_push_gone(text[]) to service_role;

-- ===== Poze (bucket public, nume de fișier imposibil de ghicit; fiecare scrie doar în folderul propriu) =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('provocari-poze', 'provocari-poze', true, 2097152, array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy "provocari poze citire proprie" on storage.objects for select to authenticated using (bucket_id = 'provocari-poze' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "provocari poze adaugare proprie" on storage.objects for insert to authenticated with check (bucket_id = 'provocari-poze' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "provocari poze stergere proprie" on storage.objects for delete to authenticated using (bucket_id = 'provocari-poze' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== Programare =====
select cron.schedule('provocari-tick', '*/5 * * * *', 'select provocari.tick()');
