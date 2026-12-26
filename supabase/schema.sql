-- =====================================================================
-- Quiztion — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- =====================================================================
-- Diterapkan pada project Supabase: Quiztion (rrfezecdtazrxpzcyany)

-- Private schema untuk fungsi helper internal (tidak terekspos via Data API)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- 1. Profiles (terhubung dengan auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  email text not null,
  role text not null default 'player' check (role in ('player', 'admin')),
  created_at timestamptz not null default now()
);

create unique index if not exists idx_profiles_username_lower on public.profiles (lower(username));
create unique index if not exists idx_profiles_email_lower on public.profiles (lower(email));

-- Helper internal untuk cek role admin
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

-- Trigger otomatis membuat profile saat user mendaftar (role selalu 'player')
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  desired_username text;
begin
  desired_username := nullif(trim(coalesce(new.raw_user_meta_data ->> 'username', '')), '');
  if desired_username is null then
    desired_username := split_part(new.email, '@', 1);
  end if;

  insert into public.profiles (id, username, email, role)
  values (new.id, desired_username, lower(new.email), 'player')
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 2. Categories
create table if not exists public.categories (
  id text primary key,
  name text not null,
  tagline text not null,
  icon text not null default '⚡',
  accent text not null default 'cyan' check (accent in ('cyan', 'pink', 'violet', 'lime', 'amber')),
  difficulty text not null default 'Menengah' check (difficulty in ('Mudah', 'Menengah', 'Sulit')),
  xp_reward integer not null default 1000 check (xp_reward >= 50 and xp_reward <= 5000),
  created_at timestamptz not null default now()
);

-- 3. Questions
create table if not exists public.questions (
  id text primary key default ('q-' || gen_random_uuid()::text),
  category_id text not null references public.categories (id) on delete cascade,
  prompt text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct_index integer not null check (correct_index >= 0 and correct_index <= 3),
  explanation text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_questions_category_id on public.questions (category_id);

-- 4. Game History
create table if not exists public.game_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id text references public.categories (id) on delete set null,
  category_name text not null,
  category_icon text not null,
  accent text not null default 'cyan' check (accent in ('cyan', 'pink', 'violet', 'lime', 'amber')),
  score integer not null check (score >= 0 and score <= 1000),
  correct_answers integer not null check (correct_answers >= 0),
  total_questions integer not null check (total_questions > 0),
  accuracy integer not null check (accuracy >= 0 and accuracy <= 100),
  played_at timestamptz not null default now()
);

create index if not exists idx_game_history_user_id_played_at on public.game_history (user_id, played_at desc);
create index if not exists idx_game_history_category_id on public.game_history (category_id);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.questions enable row level security;
alter table public.game_history enable row level security;

-- Grants (tanpa akses anon)
revoke all on public.profiles, public.categories, public.questions, public.game_history from anon;
grant select, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.questions to authenticated;
grant select, insert, delete on public.game_history to authenticated;

-- RLS Policies: profiles
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using ( (select auth.uid()) = id or (select private.is_admin()) );

create policy "profiles_delete_player_by_admin"
  on public.profiles for delete
  to authenticated
  using ( (select private.is_admin()) and role = 'player' );

-- RLS Policies: categories
create policy "categories_select_authenticated"
  on public.categories for select
  to authenticated
  using ( true );

create policy "categories_insert_admin"
  on public.categories for insert
  to authenticated
  with check ( (select private.is_admin()) );

create policy "categories_update_admin"
  on public.categories for update
  to authenticated
  using ( (select private.is_admin()) )
  with check ( (select private.is_admin()) );

create policy "categories_delete_admin"
  on public.categories for delete
  to authenticated
  using ( (select private.is_admin()) );

-- RLS Policies: questions
create policy "questions_select_authenticated"
  on public.questions for select
  to authenticated
  using ( true );

create policy "questions_insert_admin"
  on public.questions for insert
  to authenticated
  with check ( (select private.is_admin()) );

create policy "questions_update_admin"
  on public.questions for update
  to authenticated
  using ( (select private.is_admin()) )
  with check ( (select private.is_admin()) );

create policy "questions_delete_admin"
  on public.questions for delete
  to authenticated
  using ( (select private.is_admin()) );

-- RLS Policies: game_history
create policy "game_history_select_own_or_admin"
  on public.game_history for select
  to authenticated
  using ( (select auth.uid()) = user_id or (select private.is_admin()) );

create policy "game_history_insert_own"
  on public.game_history for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "game_history_delete_admin"
  on public.game_history for delete
  to authenticated
  using ( (select private.is_admin()) );
