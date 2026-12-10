-- CS2 Stratbook schema
-- Доступ к данным только с сервера сайта: он шлёт заголовок x-team-key,
-- который сверяется с хешем в app_settings. Браузер напрямую в базу не ходит.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.app_settings (
  key text primary key,
  value text not null
);
alter table public.app_settings enable row level security;
-- никаких политик: таблицу видит только владелец базы

create or replace function public.team_ok()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from public.app_settings s
    where s.key = 'team_key_sha256'
      and s.value = encode(
        extensions.digest(
          coalesce(current_setting('request.headers', true)::json->>'x-team-key', ''),
          'sha256'),
        'hex')
  );
$$;
revoke all on function public.team_ok() from public;
grant execute on function public.team_ok() to anon, authenticated;

create table if not exists public.lineups (
  id uuid primary key default gen_random_uuid(),
  map text not null,
  side text not null default 'T' check (side in ('T','CT','ANY')),
  nade text not null check (nade in ('smoke','flash','molotov','he','decoy')),
  title text not null,
  from_spot text,
  to_spot text,
  throw_type text,
  description text,
  pos_img text,
  aim_img text,
  result_img text,
  video text,
  tags text[] not null default '{}',
  author text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lineups_map_idx on public.lineups(map);

create table if not exists public.strats (
  id uuid primary key default gen_random_uuid(),
  map text not null,
  side text not null default 'T' check (side in ('T','CT')),
  kind text not null default 'execute',
  name text not null,
  plan text,
  roles text,
  lineup_ids uuid[] not null default '{}',
  video text,
  image text,
  author text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists strats_map_idx on public.strats(map);

alter table public.lineups enable row level security;
alter table public.strats enable row level security;

drop policy if exists team_all on public.lineups;
create policy team_all on public.lineups for all to anon, authenticated
  using (public.team_ok()) with check (public.team_ok());
drop policy if exists team_all on public.strats;
create policy team_all on public.strats for all to anon, authenticated
  using (public.team_ok()) with check (public.team_ok());

-- Хранилище скринов и видео (50 МБ на файл — лимит бесплатного плана)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800,
        array['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists media_team_insert on storage.objects;
create policy media_team_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'media' and public.team_ok());
drop policy if exists media_team_delete on storage.objects;
create policy media_team_delete on storage.objects for delete to anon, authenticated
  using (bucket_id = 'media' and public.team_ok());
drop policy if exists media_team_select on storage.objects;
create policy media_team_select on storage.objects for select to anon, authenticated
  using (bucket_id = 'media' and public.team_ok());

-- Код команды задаётся так (подставь свой код):
-- insert into public.app_settings(key, value)
-- values ('team_key_sha256', encode(extensions.digest('ТВОЙ_КОД', 'sha256'), 'hex'))
-- on conflict (key) do update set value = excluded.value;
